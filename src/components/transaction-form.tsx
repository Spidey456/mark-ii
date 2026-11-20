"use client";
// Formulario de movimientos: crear y editar ingresos, gastos y transferencias.
// Pensado para el celular: el monto arriba y grande (teclado numérico), el tipo y la
// categoría como botones grandes, y lo opcional (nota) plegado.

import Link from "next/link";
import { useActionState, useState } from "react";
import { addDays } from "@/domain/dates";
import type { TransactionKind } from "@/domain/types";
import { EMPTY_FORM, type FormAction } from "@/lib/forms";
import { money } from "@/lib/format";
import {
  CategoryChips,
  MoneyInput,
  Segmented,
  SelectField,
  TextField,
} from "./fields";
import { IconArrowDown, IconArrowUp, IconTransfer } from "./icons";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

export interface Option {
  id: string;
  name: string;
  balance: string;
}

export interface CategoryOption {
  id: string;
  kind: "income" | "expense";
  name: string;
  icon: string | null;
}

export interface TransactionValues {
  kind: TransactionKind;
  amount: string;
  occurredOn: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  debtId: string;
  description: string;
  note: string;
}

const PLACEHOLDER: Record<TransactionKind, string> = {
  expense: "What was it for?",
  income: "Where did it come from?",
  transfer: "e.g. Moving savings",
};

