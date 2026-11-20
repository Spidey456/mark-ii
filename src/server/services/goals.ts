// Metas de ahorro. Lo ahorrado = suma de aportes (+) y retiros (−); nunca queda negativo.
// Ahorrar es APARTAR: no cambia el saldo de ninguna cuenta (ver docs/ARQUITECTURA.md §3).

import { goalProgress, monthlyToReach } from "@/domain/goals";
import { Decimal } from "@/domain/money";
import type { IsoDate } from "@/domain/types";
import type { ContributionInput, GoalInput } from "@/lib/validation";
import { atomically, isUniqueViolation, lockRow } from "../atomic";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface GoalDTO {
  id: string;
  name: string;
  icon: string | null;
  targetAmount: string;
  saved: string;
  remaining: string;
  /** 0 a 1. */
  ratio: number;
  reached: boolean;
  targetOn: string | null;
  /** Cuánto apartar por mes para llegar a tiempo (si hay fecha). */
  monthlyNeeded: string | null;
  account: { id: string; name: string } | null;
  description: string | null;
  archived: boolean;
}

interface GoalRow {
  id: string;
  name: string;
  icon: string | null;
  target_amount: string;
  saved: string;
  target_on: Date | null;
  account_id: string | null;
  account_name: string | null;
  description: string | null;
  archived_at: Date | null;
}

function toDTO(r: GoalRow, today: IsoDate): GoalDTO {
  const target = new Decimal(r.target_amount);
  const saved = new Decimal(r.saved);
  const progress = goalProgress(target, saved);
  const targetOn = r.target_on ? isoDateFromDb(r.target_on) : null;
  const monthly = monthlyToReach(target, saved, today, targetOn);
  return {
    id: r.id,
    name: r.name,
    icon: r.icon,
    targetAmount: money(target),
    saved: money(saved),
    remaining: money(progress.remaining),
    ratio: progress.ratio,
    reached: progress.reached,
    targetOn,
    monthlyNeeded: monthly ? money(monthly) : null,
    account:
      r.account_id && r.account_name
        ? { id: r.account_id, name: r.account_name }
        : null,
    description: r.description,
    archived: r.archived_at !== null,
  };
}

async function queryGoals(db: Db, userId: string, onlyId?: string) {
  return db.$queryRaw<GoalRow[]>`
    SELECT g."id", g."name", g."icon", g."target_amount"::text AS "target_amount",
           COALESCE((SELECT SUM(c."amount") FROM "goal_contributions" c
                     WHERE c."user_id" = g."user_id" AND c."goal_id" = g."id"), 0)::text AS "saved",
           g."target_on", g."account_id", a."name" AS "account_name",
           g."description", g."archived_at"
    FROM "savings_goals" g
    LEFT JOIN "accounts" a ON a."user_id" = g."user_id" AND a."id" = g."account_id"
    WHERE g."user_id" = ${userId}::uuid
      AND (${onlyId ?? null}::uuid IS NULL OR g."id" = ${onlyId ?? null}::uuid)
    ORDER BY g."archived_at" NULLS FIRST, g."created_at"`;
}

export async function listGoals(
  db: Db,
  userId: string,
  today: IsoDate,
): Promise<GoalDTO[]> {
  return (await queryGoals(db, userId)).map((r) => toDTO(r, today));
}

export interface ContributionDTO {
  id: string;
  amount: string;
  occurredOn: string;
  note: string | null;
}

export async function getGoal(
  db: Db,
  userId: string,
  id: string,
  today: IsoDate,
): Promise<{ goal: GoalDTO; contributions: ContributionDTO[] }> {
  ensureId(id, "Goal");
  const [row] = await queryGoals(db, userId, id);
  if (!row) throw new NotFoundError("Goal");
  const rows = await db.goalContribution.findMany({
    where: { userId, goalId: id },
    orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
  });
  return {
    goal: toDTO(row, today),
    contributions: rows.map((c) => ({
      id: c.id,
      amount: money(new Decimal(c.amount.toString())),
      occurredOn: isoDateFromDb(c.occurredOn),
      note: c.note,
    })),
  };
}

