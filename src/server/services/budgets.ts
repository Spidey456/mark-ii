// Presupuestos: un mensual (con versiones) y cualquier cantidad por período.
//
// Versiones del mensual: si cambias los límites en noviembre de un presupuesto que rige desde
// septiembre, la versión vieja se cierra el 31 de octubre y la nueva empieza el 1 de
// noviembre. Así el historial de septiembre y octubre se mide con SUS límites, no con los de hoy.

import {
  budgetUsage,
  coversMonth,
  measuredRange,
  type BudgetDefinition,
  type Usage,
  type UsageStatus,
} from "@/domain/budgets";
import { addMonths, endOfMonth, startOfMonth } from "@/domain/dates";
import { Decimal, ZERO } from "@/domain/money";
import type { BudgetPeriod, Month } from "@/domain/types";
import type { BudgetInput } from "@/lib/validation";
import { atomically } from "../atomic";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";
import { categoryTotals, monthlySpendingByCategory } from "./reports";

export interface BudgetLineDTO {
  categoryId: string;
  name: string;
  icon: string | null;
  amount: string;
}

export interface BudgetDTO {
  id: string;
  name: string;
  period: BudgetPeriod;
  startsOn: string;
  endsOn: string | null;
  totalLimit: string | null;
  lines: BudgetLineDTO[];
}

export interface UsageDTO {
  limit: string;
  spent: string;
  remaining: string;
  ratio: number;
  status: UsageStatus;
}

export interface BudgetUsageDTO {
  from: string;
  to: string;
  overall: UsageDTO & { basis: "total" | "categories" };
  lines: (UsageDTO & {
    categoryId: string;
    name: string;
    icon: string | null;
  })[];
  unbudgeted: string;
}

const usageDTO = (u: Usage): UsageDTO => ({
  limit: money(u.limit),
  spent: money(u.spent),
  remaining: money(u.remaining),
  ratio: u.ratio,
  status: u.status,
});

const INCLUDE = {
  lines: {
    include: { category: { select: { name: true, icon: true } } },
    orderBy: { amount: "desc" },
  },
} as const;

type Row = Awaited<ReturnType<typeof findBudgets>>[number];

function findBudgets(db: Db, userId: string, id?: string) {
  return db.budget.findMany({
    where: { userId, ...(id ? { id } : {}) },
    include: INCLUDE,
    orderBy: [{ period: "asc" }, { startsOn: "desc" }],
  });
}

function toDTO(r: Row): BudgetDTO {
  return {
    id: r.id,
    name: r.name,
    period: r.period,
    startsOn: isoDateFromDb(r.startsOn),
    endsOn: r.endsOn ? isoDateFromDb(r.endsOn) : null,
    totalLimit: r.totalLimit
      ? money(new Decimal(r.totalLimit.toString()))
      : null,
    lines: r.lines.map((l) => ({
      categoryId: l.categoryId,
      name: l.category.name,
      icon: l.category.icon,
      amount: money(new Decimal(l.amount.toString())),
    })),
  };
}

export async function listBudgets(
  db: Db,
  userId: string,
): Promise<BudgetDTO[]> {
  return (await findBudgets(db, userId)).map(toDTO);
}

export async function getBudget(
  db: Db,
  userId: string,
  id: string,
): Promise<BudgetDTO> {
  ensureId(id, "Budget");
  const [row] = await findBudgets(db, userId, id);
  if (!row) throw new NotFoundError("Budget");
  return toDTO(row);
}

/** La versión del presupuesto mensual que rige en ese mes (o ninguna). */
export function monthlyBudgetFor(
  budgets: BudgetDTO[],
  month: Month,
): BudgetDTO | null {
  return budgets.find((b) => coversMonth(b, month)) ?? null;
}

