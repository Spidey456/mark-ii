// Configuración de la línea de comandos de Prisma. Carga .env.local con las reglas de Next.

import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Las migraciones usan la conexión directa (session pooler); la app usa DATABASE_URL.
    url: process.env.DIRECT_URL,
  },
});
