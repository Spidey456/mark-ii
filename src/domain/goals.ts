// Metas de ahorro: cuánto llevas, cuánto falta y (si hay fecha) cuánto apartar por mes.

import { monthOf, monthsBetween } from "./dates";
import { Decimal, ZERO } from "./money";
import type { IsoDate } from "./types";

export interface GoalProgress {
  /** 0 a 1, para barras de progreso. */
  ratio: number;
  /** Lo que falta (nunca negativo). */
  remaining: Decimal;
  reached: boolean;
}

export function goalProgress(target: Decimal, saved: Decimal): GoalProgress {
  const ratio = target.lte(0)
    ? 0
    : Math.min(1, Math.max(0, saved.div(target).toNumber()));
  const remaining = Decimal.max(ZERO, target.minus(saved));
  return { ratio, remaining, reached: saved.gte(target) };
}

/**
 * Cuánto apartar cada mes para llegar a tiempo (redondeado hacia arriba al centavo, para no
 * quedarse corto). null si no hay fecha, ya se logró o la fecha ya pasó.
 */
export function monthlyToReach(
  target: Decimal,
  saved: Decimal,
  today: IsoDate,
  targetOn: IsoDate | null,
): Decimal | null {
  const { remaining, reached } = goalProgress(target, saved);
  if (!targetOn || reached || targetOn < today) return null;
  // Este mes cuenta: con fecha en el mes actual hay 1 mes; el próximo, 2.
  const months = Math.max(
    1,
    monthsBetween(monthOf(today), monthOf(targetOn)) + 1,
  );
  return remaining.div(months).toDecimalPlaces(2, Decimal.ROUND_UP);
}