export function TransactionForm({
  action,
  currency,
  symbol,
  accounts,
  categories,
  debts,
  initial,
  clientRef,
  back,
  submitLabel,
  allowTransfer = true,
  today,
}: {
  action: FormAction;
  currency: string;
  symbol: string;
  accounts: Option[];
  categories: CategoryOption[];
  debts: Option[];
  initial: TransactionValues;
  clientRef?: string;
  back: string;
  submitLabel?: string;
  allowTransfer?: boolean;
  /** "Hoy" en la zona horaria del usuario (para los atajos de fecha). */
  today: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const [showNote, setShowNote] = useState(Boolean(initial.note));
  const set =
    <K extends keyof TransactionValues>(key: K) =>
    (value: TransactionValues[K]) =>
      setV((x) => ({ ...x, [key]: value }));

  const kindCategories = categories.filter((c) => c.kind === v.kind);
  const accountOptions = accounts.map((a) => ({
    value: a.id,
    label: `${a.name} · ${money(a.balance, currency)}`,
  }));
  const err = state.fields;

  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="kind" value={v.kind} />
      <input
        type="hidden"
        name="categoryId"
        value={v.kind === "transfer" ? "" : v.categoryId}
      />
      <input type="hidden" name="back" value={back} />
      {clientRef && <input type="hidden" name="clientRef" value={clientRef} />}

      <Segmented
        label="Type"
        value={v.kind}
        onChange={(kind) =>
          setV((x) => ({
            ...x,
            kind,
            // La categoría de un tipo no sirve en otro; la deuda solo aplica a gastos.
            categoryId: kind === x.kind ? x.categoryId : "",
            debtId: kind === "expense" ? x.debtId : "",
          }))
        }
        options={[
          {
            value: "expense",
            label: (
              <>
                <IconArrowDown className="size-4 text-expense" /> Expense
              </>
            ),
            activeClassName:
              "bg-expense-soft text-ink shadow-sm ring-1 ring-border",
          },
          {
            value: "income",
            label: (
              <>
                <IconArrowUp className="size-4 text-income" /> Income
              </>
            ),
            activeClassName:
              "bg-income-soft text-ink shadow-sm ring-1 ring-border",
          },
          ...(allowTransfer
            ? [
                {
                  value: "transfer" as const,
                  label: (
                    <>
                      <IconTransfer className="size-4 text-accent" /> Transfer
                    </>
                  ),
                  activeClassName:
                    "bg-accent-soft text-ink shadow-sm ring-1 ring-border",
                },
              ]
            : []),
        ]}
      />

      <Field label="Amount" htmlFor="amount" error={err.amount}>
        <MoneyInput
          id="amount"
          name="amount"
          big
          symbol={symbol}
          value={v.amount}
          onChange={set("amount")}
          error={err.amount}
          autoFocus={!initial.amount}
        />
      </Field>

      {v.kind === "transfer" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="From"
            name="accountId"
            value={v.accountId}
            onChange={set("accountId")}
            options={accountOptions}
            placeholder="Choose an account"
            error={err.accountId}
          />
          <SelectField
            label="To"
            name="toAccountId"
            value={v.toAccountId}
            onChange={set("toAccountId")}
            options={accountOptions.filter((o) => o.value !== v.accountId)}
            placeholder="Choose an account"
            error={err.toAccountId}
          />
        </div>
      ) : (
        <SelectField
          label={v.kind === "income" ? "Received in" : "Paid from"}
          name="accountId"
          value={v.accountId}
          onChange={set("accountId")}
          options={accountOptions}
          placeholder="Choose an account"
          error={err.accountId}
        />
      )}

      {v.kind !== "transfer" && (
        <Field label="Category" error={err.categoryId}>
          <CategoryChips
            categories={kindCategories}
            value={v.categoryId}
            onChange={set("categoryId")}
            emptyHint={
              <>
                No {v.kind} categories yet.{" "}
                <Link href="/categories" className="font-medium text-accent">
                  Add some
                </Link>{" "}
                — or save it without one.
              </>
            }
          />
        </Field>
      )}

      {v.kind === "expense" && debts.length > 0 && (
        <SelectField
          label="Is it a debt payment?"
          name="debtId"
          value={v.debtId}
          onChange={set("debtId")}
          placeholder="No"
          options={debts.map((d) => ({
            value: d.id,
            label: `Yes — ${d.name} (owes ${money(d.balance, currency)})`,
          }))}
          hint="Payments lower the debt's balance too."
          error={err.debtId}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <TextField
            label="Date"
            name="occurredOn"
            type="date"
            value={v.occurredOn}
            onChange={set("occurredOn")}
            error={err.occurredOn}
            required
          />
          {/* Atajos: casi todo se registra hoy o ayer. */}
          <div className="flex gap-2">
            {[
              { label: "Today", date: today },
              { label: "Yesterday", date: addDays(today, -1) },
            ].map((d) => (
              <button
                key={d.label}
                type="button"
                aria-pressed={v.occurredOn === d.date}
                onClick={() => set("occurredOn")(d.date)}
                className={`min-h-9 rounded-full border px-3 text-sm font-medium transition ${
                  v.occurredOn === d.date
                    ? "border-accent bg-accent-soft text-ink"
                    : "border-border text-ink-2 hover:bg-surface-2"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <TextField
          label="Description"
          name="description"
          value={v.description}
          onChange={set("description")}
          placeholder={PLACEHOLDER[v.kind]}
          maxLength={120}
          error={err.description}
        />
      </div>

      {showNote ? (
        <Field label="Note" htmlFor="note" error={err.note}>
          <textarea
            id="note"
            name="note"
            rows={3}
            maxLength={500}
            value={v.note}
            onChange={(e) => set("note")(e.target.value)}
            className={`${inputClasses} py-3`}
          />
        </Field>
      ) : (
        <button
          type="button"
          onClick={() => setShowNote(true)}
          className="-ml-1 self-start rounded-full px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
        >
          + Add a note
        </button>
      )}

      {state.error && <Notice tone="error">{state.error}</Notice>}
      {err.kind && <Notice tone="error">{err.kind}</Notice>}
      <SubmitButton pending="Saving…">
        {submitLabel ??
          (v.kind === "expense"
            ? v.debtId
              ? "Record payment"
              : "Add expense"
            : v.kind === "income"
              ? "Add income"
              : "Save transfer")}
      </SubmitButton>
    </form>
  );
}
