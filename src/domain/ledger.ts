// El libro contable: saldos de cuentas y totales de un período.
//
// Regla central: el saldo de una cuenta NUNCA se guarda; se calcula de sus movimientos.
// Así no hay forma de que "el saldo" y "los movimientos" digan cosas distintas.

import { ZERO, type Decimal } from "./money";
import type { Account, IsoDate, Transaction } from "./types";

/** Cuánto cambia el saldo de UNA cuenta por UN movimiento (positivo, negativo o cero). */
export function effectOn(accountId: string, tx: Transaction): Decimal {
  switch (tx.kind) {
    case "income":
      return tx.accountId === accountId ? tx.amount : ZERO;
    case "expense":
      return tx.accountId === accountId ? tx.amount.negated() : ZERO;
    case "transfer":
      // Sale de una cuenta y entra en otra: el total del usuario no cambia.
      if (tx.accountId === accountId) return tx.amount.negated();
      if (tx.toAccountId === accountId) return tx.amount;
      return ZERO;
  }
}

/**
 * Saldo de una cuenta = saldo inicial + efecto de cada movimiento.
 * Con `upTo`, solo cuenta movimientos hasta esa fecha (inclusive): el saldo "al cierre de".
 */
export function accountBalance(
  account: Pick<Account, "id" | "initialBalance">,
  transactions: Transaction[],
  upTo?: IsoDate,
): Decimal {
  return transactions
    .filter((tx) => upTo === undefined || tx.occurredOn <= upTo)
    .reduce(
      (balance, tx) => balance.plus(effectOn(account.id, tx)),
      account.initialBalance,
    );
}

export interface PeriodTotals {
  income: Decimal;
  expenses: Decimal;
  /** Flujo de caja: ingresos − gastos. Las transferencias no cuentan. */
  net: Decimal;
}

/** Ingresos y gastos entre dos fechas (ambas inclusive). Las transferencias se ignoran. */
export function periodTotals(
  transactions: Transaction[],
  from: IsoDate,
  to: IsoDate,
): PeriodTotals {
  let income = ZERO;
  let expenses = ZERO;
  for (const tx of transactions) {
    if (tx.occurredOn < from || tx.occurredOn > to) continue;
    if (tx.kind === "income") income = income.plus(tx.amount);
    if (tx.kind === "expense") expenses = expenses.plus(tx.amount);
  }
  return { income, expenses, net: income.minus(expenses) };
}
