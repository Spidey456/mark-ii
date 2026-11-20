// Presupuestos: cuánto se ha gastado contra lo planeado.
//
// Un presupuesto puede tener un límite TOTAL, límites por CATEGORÍA, o ambos. Nada es
// obligatorio: no se asume que todo el mundo presupuesta igual.

import { endOfMonth, startOfMonth } from "./dates";
import { Decimal, sum, ZERO } from "./money";
import type { BudgetPeriod, IsoDate, Month } from "./types";

export type UsageStatus = "ok" | "warning" | "over";

/** Desde el 80 % se avisa; pasado el 100 %, se excedió. */
export const WARNING_RATIO = 0.8;

export interface Usage {
  limit: Decimal;
  spent: Decimal;
  /** Puede ser negativo: cuánto se pasó. */
  remaining: Decimal;
  /** spent / limit (puede pasar de 1). */
  ratio: number;
  status: UsageStatus;
}

export function usage(limit: Decimal, spent: Decimal): Usage {
  const ratio = limit.lte(0) ? 0 : spent.div(limit).toNumber();
  return {
    limit,
    spent,
    remaining: limit.minus(spent),
    ratio,
    status: ratio > 1 ? "over" : ratio >= WARNING_RATIO ? "warning" : "ok",
  };
}

export interface BudgetDefinition {
  totalLimit: Decimal | null;
  lines: { categoryId: string; amount: Decimal }[];
}

export interface BudgetUsage {
  lines: (Usage & { categoryId: string })[];
  /**
   * "total": todo el gasto del período contra el límite total.
   * "categories": sin límite total, la suma de las categorías con límite.
   */
  overall: Usage & { basis: "total" | "categories" };
  /** Gastado en categorías sin límite (incluye lo que no tiene categoría). */
  unbudgeted: Decimal;
}

/**
 * @param spentByCategory gasto del período por categoría (clave = id de categoría).
 * @param totalSpent todo el gasto del período (con y sin categoría).
 */
export function budgetUsage(
  budget: BudgetDefinition,
  spentByCategory: ReadonlyMap<string, Decimal>,
  totalSpent: Decimal,
): BudgetUsage {
  const lines = budget.lines.map((line) => ({
    categoryId: line.categoryId,
    ...usage(line.amount, spentByCategory.get(line.categoryId) ?? ZERO),
  }));
  const linedSpent = sum(lines.map((l) => l.spent));
  const overall = budget.totalLimit
    ? { ...usage(budget.totalLimit, totalSpent), basis: "total" as const }
    : {
        ...usage(sum(lines.map((l) => l.limit)), linedSpent),
        basis: "categories" as const,
      };
  return {
    lines,
    overall,
    unbudgeted: Decimal.max(ZERO, totalSpent.minus(linedSpent)),
  };
}

export interface BudgetSpan {
  period: BudgetPeriod;
  startsOn: IsoDate;
  endsOn: IsoDate | null;
}

/** ¿Rige este presupuesto mensual en ese mes? */
export function coversMonth(budget: BudgetSpan, month: Month): boolean {
  if (budget.period !== "monthly") return false;
  return (
    budget.startsOn <= startOfMonth(month) &&
    (budget.endsOn === null || budget.endsOn >= endOfMonth(month))
  );
}

/**
 * Las fechas que mide: un presupuesto mensual mide UN mes (el que se mira); uno por
 * período mide su rango completo.
 */
export function measuredRange(
  budget: BudgetSpan,
  month: Month,
): { from: IsoDate; to: IsoDate } {
  if (budget.period === "monthly") {
    return { from: startOfMonth(month), to: endOfMonth(month) };
  }
  return { from: budget.startsOn, to: budget.endsOn ?? budget.startsOn };
}
