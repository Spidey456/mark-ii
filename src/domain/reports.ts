// Cálculos de reportes: series por mes, comparaciones entre períodos y agrupaciones.

import { monthsInRange } from "./dates";
import { Decimal, sum, ZERO } from "./money";
import type { Month } from "./types";

export interface MonthTotals {
  month: Month;
  income: Decimal;
  expenses: Decimal;
}

/** Completa con ceros los meses sin movimientos: un mes vacío es un dato, no un hueco. */
export function fillMonths(
  rows: MonthTotals[],
  from: Month,
  to: Month,
): MonthTotals[] {
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  return monthsInRange(from, to).map(
    (month) => byMonth.get(month) ?? { month, income: ZERO, expenses: ZERO },
  );
}

/**
 * Cambio relativo: change(120, 100) → 0.2 (+20 %). null si antes era 0 (no hay base para
 * comparar: "+∞ %" no le dice nada a nadie).
 */
export function change(current: Decimal, previous: Decimal): number | null {
  if (previous.isZero()) return null;
  return current.minus(previous).div(previous.abs()).toNumber();
}

/** Qué parte de lo que entró se quedó: (ingresos − gastos) / ingresos. */
export function savingsRate(income: Decimal, expenses: Decimal): number | null {
  if (income.lte(0)) return null;
  return income.minus(expenses).div(income).toNumber();
}

export interface Slice {
  key: string;
  name: string;
  total: Decimal;
}

/**
 * Las `n` porciones mayores y el resto junto en "Other": más de 6 barras ya no se leen.
 * Entrada en cualquier orden; salida de mayor a menor, con "Other" al final.
 */
export function topWithOther(slices: Slice[], n = 6): Slice[] {
  const sorted = [...slices].sort((a, b) => b.total.comparedTo(a.total));
  if (sorted.length <= n) return sorted;
  const rest = sorted.slice(n - 1);
  return [
    ...sorted.slice(0, n - 1),
    { key: "other", name: "Other", total: sum(rest.map((s) => s.total)) },
  ];
}

export interface SliceComparison {
  key: string;
  name: string;
  current: Decimal;
  previous: Decimal;
  change: number | null;
}

/** Cada categoría en este período contra el anterior (incluye las que bajaron a cero). */
export function compareSlices(
  current: Slice[],
  previous: Slice[],
): SliceComparison[] {
  const before = new Map(previous.map((s) => [s.key, s]));
  const rows: SliceComparison[] = current.map((s) => {
    const prev = before.get(s.key)?.total ?? ZERO;
    return {
      key: s.key,
      name: s.name,
      current: s.total,
      previous: prev,
      change: change(s.total, prev),
    };
  });
  for (const s of previous) {
    if (!current.some((c) => c.key === s.key)) {
      rows.push({
        key: s.key,
        name: s.name,
        current: ZERO,
        previous: s.total,
        change: -1,
      });
    }
  }
  return rows.sort(
    (a, b) =>
      b.current.comparedTo(a.current) || b.previous.comparedTo(a.previous),
  );
}
