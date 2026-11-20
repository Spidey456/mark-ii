// Movimientos: ingresos, gastos y transferencias (el libro contable).
//
// Reglas que este servicio garantiza (y la base respalda con CHECK y claves compuestas):
//   • Todo pertenece al usuario de la sesión: cuentas, categorías y deudas ajenas = "no existe".
//   • La categoría corresponde al tipo (un gasto no usa una categoría de ingreso).
//   • Un pago de deuda no puede pasar de lo que se debe (con la fila de la deuda bloqueada).
//   • Un doble envío (mismo clientRef) no crea dos registros.

import type { Prisma } from "@/generated/prisma/client";
import { Decimal } from "@/domain/money";
import type { IsoDate, TransactionKind } from "@/domain/types";
import type { TransactionInput } from "@/lib/validation";
import { atomically, isUniqueViolation, lockRow } from "../atomic";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";
import { debtBalanceForUpdate } from "./debts";

export interface TransactionDTO {
  id: string;
  kind: TransactionKind;
  amount: string;
  occurredOn: string;
  account: { id: string; name: string };
  toAccount: { id: string; name: string } | null;
  category: { id: string; name: string; icon: string | null } | null;
  debt: { id: string; name: string } | null;
  fromRecurring: boolean;
  description: string | null;
  note: string | null;
}

const INCLUDE = {
  account: { select: { id: true, name: true } },
  toAccount: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true } },
  debt: { select: { id: true, name: true } },
} satisfies Prisma.TransactionInclude;

type Row = Prisma.TransactionGetPayload<{ include: typeof INCLUDE }>;

function toDTO(row: Row): TransactionDTO {
  return {
    id: row.id,
    kind: row.kind,
    amount: money(new Decimal(row.amount.toString())),
    occurredOn: isoDateFromDb(row.occurredOn),
    account: row.account,
    toAccount: row.toAccount,
    category: row.category,
    debt: row.debt,
    fromRecurring: row.recurringId !== null,
    description: row.description,
    note: row.note,
  };
}

export async function getTransaction(
  db: Db,
  userId: string,
  id: string,
): Promise<TransactionDTO> {
  ensureId(id, "Transaction");
  const row = await db.transaction.findFirst({
    where: { id, userId },
    include: INCLUDE,
  });
  if (!row) throw new NotFoundError("Transaction");
  return toDTO(row);
}

const invalid = (field: string, message: string) =>
  new ValidationError(message, [{ field, message }]);

interface Existing {
  id: string;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  debtId: string | null;
  amount: Prisma.Decimal;
  recurringId: string | null;
}

/**
 * Revisa que todo lo que el movimiento menciona exista, sea del usuario y tenga sentido.
 * Al editar, se permite conservar una cuenta o categoría que luego se archivó.
 */
async function checkReferences(
  tx: Db,
  userId: string,
  input: TransactionInput,
  existing?: Existing,
) {
  const accounts = await tx.account.findMany({
    where: {
      userId,
      id: {
        in: [input.accountId, input.toAccountId].filter(Boolean) as string[],
      },
    },
    select: { id: true, archivedAt: true },
  });
  const usable = (id: string, kept: (string | null)[]) => {
    const a = accounts.find((x) => x.id === id);
    if (!a) return "missing";
    if (a.archivedAt && !kept.includes(id)) return "archived";
    return "ok";
  };
  const kept = existing ? [existing.accountId, existing.toAccountId] : [];
  const from = usable(input.accountId, kept);
  if (from !== "ok") {
    throw invalid(
      "accountId",
      from === "missing"
        ? "Choose one of your accounts"
        : "That account is archived",
    );
  }
  if (input.toAccountId) {
    const to = usable(input.toAccountId, kept);
    if (to !== "ok") {
      throw invalid(
        "toAccountId",
        to === "missing"
          ? "Choose one of your accounts"
          : "That account is archived",
      );
    }
  }

  if (input.categoryId) {
    const category = await tx.category.findFirst({
      where: { id: input.categoryId, userId },
      select: { kind: true, archivedAt: true },
    });
    if (!category) throw invalid("categoryId", "Choose one of your categories");
    if (category.kind !== input.kind) {
      throw invalid(
        "categoryId",
        input.kind === "income"
          ? "Pick an income category"
          : "Pick an expense category",
      );
    }
    if (category.archivedAt && existing?.categoryId !== input.categoryId) {
      throw invalid("categoryId", "That category is archived");
    }
  }

  if (existing?.recurringId && input.kind === "transfer") {
    throw invalid(
      "kind",
      "This came from a recurring item, so it can't become a transfer",
    );
  }

  if (input.debtId) {
    // Bloquea la deuda: dos pagos simultáneos no pueden ver el mismo saldo.
    if (!(await lockRow(tx, "debts", userId, input.debtId))) {
      throw invalid("debtId", "Choose one of your debts");
    }
    const debt = await debtBalanceForUpdate(tx, userId, input.debtId);
    if (debt.closed && existing?.debtId !== input.debtId) {
      throw invalid("debtId", "That debt is marked as paid off");
    }
    // Al editar un pago, su monto anterior "vuelve" al saldo antes de comparar.
    const available =
      existing?.debtId === input.debtId
        ? debt.balance.plus(existing.amount.toString())
        : debt.balance;
    if (input.amount.gt(available)) {
      throw invalid(
        "amount",
        `That's more than you owe (${available.toFixed(2)})`,
      );
    }
    return debt.name;
  }
  return null;
}

