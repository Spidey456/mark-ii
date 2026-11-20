// Validación de todo lo que llega desde afuera (formularios, URL, API). Compartida entre
// servidor y navegador. Regla de oro: nunca confiar en lo que manda el navegador.
// Repite a propósito los CHECK de la base: Zod da mensajes claros; la base es la red final.

import { z } from "zod";
import { isIsoDate, isMonth, isTimeZone } from "@/domain/dates";
import { Decimal, isCurrencyCode } from "@/domain/money";

// ── Piezas ──────────────────────────────────────────────────────────────────

export const id = z.uuid("Invalid identifier");
export const isoDate = z
  .string()
  .refine(isIsoDate, "Use a valid date (YYYY-MM-DD)");
export const month = z.string().refine(isMonth, "Use a valid month (YYYY-MM)");
export const currencyCode = z
  .string()
  .trim()
  .toUpperCase()
  .refine(isCurrencyCode, "Choose a valid currency");
export const timeZone = z.string().refine(isTimeZone, "Unknown time zone");

const MONEY_PATTERN = /^\d{1,12}(\.\d{1,2})?$/; // cabe en NUMERIC(14,2)

/** Texto o número → Decimal exacto. Acepta comas de miles ("1,250.50"). */
function moneyFrom(value: string | number) {
  return String(value).trim().replace(/,/g, "");
}

/** Un monto positivo (de una transacción, una meta…). */
export const positiveAmount = z
  .union([z.string(), z.number()])
  .transform(moneyFrom)
  .refine((v) => MONEY_PATTERN.test(v), "Enter an amount with up to 2 decimals")
  .transform((v) => new Decimal(v))
  .refine((v) => v.gt(0), "The amount must be greater than zero");

/** Un saldo, que puede ser negativo (una cuenta sobregirada). */
export const signedAmount = z
  .union([z.string(), z.number()])
  .transform(moneyFrom)
  .refine(
    (v) => /^-?\d{1,12}(\.\d{1,2})?$/.test(v),
    "Enter an amount with up to 2 decimals",
  )
  .transform((v) => new Decimal(v));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((v) => (v === "" ? null : v))
    .nullish();

const requiredName = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Give it a name")
    .max(max, `Keep it under ${max} characters`);

// ── Autenticación ───────────────────────────────────────────────────────────

// Primero limpiar y DESPUÉS validar: un correo pegado con un espacio al final (muy común en
// el celular) no debe rechazarse.
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));
export const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters"); // límite de bcrypt

export const signUpInput = z.object({ email, password: newPassword });
export const signInInput = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(72),
});

// ── Perfil, cuentas y categorías ────────────────────────────────────────────

export const profileInput = z.object({
  displayName: optionalText(60),
  currency: currencyCode,
  timezone: timeZone,
});

export const ACCOUNT_TYPES = [
  "cash",
  "bank",
  "savings",
  "wallet",
  "other",
] as const;

export const accountInput = z.object({
  name: requiredName(60),
  type: z.enum(ACCOUNT_TYPES),
  initialBalance: signedAmount.default(new Decimal(0)),
  openedOn: isoDate,
  description: optionalText(200),
});

export const categoryInput = z.object({
  kind: z.enum(["income", "expense"]),
  name: requiredName(40),
  icon: optionalText(16),
  color: optionalText(16),
});

export const categoriesInput = z
  .array(categoryInput)
  .max(60, "That's a lot of categories — add the rest later");

export const categoryUpdateInput = z.object({
  name: requiredName(40),
  icon: optionalText(16),
});

// ── Piezas opcionales de formularios ────────────────────────────────────────
// Un <select> o <input> vacío llega como "": eso significa "nada", no un valor inválido.

const blankToNull = (v: unknown) =>
  v === "" || v === undefined ? null : typeof v === "string" ? v.trim() : v;

const optionalId = z.preprocess(blankToNull, id.nullable());
const optionalDate = z.preprocess(blankToNull, isoDate.nullable());
const optionalPositive = z.preprocess(blankToNull, positiveAmount.nullable());
const clientRef = z.preprocess(blankToNull, id.nullable());

/** Cero o más (un saldo de deuda puede empezar en 0). */
const nonNegativeAmount = z
  .union([z.string(), z.number()])
  .transform(moneyFrom)
  .refine((v) => MONEY_PATTERN.test(v), "Enter an amount with up to 2 decimals")
  .transform((v) => new Decimal(v));

export const FREQUENCIES = ["weekly", "biweekly", "monthly", "yearly"] as const;

// ── Movimientos ─────────────────────────────────────────────────────────────

export const TRANSACTION_KINDS = ["expense", "income", "transfer"] as const;

export const transactionInput = z
  .object({
    kind: z.enum(TRANSACTION_KINDS),
    amount: positiveAmount,
    occurredOn: isoDate,
    accountId: optionalId,
    toAccountId: optionalId,
    categoryId: optionalId,
    debtId: optionalId,
    description: optionalText(120),
    note: optionalText(500),
    clientRef,
  })
  .superRefine((v, ctx) => {
    if (!v.accountId) {
      ctx.addIssue({
        code: "custom",
        path: ["accountId"],
        message: "Choose an account",
      });
    }
    if (v.kind === "transfer") {
      if (!v.toAccountId) {
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Choose where the money goes",
        });
      } else if (v.toAccountId === v.accountId) {
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Pick two different accounts",
        });
      }
    }
  })
  // Cada tipo solo conserva lo que le corresponde (lo demás se descarta, no se rechaza:
  // el formulario puede haber cambiado de tipo con campos llenos).
  .transform((v) => ({
    ...v,
    accountId: v.accountId as string,
    toAccountId: v.kind === "transfer" ? v.toAccountId : null,
    categoryId: v.kind === "transfer" ? null : v.categoryId,
    debtId: v.kind === "expense" ? v.debtId : null,
  }));

