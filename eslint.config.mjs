import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const CLOCK_MESSAGE =
  "Don't read the clock here: use today()/currentMonth() from @/server/clock (or pass the date in).";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Fronteras entre capas (igual que Mark I): la arquitectura la vigila el linter.
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/app/*",
                "@/server/*",
                "@/components/*",
                "@/generated/*",
                "next",
                "next/*",
                "react",
                "react-dom",
                "@prisma/*",
              ],
              message:
                "domain/ must stay pure: no UI, server, database or framework imports.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "@/app/*", "@prisma/*", "@/generated/*"],
              message:
                "Components don't touch the server or the database: data and actions come in as props.",
            },
          ],
        },
      ],
    },
  },

  // El reloj solo se lee en src/server/clock.ts (con connection()). Con Cache Components,
  // un `new Date()` suelto rompe el pre-renderizado; en el dominio rompería la pureza.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/clock.ts", "src/**/*.test.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: CLOCK_MESSAGE,
        },
        {
          selector:
            "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: CLOCK_MESSAGE,
        },
      ],
    },
  },

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
