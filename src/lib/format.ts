// Cómo se MUESTRAN los datos. Funciones puras, para servidor y navegador.

import { Decimal, formatMoney } from "@/domain/money";

/** "1234.5" (como viaja en los DTO) → "$1,234.50" en la moneda del usuario. */
export function money(value: string, currency: string): string {
  return formatMoney(new Decimal(value), currency);
}

/** Solo el símbolo: "USD" → "$", "NIO" → "NIO" (o "C$" según el navegador), "EUR" → "€". */
export function currencySymbol(currency: string): string {
  const part = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? currency;
}

/** "Alex" → "Hi, Alex"; sin nombre → "Hi there". */
export function greeting(name: string | null): string {
  return name ? `Hi, ${name}` : "Hi there";
}
