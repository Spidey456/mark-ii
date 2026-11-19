// Fechas y meses como TEXTO ISO ("2026-11-18", "2026-11"), sin el objeto Date.
//
// Date siempre lleva hora y zona horaria; con usuarios en distintos países, el mismo instante
// es "hoy" para uno y "mañana" para otro. Una fecha de calendario en texto no tiene ese
// problema, y además se ordena comparando texto: "2026-11-30" < "2026-12-01".

import type { IsoDate, Month } from "./types";

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/;

export function isMonth(text: string): text is Month {
  return MONTH_PATTERN.test(text);
}

/** ¿Es una fecha real? Rechaza "2027-02-30". */
export function isIsoDate(text: string): text is IsoDate {
  const m = DATE_PATTERN.exec(text);
  if (!m) return false;
  const day = Number(m[3]);
  return day >= 1 && day <= daysInMonth(`${m[1]}-${m[2]}`);
}

function parts(month: Month) {
  return { year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)) };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(month: Month): number {
  const { year, month: m } = parts(month);
  // prettier-ignore
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[m - 1];
}

/** "2026-11-18" → "2026-11" */
export function monthOf(date: IsoDate): Month {
  return date.slice(0, 7);
}

export function startOfMonth(month: Month): IsoDate {
  return `${month}-01`;
}

export function endOfMonth(month: Month): IsoDate {
  return `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
}

/** addMonths("2026-11", 2) → "2027-01" (también con n negativo). */
export function addMonths(month: Month, n: number): Month {
  const { year, month: m } = parts(month);
  const total = year * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Meses de `from` a `to`: monthsBetween("2026-11", "2027-01") → 2. */
export function monthsBetween(from: Month, to: Month): number {
  const a = parts(from);
  const b = parts(to);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

/** ¿Existe esta zona horaria IANA ("America/Managua", "Europe/Madrid")? */
export function isTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * La fecha de calendario de un instante en una zona horaria.
 * El servidor corre en UTC: a las 7 p.m. del 30 nov en Managua, para él ya es 1 dic.
 * Recibe el instante como argumento (no lee el reloj) para seguir siendo pura.
 */
export function localDate(instant: Date, timeZone: string): IsoDate {
  // "en-CA" escribe AAAA-MM-DD, igual que ISO.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