function columns(userId: string, input: TransactionInput) {
  return {
    kind: input.kind,
    amount: input.amount.toFixed(2),
    occurredOn: isoDateToDb(input.occurredOn),
    accountId: input.accountId,
    toAccountUserId: input.toAccountId ? userId : null,
    toAccountId: input.toAccountId,
    categoryUserId: input.categoryId ? userId : null,
    categoryId: input.categoryId,
    debtUserId: input.debtId ? userId : null,
    debtId: input.debtId,
    note: input.note ?? null,
  };
}

export async function createTransaction(
  db: Db,
  userId: string,
  input: TransactionInput,
): Promise<{ id: string }> {
  // Doble envío secuencial (dos toques): el primero ya está guardado, se devuelve ese.
  if (input.clientRef) {
    const same = await db.transaction.findFirst({
      where: { userId, clientRef: input.clientRef },
      select: { id: true },
    });
    if (same) return same;
  }
  try {
    return await atomically(db, async (tx) => {
      const debtName = await checkReferences(tx, userId, input);
      return tx.transaction.create({
        data: {
          userId,
          ...columns(userId, input),
          description:
            input.description ?? (debtName ? `${debtName} payment` : null),
          clientRef: input.clientRef,
        },
        select: { id: true },
      });
    });
  } catch (error) {
    // Doble envío simultáneo: la base (UNIQUE) detuvo al segundo.
    if (isUniqueViolation(error)) {
      throw new ValidationError("This was already saved.");
    }
    throw error;
  }
}

export async function updateTransaction(
  db: Db,
  userId: string,
  id: string,
  input: TransactionInput,
): Promise<void> {
  ensureId(id, "Transaction");
  await atomically(db, async (tx) => {
    const existing = await tx.transaction.findFirst({
      where: { id, userId },
      select: {
        id: true,
        accountId: true,
        toAccountId: true,
        categoryId: true,
        debtId: true,
        amount: true,
        recurringId: true,
      },
    });
    if (!existing) throw new NotFoundError("Transaction");
    await checkReferences(tx, userId, input, existing);
    // El filtro por userId va también en la escritura, no solo en la lectura.
    await tx.transaction.updateMany({
      where: { id, userId },
      data: {
        ...columns(userId, input),
        description: input.description ?? null,
      },
    });
  });
}

export async function deleteTransaction(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Transaction");
  const { count } = await db.transaction.deleteMany({ where: { id, userId } });
  if (count === 0) throw new NotFoundError("Transaction");
}

// ── Historial con filtros ───────────────────────────────────────────────────

export interface TransactionFilters {
  from?: IsoDate;
  to?: IsoDate;
  kind?: TransactionKind;
  accountId?: string;
  /** "none" = sin categoría. */
  categoryId?: string;
  debtId?: string;
  /** Lo registrado desde una plantilla recurrente. */
  recurringId?: string;
  q?: string;
  limit: number;
}

function whereFor(
  userId: string,
  f: Omit<TransactionFilters, "limit">,
): Prisma.TransactionWhereInput {
  const and: Prisma.TransactionWhereInput[] = [];
  if (f.accountId) {
    and.push({
      OR: [{ accountId: f.accountId }, { toAccountId: f.accountId }],
    });
  }
  if (f.q) {
    and.push({
      OR: [
        { description: { contains: f.q, mode: "insensitive" } },
        { note: { contains: f.q, mode: "insensitive" } },
        { category: { name: { contains: f.q, mode: "insensitive" } } },
      ],
    });
  }
  return {
    userId,
    ...(f.from || f.to
      ? {
          occurredOn: {
            ...(f.from ? { gte: isoDateToDb(f.from) } : {}),
            ...(f.to ? { lte: isoDateToDb(f.to) } : {}),
          },
        }
      : {}),
    ...(f.kind ? { kind: f.kind } : {}),
    ...(f.categoryId
      ? { categoryId: f.categoryId === "none" ? null : f.categoryId }
      : {}),
    ...(f.debtId ? { debtId: f.debtId } : {}),
    ...(f.recurringId ? { recurringId: f.recurringId } : {}),
    ...(and.length ? { AND: and } : {}),
  };
}

export interface TransactionPage {
  items: TransactionDTO[];
  hasMore: boolean;
  /** Totales de TODO lo filtrado (no solo de la página). Transferencias aparte. */
  totals: {
    income: string;
    expenses: string;
    transfers: string;
    count: number;
  };
}

export async function listTransactions(
  db: Db,
  userId: string,
  filters: TransactionFilters,
): Promise<TransactionPage> {
  const where = whereFor(userId, filters);
  const [rows, groups] = await Promise.all([
    db.transaction.findMany({
      where,
      include: INCLUDE,
      orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
      take: filters.limit + 1,
    }),
    db.transaction.groupBy({
      by: ["kind"],
      where,
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);
  const total = (kind: TransactionKind) =>
    money(
      new Decimal(
        groups.find((g) => g.kind === kind)?._sum.amount?.toString() ?? "0",
      ),
    );
  return {
    items: rows.slice(0, filters.limit).map(toDTO),
    hasMore: rows.length > filters.limit,
    totals: {
      income: total("income"),
      expenses: total("expense"),
      transfers: total("transfer"),
      count: groups.reduce((n, g) => n + g._count._all, 0),
    },
  };
}
