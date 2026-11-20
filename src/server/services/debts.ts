// Deudas: saldo pendiente = saldo de partida + cargos − pagos (calculado, nunca guardado).
// Un PAGO es un gasto con debt_id (lo registra el servicio de movimientos); un CARGO es un
// ajuste que sube el saldo (intereses, comisiones, compras nuevas con la tarjeta).

import { nextDueDate, paidRatio } from "@/domain/debts";
import { Decimal, sum } from "@/domain/money";
import type { DebtType, Frequency, IsoDate } from "@/domain/types";
import type { DebtAdjustmentInput, DebtInput } from "@/lib/validation";
import { atomically, isUniqueViolation, lockRow } from "../atomic";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface DebtDTO {
  id: string;
  name: string;
  type: DebtType;
  originalAmount: string;
  openingBalance: string;
  balance: string;
  openedOn: string;
  interestRate: string | null;
  paymentFrequency: Frequency | null;
  dueOn: string | null;
  /** Próximo vencimiento calculado desde hoy (null si no hay fecha o ya está saldada). */
  nextDueOn: string | null;
  minimumPayment: string | null;
  notes: string | null;
  closed: boolean;
  /** Parte del monto original ya pagada (0 a 1). */
  paidRatio: number;
}

interface DebtRow {
  id: string;
  name: string;
  type: DebtType;
  original_amount: string;
  opening_balance: string;
  balance: string;
  opened_on: Date;
  interest_rate: string | null;
  payment_frequency: Frequency | null;
  due_on: Date | null;
  minimum_payment: string | null;
  notes: string | null;
  closed_at: Date | null;
}

function toDTO(r: DebtRow, today: IsoDate): DebtDTO {
  const balance = new Decimal(r.balance);
  const closed = r.closed_at !== null;
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    originalAmount: money(new Decimal(r.original_amount)),
    openingBalance: money(new Decimal(r.opening_balance)),
    balance: money(balance),
    openedOn: isoDateFromDb(r.opened_on),
    interestRate: r.interest_rate,
    paymentFrequency: r.payment_frequency,
    dueOn: r.due_on ? isoDateFromDb(r.due_on) : null,
    nextDueOn:
      closed || balance.lte(0)
        ? null
        : nextDueDate(
            r.due_on ? isoDateFromDb(r.due_on) : null,
            r.payment_frequency,
            today,
          ),
    minimumPayment: r.minimum_payment,
    notes: r.notes,
    closed,
    paidRatio: paidRatio(new Decimal(r.original_amount), balance),
  };
}

/** Una consulta con subconsultas por deuda: el saldo sale de la base ya calculado. */
async function queryDebts(db: Db, userId: string, onlyId?: string) {
  return db.$queryRaw<DebtRow[]>`
    SELECT d."id", d."name", d."type",
           d."original_amount"::text AS "original_amount",
           d."opening_balance"::text AS "opening_balance",
           (d."opening_balance"
             + COALESCE((SELECT SUM(a."amount") FROM "debt_adjustments" a
                         WHERE a."user_id" = d."user_id" AND a."debt_id" = d."id"), 0)
             - COALESCE((SELECT SUM(t."amount") FROM "transactions" t
                         WHERE t."user_id" = d."user_id" AND t."debt_id" = d."id"), 0)
           )::text AS "balance",
           d."opened_on", d."interest_rate"::text AS "interest_rate",
           d."payment_frequency", d."due_on",
           d."minimum_payment"::text AS "minimum_payment", d."notes", d."closed_at"
    FROM "debts" d
    WHERE d."user_id" = ${userId}::uuid
      AND (${onlyId ?? null}::uuid IS NULL OR d."id" = ${onlyId ?? null}::uuid)
    ORDER BY d."closed_at" NULLS FIRST, d."created_at"`;
}

export async function listDebts(
  db: Db,
  userId: string,
  today: IsoDate,
): Promise<DebtDTO[]> {
  return (await queryDebts(db, userId)).map((r) => toDTO(r, today));
}

/** Para validar un pago: saldo actual (la fila ya debe estar bloqueada por quien llama). */
export async function debtBalanceForUpdate(
  tx: Db,
  userId: string,
  debtId: string,
): Promise<{ name: string; balance: Decimal; closed: boolean }> {
  const [row] = await queryDebts(tx, userId, debtId);
  if (!row) throw new NotFoundError("Debt");
  return {
    name: row.name,
    balance: new Decimal(row.balance),
    closed: row.closed_at !== null,
  };
}

/** Deuda pendiente total: la suma de los saldos de las deudas abiertas. */
export function outstandingTotal(debts: DebtDTO[]): Decimal {
  return sum(
    debts
      .filter((d) => !d.closed)
      .map((d) => Decimal.max(0, new Decimal(d.balance))),
  );
}

export interface DebtEventDTO {
  id: string;
  kind: "payment" | "charge";
  on: string;
  amount: string;
  /** Pago: la cuenta de donde salió. Cargo: la nota. */
  detail: string | null;
}

