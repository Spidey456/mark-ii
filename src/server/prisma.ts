// Fábrica del cliente de Prisma (Prisma 7 usa un "adaptador": aquí, el driver `pg`).

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";

export function createPrismaClient(connectionString: string | undefined) {
  if (!connectionString) {
    throw new Error(
      "Missing database connection string. Check .env.local (see .env.example).",
    );
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export type PrismaClientInstance = ReturnType<typeof createPrismaClient>;

/**
 * Lo que reciben los servicios: sirve el cliente normal o una transacción. Así las pruebas
 * corren los servicios dentro de una transacción que se deshace y no dejan rastro.
 */
export type Db = Prisma.TransactionClient;
