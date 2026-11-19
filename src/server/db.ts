// El cliente de base de datos de la app (patrón de Mark I).
//
// `server-only`: el build falla si algo del navegador importa este archivo.
// Perezoso: se crea en la PRIMERA consulta, no al importar. `next build` importa todas las
// páginas para analizarlas pero no consulta la base, así que compilar no necesita secretos.
import "server-only";

import { createPrismaClient, type PrismaClientInstance } from "./prisma";

// Una sola instancia por proceso (cada cliente abre su propio grupo de conexiones). En
// desarrollo Next recarga módulos al guardar; `globalThis` evita abrir un grupo por recarga.
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClientInstance;
};

function client(): PrismaClientInstance {
  globalForPrisma.prisma ??= createPrismaClient(process.env.DATABASE_URL);
  return globalForPrisma.prisma;
}

export const db = new Proxy({} as PrismaClientInstance, {
  get(_target, property) {
    const real = client();
    const value = Reflect.get(real, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
