// Aritmética de dinero exacta (el mismo principio de Mark I).
//
// `number` de JavaScript es binario: 0.1 + 0.2 = 0.30000000000000004. Con miles de registros
// los centavos dejan de cuadrar. `Decimal` trabaja en base 10, como en papel.
// Regla del proyecto: el dinero NUNCA es `number`.

import { Decimal } from "decimal.js";
import type { CurrencyCode } from "./types";

export { Decimal };

export const ZERO = new Decimal(0);

/** Suma una lista de montos. Lista vacía → 0. */
export function sum(values: Decimal[]): Decimal {
  return values.reduce((total, v) => total.plus(v), ZERO);
}

/** Redondea a centavos con la regla escolar (0.005 → 0.01). */
export function toCents(value: Decimal): Decimal {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

let monedasValidas: Set<string> | null = null;

/** ¿Es un código de moneda que el navegador y el servidor saben mostrar? */
export function isCurrencyCode(code: string): boolean {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  monedasValidas ??= new Set(Intl.supportedValuesOf("currency"));
  return monedasValidas.has(code);
}

/**
 * Texto para mostrar: formatMoney(1234.5, "USD") → "$1,234.50".
 * Intl conoce el símbolo y los decimales de cada moneda (el yen no lleva centavos).
 * Se le pasa TEXTO, no number, para no perder precisión en montos grandes.
 */
export function formatMoney(
  amount: Decimal,
  currency: CurrencyCode,
  locale = "en-US",
): string {
  const rounded = toCents(amount);
  // Un negativo diminuto que redondea a 0 no debe mostrarse como "-$0.00".
  const value = rounded.isZero() ? rounded.abs() : rounded;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(value.toFixed(2) as Intl.StringNumericLiteral);
}
