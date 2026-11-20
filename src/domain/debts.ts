// Deudas. El saldo pendiente NUNCA se guarda: se calcula de sus movimientos, igual que el
// saldo de una cuenta. Saldo = lo que se debía al registrarla + cargos − pagos.

import { occurrenceOnOrAfter } from "./recurring";
import { Decimal, ZERO } from "./money";
import type { Frequency, IsoDate } from "./types";

export interface DebtEvent {
  on: IsoDate;
  /** Siempre positivo; `kind` dice si sube (cargo/interés) o baja (pago). */
  amount: Decimal;
  kind: "payment" | "charge";
}

/** Saldo pendiente; con `upTo`, el saldo al cierre de esa fecha (para ver su evolución). */
export function debtBalance(
  openingBalance: Decimal,
  events: DebtEvent[],
  upTo?: IsoDate,
): Decimal {
  return events
    .filter((e) => upTo === undefined || e.on <= upTo)
    .reduce(
      (balance, e) =>
        e.kind === "charge" ? balance.plus(e.amount) : balance.minus(e.amount),
      openingBalance,
    );
}

/**
 * Saldo de una deuda en una fecha. Antes de registrarla en la app no se sabe cuánto se
 * debía, así que cuenta como 0 (los reportes empiezan a mostrarla desde su apertura).
 */
export function debtBalanceAt(
  debt: { openingBalance: Decimal; openedOn: IsoDate },
  events: DebtEvent[],
  date: IsoDate,
): Decimal {
  if (date < debt.openedOn) return ZERO;
  return debtBalance(debt.openingBalance, events, date);
}

/** Qué parte del monto original ya está pagada (0 a 1). Con intereses puede quedar en 0. */
export function paidRatio(originalAmount: Decimal, balance: Decimal): number {
  if (originalAmount.lte(0)) return 0;
  const ratio = originalAmount.minus(balance).div(originalAmount).toNumber();
  return Math.min(1, Math.max(0, ratio));
}

/**
 * La próxima fecha de pago. Sin frecuencia, es la fecha que puso el usuario (puede estar
 * vencida). Con frecuencia, la siguiente desde hoy, calculada desde esa fecha como ancla.
 */
export function nextDueDate(
  dueOn: IsoDate | null,
  frequency: Frequency | null,
  today: IsoDate,
): IsoDate | null {
  if (!dueOn) return null;
  if (!frequency) return dueOn;
  return occurrenceOnOrAfter(dueOn, frequency, today);
}
