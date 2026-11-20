// Tipos del dominio: la FORMA de los datos con los que trabajan las reglas de negocio.
// No ejecutan nada; son contratos que TypeScript verifica mientras escribes.

import type { Decimal } from "decimal.js";

/** Código ISO 4217 de tres letras: "USD", "NIO", "EUR"… */
export type CurrencyCode = string;

/** Fecha de calendario sin hora, en ISO: "2026-11-18". */
export type IsoDate = string;

/** Un mes en ISO: "2026-11". */
export type Month = string;

export type AccountType = "cash" | "bank" | "savings" | "wallet" | "other";
export type CategoryKind = "income" | "expense";
export type TransactionKind = "income" | "expense" | "transfer";
export type Frequency = "weekly" | "biweekly" | "monthly" | "yearly";
export type DebtType =
  | "personal_loan"
  | "credit_card"
  | "bank_loan"
  | "borrowed"
  | "installments"
  | "other";
export type BudgetPeriod = "monthly" | "custom";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: CurrencyCode;
  /** Saldo al abrir la cuenta en la app. El saldo actual se CALCULA, no se guarda. */
  initialBalance: Decimal;
  openedOn: IsoDate;
  archived: boolean;
}

export interface Category {
  id: string;
  kind: CategoryKind;
  name: string;
  icon: string | null;
  color: string | null;
  archived: boolean;
}

/** Un registro del libro contable. */
export interface Transaction {
  id: string;
  kind: TransactionKind;
  occurredOn: IsoDate;
  /** Siempre positivo: el `kind` dice si el dinero entra, sale o se mueve. */
  amount: Decimal;
  accountId: string;
  /** Solo en transferencias: la cuenta que recibe. */
  toAccountId: string | null;
  categoryId: string | null;
}
