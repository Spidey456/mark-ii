import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    // El dominio y la validación no necesitan navegador: corren en Node.
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
