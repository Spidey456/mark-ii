// Operaciones que tocan varios registros: o se guardan todas, o ninguna.

import { Prisma } from "@/generated/prisma/client";
import type { Db, PrismaClientInstance } from "./prisma";

/**
 * Corre `fn` dentro de una transacción de la base. Si `db` ya ES una transacción (las
 * pruebas corren todo dentro de una que se deshace), la reutiliza.
 */
export async function atomically<T>(
  db: Db,
  fn: (tx: Db) => Promise<T>,
): Promise<T> {
  const client = db as Db & Partial<Pick<PrismaClientInstance, "$transaction">>;
  if (typeof client.$transaction === "function") {
    return client.$transaction((tx) => fn(tx), {
      maxWait: 10_000,
      timeout: 20_000,
    });
  }
  return fn(db);
}

/** ¿La base rechazó un duplicado (UNIQUE)? Así se reconoce un doble envío. */
export function isUniqueViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P2002";
  }
  return error instanceof Error && /Unique constraint/i.test(error.message);
}

/**
 * Bloquea una fila hasta que termine la transacción: dos pagos simultáneos a la misma deuda
 * (o dos retiros de una meta) se atienden uno tras otro, nunca a la vez con el mismo saldo.
 */
export async function lockRow(
  tx: Db,
  table: "debts" | "savings_goals" | "recurring_templates",
  userId: string,
  id: string,
): Promise<boolean> {
  // El nombre de la tabla viene de la lista de arriba (no del usuario): es seguro interpolarlo.
  const rows = await tx.$queryRawUnsafe<{ id: string }[]>(
    `SELECT "id" FROM "${table}" WHERE "user_id" = $1::uuid AND "id" = $2::uuid FOR UPDATE`,
    userId,
    id,
  );
  return rows.length === 1;
}
