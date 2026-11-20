// Cuentas: dónde está el dinero del usuario.

import { Decimal } from "@/domain/money";
import type { AccountType } from "@/domain/types";
import type { AccountInput } from "@/lib/validation";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface AccountDTO {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: string;
  /** Calculado del libro contable en la base, no guardado. */
  balance: string;
  openedOn: string;
  description: string | null;
  archived: boolean;
}

/**
 * Las cuentas con su saldo actual, calculado con UNA consulta SQL (SUM agrupado).
 * Mark I traía todos los movimientos a memoria; con muchos usuarios eso no escala.
 * La fórmula es la misma de domain/ledger.ts; una prueba de integración verifica que
 * SQL y dominio coinciden.
 */
export async function listAccounts(
  db: Db,
  userId: string,
  {
    includeArchived = false,
    onlyId,
  }: { includeArchived?: boolean; onlyId?: string } = {},
): Promise<AccountDTO[]> {
  const rows = await db.$queryRaw<
    {
      id: string;
      name: string;
      type: AccountType;
      currency: string;
      initial_balance: string;
      balance: string;
      opened_on: Date;
      description: string | null;
      archived_at: Date | null;
    }[]
  >`
    SELECT a."id", a."name", a."type", a."currency",
           a."initial_balance"::text AS "initial_balance",
           (a."initial_balance" + COALESCE(SUM(
              CASE
                WHEN t."kind" = 'income'   AND t."account_id"    = a."id" THEN  t."amount"
                WHEN t."kind" = 'expense'  AND t."account_id"    = a."id" THEN -t."amount"
                WHEN t."kind" = 'transfer' AND t."account_id"    = a."id" THEN -t."amount"
                WHEN t."kind" = 'transfer' AND t."to_account_id" = a."id" THEN  t."amount"
                ELSE 0
              END), 0))::text AS "balance",
           a."opened_on", a."description", a."archived_at"
    FROM "accounts" a
    LEFT JOIN "transactions" t
      ON t."user_id" = a."user_id"
     AND (t."account_id" = a."id" OR t."to_account_id" = a."id")
    WHERE a."user_id" = ${userId}::uuid
      AND (${includeArchived || onlyId !== undefined} OR a."archived_at" IS NULL)
      AND (${onlyId ?? null}::uuid IS NULL OR a."id" = ${onlyId ?? null}::uuid)
    GROUP BY a."id"
    ORDER BY a."archived_at" NULLS FIRST, a."created_at"`;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    currency: r.currency,
    initialBalance: money(new Decimal(r.initial_balance)),
    balance: money(new Decimal(r.balance)),
    openedOn: isoDateFromDb(r.opened_on),
    description: r.description,
    archived: r.archived_at !== null,
  }));
}

export async function createAccount(
  db: Db,
  userId: string,
  input: AccountInput,
): Promise<AccountDTO> {
  const profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) throw new NotFoundError("Profile");

  // Nombres únicos (sin importar mayúsculas) entre las cuentas activas: evita "Cash" y "cash".
  const same = await db.account.findFirst({
    where: {
      userId,
      archivedAt: null,
      name: { equals: input.name, mode: "insensitive" },
    },
  });
  if (same) {
    throw new ValidationError("You already have an account with that name", [
      { field: "name", message: "You already have an account with that name" },
    ]);
  }

  const row = await db.account.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      // Una moneda por usuario (por ahora): la cuenta hereda la del perfil.
      currency: profile.currency,
      initialBalance: input.initialBalance.toString(),
      openedOn: isoDateToDb(input.openedOn),
      description: input.description ?? null,
    },
  });
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    currency: row.currency,
    initialBalance: money(new Decimal(row.initialBalance.toString())),
    balance: money(new Decimal(row.initialBalance.toString())),
    openedOn: isoDateFromDb(row.openedOn),
    description: row.description,
    archived: false,
  };
}

export async function countAccounts(db: Db, userId: string): Promise<number> {
  return db.account.count({ where: { userId } });
}

export async function getAccount(
  db: Db,
  userId: string,
  id: string,
): Promise<AccountDTO> {
  ensureId(id, "Account");
  const [account] = await listAccounts(db, userId, { onlyId: id });
  if (!account) throw new NotFoundError("Account");
  return account;
}

/** Nombre, tipo, descripción, saldo inicial y fecha de apertura. La moneda no cambia. */
export async function updateAccount(
  db: Db,
  userId: string,
  id: string,
  input: AccountInput,
): Promise<void> {
  ensureId(id, "Account");
  const same = await db.account.findFirst({
    where: {
      userId,
      archivedAt: null,
      id: { not: id },
      name: { equals: input.name, mode: "insensitive" },
    },
  });
  if (same) {
    throw new ValidationError("You already have an account with that name", [
      { field: "name", message: "You already have an account with that name" },
    ]);
  }
  const { count } = await db.account.updateMany({
    where: { id, userId },
    data: {
      name: input.name,
      type: input.type,
      initialBalance: input.initialBalance.toString(),
      openedOn: isoDateToDb(input.openedOn),
      description: input.description ?? null,
    },
  });
  if (count === 0) throw new NotFoundError("Account");
}

/**
 * Archivar: la cuenta deja de aparecer en los formularios y en el balance total, pero su
 * historial se conserva. Se puede desarchivar.
 */
export async function setAccountArchived(
  db: Db,
  userId: string,
  id: string,
  archived: boolean,
): Promise<void> {
  ensureId(id, "Account");
  const count = archived
    ? await db.$executeRaw`UPDATE "accounts" SET "archived_at" = now(), "updated_at" = now()
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid`
    : (
        await db.account.updateMany({
          where: { id, userId },
          data: { archivedAt: null },
        })
      ).count;
  if (count === 0) throw new NotFoundError("Account");
}

/** Borrar solo si nunca se usó; si tiene movimientos, se archiva (el historial importa). */
export async function deleteAccount(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Account");
  const [used, recurring] = await Promise.all([
    db.transaction.count({
      where: { userId, OR: [{ accountId: id }, { toAccountId: id }] },
    }),
    db.recurringTemplate.count({ where: { userId, accountId: id } }),
  ]);
  if (used > 0 || recurring > 0) {
    throw new ValidationError(
      "This account has history. Archive it instead — nothing will be lost.",
    );
  }
  const { count } = await db.account.deleteMany({ where: { id, userId } });
  if (count === 0) throw new NotFoundError("Account");
}

/** Cuentas activas para los selectores de los formularios. */
export async function accountOptions(
  db: Db,
  userId: string,
): Promise<{ id: string; name: string; type: AccountType; balance: string }[]> {
  return (await listAccounts(db, userId)).map(
    ({ id, name, type, balance }) => ({
      id,
      name,
      type,
      balance,
    }),
  );
}