function definition(b: BudgetDTO): BudgetDefinition {
  return {
    totalLimit: b.totalLimit ? new Decimal(b.totalLimit) : null,
    lines: b.lines.map((l) => ({
      categoryId: l.categoryId,
      amount: new Decimal(l.amount),
    })),
  };
}

/** Cuánto se ha gastado contra el presupuesto (en `month` si es mensual). */
export async function measureBudget(
  db: Db,
  userId: string,
  budget: BudgetDTO,
  month: Month,
): Promise<BudgetUsageDTO> {
  const { from, to } = measuredRange(budget, month);
  const slices = await categoryTotals(db, userId, "expense", from, to);
  const byCategory = new Map(slices.map((s) => [s.key, s.total]));
  const total = slices.reduce((t, s) => t.plus(s.total), ZERO);
  const u = budgetUsage(definition(budget), byCategory, total);
  return {
    from,
    to,
    overall: { ...usageDTO(u.overall), basis: u.overall.basis },
    lines: u.lines.map((l) => {
      const line = budget.lines.find((x) => x.categoryId === l.categoryId)!;
      return {
        ...usageDTO(l),
        categoryId: l.categoryId,
        name: line.name,
        icon: line.icon,
      };
    }),
    unbudgeted: money(u.unbudgeted),
  };
}

/** Historial mensual: para cada mes, el uso general con la versión que regía entonces. */
export async function monthlyHistory(
  db: Db,
  userId: string,
  budgets: BudgetDTO[],
  months: Month[],
): Promise<{ month: Month; usage: UsageDTO | null }[]> {
  if (months.length === 0) return [];
  const rows = await monthlySpendingByCategory(
    db,
    userId,
    months[0],
    months[months.length - 1],
  );
  return months.map((month) => {
    const budget = monthlyBudgetFor(budgets, month);
    if (!budget) return { month, usage: null };
    const inMonth = rows.filter((r) => r.month === month);
    const byCategory = new Map(
      inMonth.filter((r) => r.categoryId).map((r) => [r.categoryId!, r.total]),
    );
    const total = inMonth.reduce((t, r) => t.plus(r.total), ZERO);
    return {
      month,
      usage: usageDTO(
        budgetUsage(definition(budget), byCategory, total).overall,
      ),
    };
  });
}

/** Las categorías de los límites deben ser DEL usuario y de GASTO. */
async function checkLines(db: Db, userId: string, input: BudgetInput) {
  if (input.lines.length === 0) return;
  const ids = input.lines.map((l) => l.categoryId);
  const found = await db.category.findMany({
    where: { userId, id: { in: ids }, kind: "expense" },
    select: { id: true },
  });
  if (found.length !== ids.length) {
    throw new ValidationError("Choose your own expense categories", [
      { field: "lines", message: "Choose your own expense categories" },
    ]);
  }
}

function dates(input: BudgetInput, month: Month) {
  return input.period === "monthly"
    ? { startsOn: startOfMonth(month), endsOn: null }
    : { startsOn: input.startsOn!, endsOn: input.endsOn! };
}

async function insertBudget(
  tx: Db,
  userId: string,
  input: BudgetInput,
  span: { startsOn: string; endsOn: string | null },
) {
  const budget = await tx.budget.create({
    data: {
      userId,
      name: input.name,
      period: input.period,
      startsOn: isoDateToDb(span.startsOn),
      endsOn: span.endsOn ? isoDateToDb(span.endsOn) : null,
      totalLimit: input.totalLimit?.toFixed(2) ?? null,
    },
    select: { id: true },
  });
  if (input.lines.length) {
    await tx.budgetLine.createMany({
      data: input.lines.map((l) => ({
        userId,
        budgetId: budget.id,
        categoryId: l.categoryId,
        amount: l.amount.toFixed(2),
      })),
    });
  }
  return budget;
}

