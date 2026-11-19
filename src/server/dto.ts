// DTO: la forma en que los datos SALEN hacia la interfaz o la API.
//   • El dinero viaja como TEXTO con 2 decimales ("171.25"), nunca como número JSON.
//   • Nunca salen userId ni columnas internas.

import { toCents, type Decimal } from "@/domain/money";

export function money(value: Decimal): string {
  return toCents(value).toFixed(2);
}

/** Un DATE de PostgreSQL llega como Date a medianoche UTC → "2026-11-18". */
export function isoDateFromDb(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** "2026-11-18" → Date a medianoche UTC, que PostgreSQL guarda como ese mismo día. */
export function isoDateToDb(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
