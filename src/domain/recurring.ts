// Calendario de lo recurrente (ingresos/gastos que se repiten, pagos de deudas).
//
// Todas las ocurrencias se calculan desde el ANCLA (la primera fecha), nunca encadenando la
// anterior. Encadenar "corre" las fechas: 31 ene → 28 feb → 28 mar → 28 abr… Desde el ancla:
// 31 ene → 28 feb → 31 mar → 30 abr. Así es como cobran los bancos y los empleadores.

import { addDays, addMonthsToDate, daysBetween, monthsBetween } from "./dates";
import type { Frequency, IsoDate } from "./types";

/** La ocurrencia número `n` (0 = el ancla). */
export function occurrenceAt(
  anchor: IsoDate,
  frequency: Frequency,
  n: number,
): IsoDate {
  switch (frequency) {
    case "weekly":
      return addDays(anchor, 7 * n);
    case "biweekly":
      return addDays(anchor, 14 * n);
    case "monthly":
      return addMonthsToDate(anchor, n);
    case "yearly":
      return addMonthsToDate(anchor, 12 * n);
  }
}

/** Primera ocurrencia ESTRICTAMENTE posterior a `after`. */
export function nextOccurrence(
  anchor: IsoDate,
  frequency: Frequency,
  after: IsoDate,
): IsoDate {
  if (after < anchor) return anchor;
  // Estimación directa (sin recorrer años de fechas) y luego un ajuste fino.
  let n: number;
  if (frequency === "weekly" || frequency === "biweekly") {
    const step = frequency === "weekly" ? 7 : 14;
    n = Math.floor(daysBetween(anchor, after) / step);
  } else {
    const months = monthsBetween(anchor.slice(0, 7), after.slice(0, 7));
    n = frequency === "monthly" ? months : Math.floor(months / 12);
  }
  n = Math.max(0, n - 1);
  while (occurrenceAt(anchor, frequency, n) <= after) n += 1;
  return occurrenceAt(anchor, frequency, n);
}

/** Primera ocurrencia en o después de `date`. */
export function occurrenceOnOrAfter(
  anchor: IsoDate,
  frequency: Frequency,
  date: IsoDate,
): IsoDate {
  return nextOccurrence(anchor, frequency, addDays(date, -1));
}

/** Las ocurrencias entre dos fechas (ambas incluidas). `limit` evita listas infinitas. */
export function occurrencesBetween(
  anchor: IsoDate,
  frequency: Frequency,
  from: IsoDate,
  to: IsoDate,
  limit = 400,
): IsoDate[] {
  const dates: IsoDate[] = [];
  let next = occurrenceOnOrAfter(anchor, frequency, from);
  while (next <= to && dates.length < limit) {
    dates.push(next);
    next = nextOccurrence(anchor, frequency, next);
  }
  return dates;
}

export type DueStatus = "overdue" | "today" | "soon" | "later";

/** ¿Qué tan cerca está? "soon" = dentro de los próximos 7 días. */
export function dueStatus(dueOn: IsoDate, today: IsoDate): DueStatus {
  if (dueOn < today) return "overdue";
  if (dueOn === today) return "today";
  return daysBetween(today, dueOn) <= 7 ? "soon" : "later";
}

/** Cuántas veces por año ocurre (para convertir a un estimado mensual). */
export const PER_YEAR: Record<Frequency, number> = {
  weekly: 52,
  biweekly: 26,
  monthly: 12,
  yearly: 1,
};