/** La cuenta opcional debe ser del usuario (la clave compuesta lo respalda en la base). */
async function checkAccount(db: Db, userId: string, accountId: string | null) {
  if (!accountId) return;
  const account = await db.account.findFirst({
    where: { id: accountId, userId },
  });
  if (!account) {
    throw new ValidationError("Choose one of your accounts", [
      { field: "accountId", message: "Choose one of your accounts" },
    ]);
  }
}

function goalColumns(userId: string, input: GoalInput) {
  return {
    name: input.name,
    icon: input.icon ?? null,
    targetAmount: input.targetAmount.toFixed(2),
    targetOn: input.targetOn ? isoDateToDb(input.targetOn) : null,
    accountUserId: input.accountId ? userId : null,
    accountId: input.accountId,
    description: input.description ?? null,
  };
}

export async function createGoal(
  db: Db,
  userId: string,
  input: GoalInput,
): Promise<{ id: string }> {
  await checkAccount(db, userId, input.accountId);
  return db.savingsGoal.create({
    data: { userId, ...goalColumns(userId, input) },
    select: { id: true },
  });
}

export async function updateGoal(
  db: Db,
  userId: string,
  id: string,
  input: GoalInput,
): Promise<void> {
  ensureId(id, "Goal");
  await checkAccount(db, userId, input.accountId);
  const { count } = await db.savingsGoal.updateMany({
    where: { id, userId },
    data: goalColumns(userId, input),
  });
  if (count === 0) throw new NotFoundError("Goal");
}

export async function setGoalArchived(
  db: Db,
  userId: string,
  id: string,
  archived: boolean,
): Promise<void> {
  ensureId(id, "Goal");
  const count = archived
    ? await db.$executeRaw`UPDATE "savings_goals" SET "archived_at" = now(), "updated_at" = now()
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid`
    : (
        await db.savingsGoal.updateMany({
          where: { id, userId },
          data: { archivedAt: null },
        })
      ).count;
  if (count === 0) throw new NotFoundError("Goal");
}

export async function deleteGoal(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Goal");
  const { count } = await db.savingsGoal.deleteMany({ where: { id, userId } });
  if (count === 0) throw new NotFoundError("Goal");
}

async function savedSoFar(tx: Db, userId: string, goalId: string) {
  const { _sum } = await tx.goalContribution.aggregate({
    where: { userId, goalId },
    _sum: { amount: true },
  });
  return new Decimal(_sum.amount?.toString() ?? "0");
}

/** Aporte (+) o retiro (−). Un retiro no puede sacar más de lo apartado. */
export async function addContribution(
  db: Db,
  userId: string,
  goalId: string,
  input: ContributionInput,
): Promise<void> {
  ensureId(goalId, "Goal");
  if (input.clientRef) {
    const same = await db.goalContribution.findFirst({
      where: { userId, clientRef: input.clientRef },
    });
    if (same) return;
  }
  try {
    await atomically(db, async (tx) => {
      if (!(await lockRow(tx, "savings_goals", userId, goalId))) {
        throw new NotFoundError("Goal");
      }
      const saved = await savedSoFar(tx, userId, goalId);
      if (saved.plus(input.amount).lt(0)) {
        const message = `You can withdraw up to ${saved.toFixed(2)}`;
        throw new ValidationError(message, [{ field: "amount", message }]);
      }
      await tx.goalContribution.create({
        data: {
          userId,
          goalId,
          amount: input.amount.toFixed(2),
          occurredOn: isoDateToDb(input.occurredOn),
          note: input.note ?? null,
          clientRef: input.clientRef,
        },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ValidationError("This was already saved.");
    }
    throw error;
  }
}

/** Borrar un aporte no puede dejar la meta en negativo (si después hubo retiros). */
export async function deleteContribution(
  db: Db,
  userId: string,
  id: string,
): Promise<{ goalId: string }> {
  ensureId(id, "Contribution");
  return atomically(db, async (tx) => {
    const row = await tx.goalContribution.findFirst({ where: { id, userId } });
    if (!row) throw new NotFoundError("Contribution");
    await lockRow(tx, "savings_goals", userId, row.goalId);
    const saved = await savedSoFar(tx, userId, row.goalId);
    if (saved.minus(row.amount.toString()).lt(0)) {
      throw new ValidationError(
        "Delete the later withdrawals first — this goal would go below zero.",
      );
    }
    await tx.goalContribution.deleteMany({ where: { id, userId } });
    return { goalId: row.goalId };
  });
}