export async function getDebt(
  db: Db,
  userId: string,
  id: string,
  today: IsoDate,
): Promise<{ debt: DebtDTO; events: DebtEventDTO[] }> {
  ensureId(id, "Debt");
  const [row] = await queryDebts(db, userId, id);
  if (!row) throw new NotFoundError("Debt");
  const [payments, charges] = await Promise.all([
    db.transaction.findMany({
      where: { userId, debtId: id },
      select: {
        id: true,
        occurredOn: true,
        amount: true,
        account: { select: { name: true } },
      },
    }),
    db.debtAdjustment.findMany({ where: { userId, debtId: id } }),
  ]);
  const events: DebtEventDTO[] = [
    ...payments.map((p) => ({
      id: p.id,
      kind: "payment" as const,
      on: isoDateFromDb(p.occurredOn),
      amount: money(new Decimal(p.amount.toString())),
      detail: p.account.name,
    })),
    ...charges.map((c) => ({
      id: c.id,
      kind: "charge" as const,
      on: isoDateFromDb(c.occurredOn),
      amount: money(new Decimal(c.amount.toString())),
      detail: c.note,
    })),
  ].sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
  return { debt: toDTO(row, today), events };
}

function debtColumns(input: DebtInput) {
  return {
    name: input.name,
    type: input.type,
    originalAmount: input.originalAmount.toFixed(2),
    openingBalance: input.openingBalance.toFixed(2),
    openedOn: isoDateToDb(input.openedOn),
    interestRate: input.interestRate?.toFixed(3) ?? null,
    paymentFrequency: input.paymentFrequency,
    dueOn: input.dueOn ? isoDateToDb(input.dueOn) : null,
    minimumPayment: input.minimumPayment?.toFixed(2) ?? null,
    notes: input.notes ?? null,
  };
}

export async function createDebt(
  db: Db,
  userId: string,
  input: DebtInput,
): Promise<{ id: string }> {
  return db.debt.create({
    data: { userId, ...debtColumns(input) },
    select: { id: true },
  });
}

export async function updateDebt(
  db: Db,
  userId: string,
  id: string,
  input: DebtInput,
): Promise<void> {
  ensureId(id, "Debt");
  const { count } = await db.debt.updateMany({
    where: { id, userId },
    data: debtColumns(input),
  });
  if (count === 0) throw new NotFoundError("Debt");
}

/** Marcar como saldada (deja de contar como deuda pendiente) o reabrir. */
export async function setDebtClosed(
  db: Db,
  userId: string,
  id: string,
  closed: boolean,
): Promise<void> {
  ensureId(id, "Debt");
  // La hora la pone la base (now()): el reloj de la app solo se lee en clock.ts.
  const count = closed
    ? await db.$executeRaw`UPDATE "debts" SET "closed_at" = now(), "updated_at" = now()
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid`
    : (
        await db.debt.updateMany({
          where: { id, userId },
          data: { closedAt: null },
        })
      ).count;
  if (count === 0) throw new NotFoundError("Debt");
}

/** Borra la deuda y sus cargos. Los PAGOS se quedan en el historial como gastos normales. */
export async function deleteDebt(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Debt");
  const { count } = await db.debt.deleteMany({ where: { id, userId } });
  if (count === 0) throw new NotFoundError("Debt");
}

export async function addDebtCharge(
  db: Db,
  userId: string,
  debtId: string,
  input: DebtAdjustmentInput,
): Promise<void> {
  ensureId(debtId, "Debt");
  if (input.clientRef) {
    const same = await db.debtAdjustment.findFirst({
      where: { userId, clientRef: input.clientRef },
    });
    if (same) return;
  }
  try {
    await atomically(db, async (tx) => {
      if (!(await lockRow(tx, "debts", userId, debtId))) {
        throw new NotFoundError("Debt");
      }
      await tx.debtAdjustment.create({
        data: {
          userId,
          debtId,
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

export async function deleteDebtCharge(
  db: Db,
  userId: string,
  id: string,
): Promise<{ debtId: string }> {
  ensureId(id, "Charge");
  const charge = await db.debtAdjustment.findFirst({ where: { id, userId } });
  if (!charge) throw new NotFoundError("Charge");
  await db.debtAdjustment.deleteMany({ where: { id, userId } });
  return { debtId: charge.debtId };
}

/** Opciones para el selector "¿es el pago de una deuda?" del formulario de gastos. */
export async function listOpenDebtOptions(
  db: Db,
  userId: string,
): Promise<{ id: string; name: string; balance: string }[]> {
  const rows = await queryDebts(db, userId);
  return rows
    .filter((r) => r.closed_at === null && new Decimal(r.balance).gt(0))
    .map((r) => ({
      id: r.id,
      name: r.name,
      balance: money(new Decimal(r.balance)),
    }));
}