// ── Recurrentes ─────────────────────────────────────────────────────────────

export const recurringInput = z.object({
  kind: z.enum(["income", "expense"]),
  description: requiredName(120),
  amount: positiveAmount,
  accountId: id,
  categoryId: optionalId,
  frequency: z.enum(FREQUENCIES),
  startOn: isoDate,
});

export const recordOccurrenceInput = z.object({
  /** La ocurrencia que el usuario VIO al tocar "Record": evita registrar dos de un toque doble. */
  occurrenceOn: isoDate,
  amount: positiveAmount,
  occurredOn: isoDate,
  accountId: id,
  clientRef,
});

// ── Deudas ──────────────────────────────────────────────────────────────────

export const DEBT_TYPES = [
  "credit_card",
  "personal_loan",
  "bank_loan",
  "borrowed",
  "installments",
  "other",
] as const;

const interestRate = z.preprocess(
  blankToNull,
  z
    .string()
    .regex(/^\d{1,4}(\.\d{1,3})?$/, "Use a rate like 18 or 18.5")
    .transform((v) => new Decimal(v))
    .refine((v) => v.lte(1000), "That rate looks too high")
    .nullable(),
);

export const debtInput = z
  .object({
    name: requiredName(60),
    type: z.enum(DEBT_TYPES),
    originalAmount: positiveAmount,
    /** Vacío = lo debes todo todavía (una deuda nueva). */
    openingBalance: z.preprocess(blankToNull, nonNegativeAmount.nullable()),
    openedOn: isoDate,
    interestRate,
    paymentFrequency: z.preprocess(blankToNull, z.enum(FREQUENCIES).nullable()),
    dueOn: optionalDate,
    minimumPayment: optionalPositive,
    notes: optionalText(500),
  })
  .transform((v) => ({
    ...v,
    openingBalance: v.openingBalance ?? v.originalAmount,
  }));

export const debtAdjustmentInput = z.object({
  amount: positiveAmount,
  occurredOn: isoDate,
  note: optionalText(120),
  clientRef,
});

// ── Metas de ahorro ─────────────────────────────────────────────────────────

export const goalInput = z.object({
  name: requiredName(60),
  icon: optionalText(16),
  targetAmount: positiveAmount,
  targetOn: optionalDate,
  accountId: optionalId,
  description: optionalText(200),
});

export const contributionInput = z
  .object({
    direction: z.enum(["add", "withdraw"]),
    amount: positiveAmount,
    occurredOn: isoDate,
    note: optionalText(120),
    clientRef,
  })
  .transform(({ direction, amount, ...rest }) => ({
    ...rest,
    /** Con signo: + aporte, − retiro. */
    amount: direction === "add" ? amount : amount.negated(),
  }));

// ── Presupuestos ────────────────────────────────────────────────────────────

export const budgetInput = z
  .object({
    name: requiredName(60),
    period: z.enum(["monthly", "custom"]),
    startsOn: optionalDate,
    endsOn: optionalDate,
    totalLimit: optionalPositive,
    lines: z
      .array(z.object({ categoryId: id, amount: positiveAmount }))
      .max(60, "That's a lot of limits — keep it to 60"),
  })
  .superRefine((v, ctx) => {
    if (v.period === "custom") {
      if (!v.startsOn)
        ctx.addIssue({
          code: "custom",
          path: ["startsOn"],
          message: "When does it start?",
        });
      if (!v.endsOn)
        ctx.addIssue({
          code: "custom",
          path: ["endsOn"],
          message: "When does it end?",
        });
      if (v.startsOn && v.endsOn && v.endsOn < v.startsOn)
        ctx.addIssue({
          code: "custom",
          path: ["endsOn"],
          message: "The end must be after the start",
        });
    }
    if (!v.totalLimit && v.lines.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["totalLimit"],
        message: "Set an overall limit, a category limit, or both",
      });
    }
    const seen = new Set<string>();
    for (const line of v.lines) {
      if (seen.has(line.categoryId)) {
        ctx.addIssue({
          code: "custom",
          path: ["lines"],
          message: "Each category can only appear once",
        });
        break;
      }
      seen.add(line.categoryId);
    }
  });

export type ProfileInput = z.infer<typeof profileInput>;
export type AccountInput = z.infer<typeof accountInput>;
export type CategoryInput = z.infer<typeof categoryInput>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateInput>;
export type TransactionInput = z.infer<typeof transactionInput>;
export type RecurringInput = z.infer<typeof recurringInput>;
export type RecordOccurrenceInput = z.infer<typeof recordOccurrenceInput>;
export type DebtInput = z.infer<typeof debtInput>;
export type DebtAdjustmentInput = z.infer<typeof debtAdjustmentInput>;
export type GoalInput = z.infer<typeof goalInput>;
export type ContributionInput = z.infer<typeof contributionInput>;
export type BudgetInput = z.infer<typeof budgetInput>;
