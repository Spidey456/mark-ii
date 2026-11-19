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

export type ProfileInput = z.infer<typeof profileInput>;
export type AccountInput = z.infer<typeof accountInput>;
export type CategoryInput = z.infer<typeof categoryInput>;
