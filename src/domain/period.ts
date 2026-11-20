// El PERÍODO que se está mirando: un mes, un año o un rango de fechas.
//
// Cambiar de período solo cambia lo que se MIRA: ninguna función de aquí modifica registros.
// Vive en la URL (?m=2026-11, ?y=2026, ?from=…&to=…), así recargar o compartir conserva la vista.

import {
  addDays,
  addMonths,
  daysBetween,
  endOfMonth,
  isIsoDate,
  isMonth,
  monthOf,
  startOfMonth,
} from "./dates";
import type { IsoDate, Month } from "./types";

export type Period =
  | { kind: "month"; month: Month }
  | { kind: "year"; year: number }
  | { kind: "range"; from: IsoDate; to: IsoDate };

/** Un rango no puede pasar de 5 años: mantiene las consultas acotadas. */
export const MAX_RANGE_DAYS = 366 * 5;

export function periodBounds(period: Period): { from: IsoDate; to: IsoDate } {
  switch (period.kind) {
    case "month":
      return {
        from: startOfMonth(period.month),
        to: endOfMonth(period.month),
      };
    case "year":
      return { from: `${period.year}-01-01`, to: `${period.year}-12-31` };
    case "range":
      return { from: period.from, to: period.to };
  }
}

/** Avanza o retrocede el período: un mes, un año, o un rango de la misma duración. */
export function shiftPeriod(period: Period, n: number): Period {
  switch (period.kind) {
    case "month":
      return { kind: "month", month: addMonths(period.month, n) };
    case "year":
      return { kind: "year", year: period.year + n };
    case "range": {
      const length = daysBetween(period.from, period.to) + 1;
      return {
        kind: "range",
        from: addDays(period.from, length * n),
        to: addDays(period.to, length * n),
      };
    }
  }
}

/** El período anterior, para comparar ("vs. el mes pasado"). */
export function previousPeriod(period: Period): Period {
  return shiftPeriod(period, -1);
}

/** ¿Contiene el período a esta fecha? */
export function periodContains(period: Period, date: IsoDate): boolean {
  const { from, to } = periodBounds(period);
  return date >= from && date <= to;
}

/** Los meses que toca el período (para gráficos por mes). */
export function periodMonths(period: Period): { from: Month; to: Month } {
  const { from, to } = periodBounds(period);
  return { from: monthOf(from), to: monthOf(to) };
}

type Params = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Lee el período de la URL. Lo inválido (o un rango al revés o enorme) se ignora y se usa
 * el mes por defecto: un enlace mal escrito nunca rompe la pantalla.
 */
export function parsePeriod(params: Params, defaultMonth: Month): Period {
  const from = single(params.from);
  const to = single(params.to);
  if (from && to && isIsoDate(from) && isIsoDate(to) && from <= to) {
    if (daysBetween(from, to) <= MAX_RANGE_DAYS) {
      return { kind: "range", from, to };
    }
  }
  const year = single(params.y);
  if (year && /^\d{4}$/.test(year) && Number(year) >= 1970) {
    return { kind: "year", year: Number(year) };
  }
  const month = single(params.m);
  if (month && isMonth(month)) return { kind: "month", month };
  return { kind: "month", month: defaultMonth };
}

/** El período como parámetros de URL (lo inverso de parsePeriod). */
export function periodParams(period: Period): Record<string, string> {
  switch (period.kind) {
    case "month":
      return { m: period.month };
    case "year":
      return { y: String(period.year) };
    case "range":
      return { from: period.from, to: period.to };
  }
}