/** Un mensual nuevo empieza en el mes actual. Solo puede haber uno vigente. */
export async function createBudget(
  db: Db,
  userId: string,
  input: BudgetInput,
  currentMonth: Month,
): Promise<{ id: string }> {
  await checkLines(db, userId, input);
  return atomically(db, async (tx) => {
    if (input.period === "monthly") {
      const clash = await tx.budget.findFirst({
        where: {
          userId,
          period: "monthly",
          OR: [
            { endsOn: null },
            { endsOn: { gte: isoDateToDb(startOfMonth(currentMonth)) } },
          ],
        },
      });
      if (clash) {
        throw new ValidationError(
          "You already have a monthly budget. Edit it instead.",
        );
      }
    }
    return insertBudget(tx, userId, input, dates(input, currentMonth));
  });
}

/** Editar. Un mensual que ya regía en meses pasados se versiona (ver arriba). */
export async function updateBudget(
  db: Db,
  userId: string,
  id: string,
  input: BudgetInput,
  currentMonth: Month,
): Promise<{ id: string }> {
  ensureId(id, "Budget");
  await checkLines(db, userId, input);
  return atomically(db, async (tx) => {
    const existing = await tx.budget.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget");
    if (existing.period !== input.period) {
      throw new ValidationError(
        "A budget can't switch between monthly and custom.",
      );
    }
    if (existing.period === "monthly") {
      const endsOn = existing.endsOn ? isoDateFromDb(existing.endsOn) : null;
      if (endsOn && endsOn < startOfMonth(currentMonth)) {
        throw new ValidationError("This is a past version — it can't change.");
      }
      if (isoDateFromDb(existing.startsOn) < startOfMonth(currentMonth)) {
        await tx.budget.updateMany({
          where: { id, userId },
          data: {
            endsOn: isoDateToDb(endOfMonth(addMonths(currentMonth, -1))),
          },
        });
        return insertBudget(tx, userId, input, {
          startsOn: startOfMonth(currentMonth),
          endsOn: null,
        });
      }
    }
    // Mismo mes (o por período): se cambia en el lugar.
    const span =
      existing.period === "monthly"
        ? { startsOn: isoDateFromDb(existing.startsOn), endsOn: null }
        : dates(input, currentMonth);
    await tx.budget.updateMany({
      where: { id, userId },
      data: {
        name: input.name,
        startsOn: isoDateToDb(span.startsOn),
        endsOn: span.endsOn ? isoDateToDb(span.endsOn) : null,
        totalLimit: input.totalLimit?.toFixed(2) ?? null,
      },
    });
    await tx.budgetLine.deleteMany({ where: { userId, budgetId: id } });
    if (input.lines.length) {
      await tx.budgetLine.createMany({
        data: input.lines.map((l) => ({
          userId,
          budgetId: id,
          categoryId: l.categoryId,
          amount: l.amount.toFixed(2),
        })),
      });
    }
    return { id };
  });
}

/**
 * Por período: se borra. Mensual: deja de regir desde este mes; si ya regía en meses
 * pasados, esos meses conservan su historial (la versión se cierra en vez de borrarse).
 */
export async function deleteBudget(
  db: Db,
  userId: string,
  id: string,
  currentMonth: Month,
): Promise<void> {
  ensureId(id, "Budget");
  const existing = await db.budget.findFirst({ where: { id, userId } });
  if (!existing) throw new NotFoundError("Budget");
  if (
    existing.period === "monthly" &&
    existing.endsOn &&
    isoDateFromDb(existing.endsOn) < startOfMonth(currentMonth)
  ) {
    throw new ValidationError("This is a past version — it stays as history.");
  }
  if (
    existing.period === "monthly" &&
    isoDateFromDb(existing.startsOn) < startOfMonth(currentMonth)
  ) {
    await db.budget.updateMany({
      where: { id, userId },
      data: { endsOn: isoDateToDb(endOfMonth(addMonths(currentMonth, -1))) },
    });
    return;
  }
  await db.budget.deleteMany({ where: { id, userId } });
}
