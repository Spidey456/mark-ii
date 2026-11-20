// Consultas de análisis: totales por período, por mes, por categoría; ahorro y deuda en el
// tiempo. Las sumas las hace la base (SUM + GROUP BY); la lógica de negocio (rellenar meses,
// comparar, saldos de deuda) vive en el dominio y está probada allí.

import { endOfMonth, monthOf } from "@/domain/dates";
import { debtBalanceAt, type DebtEvent } from "@/domain/debts";
import { Decimal, sum, ZERO } from "@/domain/money";
import { fillMonths, type MonthTotals, type Slice } from "@/domain/reports";
import type { CategoryKind, IsoDate, Month } from "@/domain/types";
import { isoDateFromDb } from "../dto";
import type { Db } from "../prisma";

const dec = (v: string | null | undefined) => new Decimal(v ?? "0");

/** Ingresos y gastos entre dos fechas (inclusive). Las transferencias no cuentan. */
export async function periodTotals(
  db: Db,
  userId: string,
  from: IsoDate,
  to: IsoDate,
): Promise<{ income: Decimal; expenses: Decimal }> {
  const [row] = await db.$queryRaw<{ income: string; expenses: string }[]>`
    SELECT COALESCE(SUM("amount") FILTER (WHERE "kind" = 'income'), 0)::text  AS "income",
           COALESCE(SUM("amount") FILTER (WHERE "kind" = 'expense'), 0)::text AS "expenses"
    FROM "transactions"
    WHERE "user_id" = ${userId}::uuid
      AND "occurred_on" BETWEEN ${from}::date AND ${to}::date`;
  return { income: dec(row?.income), expenses: dec(row?.expenses) };
}

/** Ingresos y gastos de cada mes del rango (los meses vacíos van en cero). */
export async function monthlyTotals(
  db: Db,
  userId: string,
  fromMonth: Month,
  toMonth: Month,
): Promise<MonthTotals[]> {
  const rows = await db.$queryRaw<
    { month: string; income: string; expenses: string }[]
  >`
    SELECT to_char("occurred_on", 'YYYY-MM') AS "month",
           COALESCE(SUM("amount") FILTER (WHERE "kind" = 'income'), 0)::text  AS "income",
           COALESCE(SUM("amount") FILTER (WHERE "kind" = 'expense'), 0)::text AS "expenses"
    FROM "transactions"
    WHERE "user_id" = ${userId}::uuid
      AND "occurred_on" BETWEEN ${`${fromMonth}-01`}::date AND ${endOfMonth(toMonth)}::date
    GROUP BY 1`;
  return fillMonths(
    rows.map((r) => ({
      month: r.month,
      income: dec(r.income),
      expenses: dec(r.expenses),
    })),
    fromMonth,
    toMonth,
  );
}

export interface CategorySlice extends Slice {
  icon: string | null;
}

/** Total por categoría (de gasto o de ingreso) en el período, de mayor a menor. */
export async function categoryTotals(
  db: Db,
  userId: string,
  kind: CategoryKind,
  from: IsoDate,
  to: IsoDate,
): Promise<CategorySlice[]> {
  const rows = await db.$queryRaw<
    {
      category_id: string | null;
      name: string | null;
      icon: string | null;
      total: string;
    }[]
  >`
    SELECT t."category_id", c."name", c."icon", SUM(t."amount")::text AS "total"
    FROM "transactions" t
    LEFT JOIN "categories" c ON c."user_id" = t."user_id" AND c."id" = t."category_id"
    WHERE t."user_id" = ${userId}::uuid
      AND t."kind" = ${kind}::"transaction_kind"
      AND t."occurred_on" BETWEEN ${from}::date AND ${to}::date
    GROUP BY t."category_id", c."name", c."icon"
    ORDER BY SUM(t."amount") DESC`;
  return rows.map((r) => ({
    key: r.category_id ?? "none",
    name: r.name ?? "Uncategorized",
    icon: r.icon,
    total: dec(r.total),
  }));
}

/** Gasto por (mes, categoría): el historial de presupuestos se calcula con UNA consulta. */
export async function monthlySpendingByCategory(
  db: Db,
  userId: string,
  fromMonth: Month,
  toMonth: Month,
): Promise<{ month: Month; categoryId: string | null; total: Decimal }[]> {
  const rows = await db.$queryRaw<
    { month: string; category_id: string | null; total: string }[]
  >`
    SELECT to_char("occurred_on", 'YYYY-MM') AS "month", "category_id",
           SUM("amount")::text AS "total"
    FROM "transactions"
    WHERE "user_id" = ${userId}::uuid AND "kind" = 'expense'
      AND "occurred_on" BETWEEN ${`${fromMonth}-01`}::date AND ${endOfMonth(toMonth)}::date
    GROUP BY 1, 2`;
  return rows.map((r) => ({
    month: r.month,
    categoryId: r.category_id,
    total: dec(r.total),
  }));
}

