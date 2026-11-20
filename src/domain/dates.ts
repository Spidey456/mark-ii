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

// ── Aritmética de días ──────────────────────────────────────────────────────
// Date.UTC trabaja con días de calendario puros (sin zona horaria ni horario de verano).
// Recibe la fecha como argumento: no lee el reloj, así que la función sigue siendo pura.

const DAY_MS = 86_400_000;

function toUtc(date: IsoDate): number {
  return Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
  );
}

function fromUtc(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** addDays("2026-11-30", 1) → "2026-12-01" */
export function addDays(date: IsoDate, n: number): IsoDate {
  return fromUtc(toUtc(date) + n * DAY_MS);
}

/** Días de `from` a `to`: daysBetween("2026-11-01", "2026-11-15") → 14. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/**
 * Suma meses a una fecha sin pasarse del último día: addMonthsToDate("2026-01-31", 1) →
 * "2026-02-28". Siempre se calcula desde la fecha original (el ancla), no encadenando.
 */
export function addMonthsToDate(date: IsoDate, n: number): IsoDate {
  const month = addMonths(monthOf(date), n);
  const day = Math.min(Number(date.slice(8, 10)), daysInMonth(month));
  return `${month}-${String(day).padStart(2, "0")}`;
}

/** Los meses de `from` a `to`, ambos incluidos: ["2026-11", "2026-12", "2027-01"]. */
export function monthsInRange(from: Month, to: Month): Month[] {
  const count = monthsBetween(from, to);
  return Array.from({ length: Math.max(0, count + 1) }, (_, i) =>
    addMonths(from, i),
  );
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

/** La hora (0–23) de un instante en una zona horaria. Pura: el instante llega como argumento. */
export function localHour(instant: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  }).format(instant);
  return Number(hour) % 24;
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