/** Lo apartado en metas (aportes − retiros) en el rango. Sin rango: todo lo ahorrado. */
export async function savedBetween(
  db: Db,
  userId: string,
  from?: IsoDate,
  to?: IsoDate,
  { activeOnly = false } = {},
): Promise<Decimal> {
  const [row] = await db.$queryRaw<{ total: string }[]>`
    SELECT COALESCE(SUM(c."amount"), 0)::text AS "total"
    FROM "goal_contributions" c
    JOIN "savings_goals" g ON g."user_id" = c."user_id" AND g."id" = c."goal_id"
    WHERE c."user_id" = ${userId}::uuid
      AND (${from ?? null}::date IS NULL OR c."occurred_on" >= ${from ?? null}::date)
      AND (${to ?? null}::date IS NULL OR c."occurred_on" <= ${to ?? null}::date)
      AND (NOT ${activeOnly} OR g."archived_at" IS NULL)`;
  return dec(row?.total);
}

/** Ahorro neto de cada mes del rango. */
export async function monthlySavings(
  db: Db,
  userId: string,
  fromMonth: Month,
  toMonth: Month,
): Promise<{ month: Month; saved: Decimal }[]> {
  const rows = await db.$queryRaw<{ month: string; saved: string }[]>`
    SELECT to_char("occurred_on", 'YYYY-MM') AS "month", SUM("amount")::text AS "saved"
    FROM "goal_contributions"
    WHERE "user_id" = ${userId}::uuid
      AND "occurred_on" BETWEEN ${`${fromMonth}-01`}::date AND ${endOfMonth(toMonth)}::date
    GROUP BY 1`;
  const byMonth = new Map(rows.map((r) => [r.month, dec(r.saved)]));
  return fillMonths([], fromMonth, toMonth).map(({ month }) => ({
    month,
    saved: byMonth.get(month) ?? ZERO,
  }));
}

/**
 * Deuda pendiente total al cierre de cada mes. Pocas filas por usuario (deudas, pagos y
 * cargos), así que se traen y el dominio calcula cada saldo con la misma regla de siempre.
 */
export async function debtEvolution(
  db: Db,
  userId: string,
  months: Month[],
): Promise<{ month: Month; outstanding: Decimal }[]> {
  const [debts, payments, charges] = await Promise.all([
    db.debt.findMany({
      where: { userId },
      select: {
        id: true,
        openingBalance: true,
        openedOn: true,
        closedAt: true,
      },
    }),
    db.transaction.findMany({
      where: { userId, debtId: { not: null } },
      select: { debtId: true, occurredOn: true, amount: true },
    }),
    db.debtAdjustment.findMany({
      where: { userId },
      select: { debtId: true, occurredOn: true, amount: true },
    }),
  ]);
  const events = new Map<string, DebtEvent[]>();
  const push = (debtId: string, e: DebtEvent) =>
    events.set(debtId, [...(events.get(debtId) ?? []), e]);
  for (const p of payments) {
    push(p.debtId!, {
      on: isoDateFromDb(p.occurredOn),
      amount: dec(p.amount.toString()),
      kind: "payment",
    });
  }
  for (const c of charges) {
    push(c.debtId, {
      on: isoDateFromDb(c.occurredOn),
      amount: dec(c.amount.toString()),
      kind: "charge",
    });
  }
  return months.map((month) => {
    const end = endOfMonth(month);
    const outstanding = sum(
      debts.map((d) => {
        // Una deuda marcada como saldada deja de contar desde el mes en que se cerró.
        if (
          d.closedAt &&
          monthOf(d.closedAt.toISOString().slice(0, 10)) <= month
        ) {
          return ZERO;
        }
        const balance = debtBalanceAt(
          {
            openingBalance: dec(d.openingBalance.toString()),
            openedOn: isoDateFromDb(d.openedOn),
          },
          events.get(d.id) ?? [],
          end,
        );
        return Decimal.max(ZERO, balance);
      }),
    );
    return { month, outstanding };
  });
}
