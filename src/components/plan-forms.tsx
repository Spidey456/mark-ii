"use client";
// Formularios de planificación: metas, aportes, deudas, pagos, cargos y presupuestos.
// Cortos por diseño: lo esencial visible y lo opcional plegado ("More details").

import { useActionState, useState } from "react";
import type { DebtType } from "@/domain/types";
import { EMPTY_FORM, type FormAction } from "@/lib/forms";
import { DEBT_TYPE_LABEL, FREQUENCY_LABEL, money } from "@/lib/format";
import { MoneyInput, Segmented, SelectField, TextField } from "./fields";
import { IconPlus, IconTrash } from "./icons";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

const GOAL_ICONS = [
  "🎯",
  "🛟",
  "✈️",
  "🎓",
  "💻",
  "🏠",
  "🚗",
  "🎁",
  "💍",
  "🏖️",
  "📱",
  "🐶",
];

// ── Metas ───────────────────────────────────────────────────────────────────

export interface GoalValues {
  name: string;
  icon: string;
  targetAmount: string;
  targetOn: string;
  accountId: string;
  description: string;
}

export function GoalForm({
  action,
  symbol,
  accounts,
  initial,
  submitLabel,
}: {
  action: FormAction;
  symbol: string;
  accounts: { id: string; name: string }[];
  initial: GoalValues;
  submitLabel: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const set = (key: keyof GoalValues) => (value: string) =>
    setV((x) => ({ ...x, [key]: value }));
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="icon" value={v.icon} />
      <Field label="Icon">
        <div className="flex flex-wrap gap-2">
          {GOAL_ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-pressed={v.icon === icon}
              aria-label={`Icon ${icon}`}
              onClick={() => set("icon")(v.icon === icon ? "" : icon)}
              className={`grid size-11 place-items-center rounded-2xl border text-xl transition ${
                v.icon === icon
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-surface hover:bg-surface-2"
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </Field>
      <TextField
        label="What are you saving for?"
        name="name"
        value={v.name}
        onChange={set("name")}
        placeholder="Emergency fund, Trip to Japan…"
        maxLength={60}
        error={err.name}
        required
      />
      <Field
        label="Target amount"
        htmlFor="targetAmount"
        error={err.targetAmount}
      >
        <MoneyInput
          id="targetAmount"
          name="targetAmount"
          symbol={symbol}
          value={v.targetAmount}
          onChange={set("targetAmount")}
          error={err.targetAmount}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Target date (optional)"
          name="targetOn"
          type="date"
          value={v.targetOn}
          onChange={set("targetOn")}
          error={err.targetOn}
          hint="We'll tell you how much to set aside each month."
        />
        <SelectField
          label="Where you keep it (optional)"
          name="accountId"
          value={v.accountId}
          onChange={set("accountId")}
          placeholder="Not linked"
          options={accounts.map((a) => ({ value: a.id, label: a.name }))}
          error={err.accountId}
        />
      </div>
      <TextField
        label="Description (optional)"
        name="description"
        value={v.description}
        onChange={set("description")}
        maxLength={200}
        error={err.description}
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}

/** Aportar o retirar de una meta. */
export function ContributionForm({
  action,
  symbol,
  today,
  clientRef,
  canWithdraw,
}: {
  action: FormAction;
  symbol: string;
  today: string;
  clientRef: string;
  canWithdraw: boolean;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [direction, setDirection] = useState<"add" | "withdraw">("add");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-4">
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="clientRef" value={clientRef} />
      {canWithdraw && (
        <Segmented
          label="Add or withdraw"
          value={direction}
          onChange={setDirection}
          size="sm"
          options={[
            { value: "add", label: "Add money" },
            { value: "withdraw", label: "Withdraw" },
          ]}
        />
      )}
      <Field label="Amount" htmlFor="c-amount" error={err.amount}>
        <MoneyInput
          id="c-amount"
          name="amount"
          symbol={symbol}
          value={amount}
          onChange={setAmount}
          error={err.amount}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Date"
          name="occurredOn"
          type="date"
          value={date}
          onChange={setDate}
          error={err.occurredOn}
          required
        />
        <TextField
          label="Note (optional)"
          name="note"
          value={note}
          onChange={setNote}
          maxLength={120}
          error={err.note}
        />
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">
        {direction === "add" ? "Add to goal" : "Withdraw from goal"}
      </SubmitButton>
    </form>
  );
}

// ── Deudas ──────────────────────────────────────────────────────────────────

export interface DebtValues {
  name: string;
  type: DebtType;
  originalAmount: string;
  openingBalance: string;
  openedOn: string;
  interestRate: string;
  paymentFrequency: string;
  dueOn: string;
  minimumPayment: string;
  notes: string;
}

const DEBT_TYPES = Object.entries(DEBT_TYPE_LABEL).map(([value, label]) => ({
  value,
  label,
}));
const FREQUENCIES = Object.entries(FREQUENCY_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export function DebtForm({
  action,
  symbol,
  initial,
  submitLabel,
  editing = false,
}: {
  action: FormAction;
  symbol: string;
  initial: DebtValues;
  submitLabel: string;
  editing?: boolean;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const [more, setMore] = useState(
    Boolean(
      initial.interestRate ||
      initial.paymentFrequency ||
      initial.dueOn ||
      initial.minimumPayment ||
      initial.notes,
    ),
  );
  const set = (key: keyof DebtValues) => (value: string) =>
    setV((x) => ({ ...x, [key]: value }));
  const err = state.fields;
  const hiddenDetails = !more && (
    <>
      {(
        [
          "interestRate",
          "paymentFrequency",
          "dueOn",
          "minimumPayment",
          "notes",
        ] as const
      ).map((k) => (
        <input key={k} type="hidden" name={k} value={v[k]} />
      ))}
    </>
  );
  return (
    <form action={submit} className="flex flex-col gap-5">
      <TextField
        label="Who do you owe?"
        name="name"
        value={v.name}
        onChange={set("name")}
        placeholder="Visa card, Loan from Ana…"
        maxLength={60}
        error={err.name}
        required
      />
      <SelectField
        label="Type"
        name="type"
        value={v.type}
        onChange={set("type")}
        options={DEBT_TYPES}
        error={err.type}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Original amount"
          htmlFor="originalAmount"
          error={err.originalAmount}
          hint="What you borrowed or the total to pay."
        >
          <MoneyInput
            id="originalAmount"
            name="originalAmount"
            symbol={symbol}
            value={v.originalAmount}
            onChange={set("originalAmount")}
            error={err.originalAmount}
          />
        </Field>
        <Field
          label={
            editing ? "Balance when you added it" : "How much do you still owe?"
          }
          htmlFor="openingBalance"
          error={err.openingBalance}
          hint={
            editing
              ? "Payments and charges are added on top."
              : "Leave empty if you owe all of it."
          }
        >
          <MoneyInput
            id="openingBalance"
            name="openingBalance"
            symbol={symbol}
            value={v.openingBalance}
            onChange={set("openingBalance")}
            error={err.openingBalance}
            placeholder={v.originalAmount || "0.00"}
          />
        </Field>
      </div>
      <TextField
        label="Since"
        name="openedOn"
        type="date"
        value={v.openedOn}
        onChange={set("openedOn")}
        error={err.openedOn}
        required
      />
      {more ? (
        <div className="flex flex-col gap-4 rounded-2xl bg-surface-2/50 p-4">
          <p className="text-sm text-muted">
            All optional — fill in only what applies.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Interest rate (% per year)"
              name="interestRate"
              value={v.interestRate}
              onChange={set("interestRate")}
              placeholder="e.g. 24"
              error={err.interestRate}
            />
            <Field
              label="Minimum payment"
              htmlFor="minimumPayment"
              error={err.minimumPayment}
            >
              <MoneyInput
                id="minimumPayment"
                name="minimumPayment"
                symbol={symbol}
                value={v.minimumPayment}
                onChange={set("minimumPayment")}
                error={err.minimumPayment}
              />
            </Field>
            <SelectField
              label="Payment frequency"
              name="paymentFrequency"
              value={v.paymentFrequency}
              onChange={set("paymentFrequency")}
              placeholder="Not set"
              options={FREQUENCIES}
              error={err.paymentFrequency}
            />
            <TextField
              label="Next due date"
              name="dueOn"
              type="date"
              value={v.dueOn}
              onChange={set("dueOn")}
              error={err.dueOn}
            />
          </div>
          <Field label="Notes" htmlFor="notes" error={err.notes}>
            <textarea
              id="notes"
              name="notes"
              rows={2}
              maxLength={500}
              value={v.notes}
              onChange={(e) => set("notes")(e.target.value)}
              className={`${inputClasses} py-3`}
            />
          </Field>
        </div>
      ) : (
        <>
          {hiddenDetails}
          <button
            type="button"
            onClick={() => setMore(true)}
            className="-ml-1 self-start rounded-full px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft"
          >
            + Interest, due date, minimum payment…
          </button>
        </>
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}

/** Registrar un pago: es un GASTO enlazado a la deuda (baja la cuenta y la deuda). */
export function PaymentForm({
  action,
  symbol,
  currency,
  debtId,
  accounts,
  today,
  clientRef,
  back,
  suggested,
}: {
  action: FormAction;
  symbol: string;
  currency: string;
  debtId: string;
  accounts: { id: string; name: string; balance: string }[];
  today: string;
  clientRef: string;
  back: string;
  suggested: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [amount, setAmount] = useState(suggested);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [date, setDate] = useState(today);
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-4">
      <input type="hidden" name="kind" value="expense" />
      <input type="hidden" name="debtId" value={debtId} />
      <input type="hidden" name="clientRef" value={clientRef} />
      <input type="hidden" name="back" value={back} />
      <Field label="Amount" htmlFor="p-amount" error={err.amount}>
        <MoneyInput
          id="p-amount"
          name="amount"
          symbol={symbol}
          value={amount}
          onChange={setAmount}
          error={err.amount}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Paid from"
          name="accountId"
          value={accountId}
          onChange={setAccountId}
          placeholder="Choose an account"
          options={accounts.map((a) => ({
            value: a.id,
            label: `${a.name} · ${money(a.balance, currency)}`,
          }))}
          error={err.accountId}
        />
        <TextField
          label="Date"
          name="occurredOn"
          type="date"
          value={date}
          onChange={setDate}
          error={err.occurredOn}
          required
        />
      </div>
      {(state.error || err.debtId) && (
        <Notice tone="error">{state.error ?? err.debtId}</Notice>
      )}
      <SubmitButton pending="Saving…">Record payment</SubmitButton>
    </form>
  );
}

/** Algo que SUBE la deuda: intereses, comisiones, compras nuevas con la tarjeta. */
export function ChargeForm({
  action,
  symbol,
  today,
  clientRef,
}: {
  action: FormAction;
  symbol: string;
  today: string;
  clientRef: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-4">
      <input type="hidden" name="clientRef" value={clientRef} />
      <Field label="Amount" htmlFor="ch-amount" error={err.amount}>
        <MoneyInput
          id="ch-amount"
          name="amount"
          symbol={symbol}
          value={amount}
          onChange={setAmount}
          error={err.amount}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Date"
          name="occurredOn"
          type="date"
          value={date}
          onChange={setDate}
          error={err.occurredOn}
          required
        />
        <TextField
          label="What is it?"
          name="note"
          value={note}
          onChange={setNote}
          placeholder="Interest, late fee, new purchase…"
          maxLength={120}
          error={err.note}
        />
      </div>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton variant="secondary" pending="Saving…">
        Add to balance
      </SubmitButton>
    </form>
  );
}

// ── Presupuestos ────────────────────────────────────────────────────────────

export interface BudgetValues {
  name: string;
  period: "monthly" | "custom";
  startsOn: string;
  endsOn: string;
  totalLimit: string;
  lines: { categoryId: string; amount: string }[];
}

export function BudgetForm({
  action,
  symbol,
  categories,
  initial,
  submitLabel,
  lockPeriod = false,
  versionHint,
}: {
  action: FormAction;
  symbol: string;
  categories: { id: string; name: string; icon: string | null }[];
  initial: BudgetValues;
  submitLabel: string;
  lockPeriod?: boolean;
  versionHint?: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const set =
    <K extends keyof BudgetValues>(key: K) =>
    (value: BudgetValues[K]) =>
      setV((x) => ({ ...x, [key]: value }));
  const used = new Set(v.lines.map((l) => l.categoryId));
  const available = categories.filter((c) => !used.has(c.id));
  const err = state.fields;
  const setLine = (i: number, patch: Partial<BudgetValues["lines"][number]>) =>
    set("lines")(v.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="period" value={v.period} />
      <input
        type="hidden"
        name="lines"
        value={JSON.stringify(v.lines.filter((l) => l.categoryId && l.amount))}
      />
      {!lockPeriod && (
        <Segmented
          label="Budget period"
          value={v.period}
          onChange={(period) =>
            setV((x) => ({
              ...x,
              period,
              name: x.name || (period === "monthly" ? "Monthly budget" : ""),
            }))
          }
          options={[
            { value: "monthly", label: "Every month" },
            { value: "custom", label: "Custom dates" },
          ]}
        />
      )}
      <TextField
        label="Name"
        name="name"
        value={v.name}
        onChange={set("name")}
        placeholder={
          v.period === "monthly" ? "Monthly budget" : "Holidays, Trip…"
        }
        maxLength={60}
        error={err.name}
        required
      />
      {v.period === "custom" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Starts"
            name="startsOn"
            type="date"
            value={v.startsOn}
            onChange={set("startsOn")}
            error={err.startsOn}
            required
          />
          <TextField
            label="Ends"
            name="endsOn"
            type="date"
            value={v.endsOn}
            onChange={set("endsOn")}
            error={err.endsOn}
            required
          />
        </div>
      )}
      <Field
        label="Overall spending limit (optional)"
        htmlFor="totalLimit"
        error={err.totalLimit}
        hint="Counts all your spending in the period."
      >
        <MoneyInput
          id="totalLimit"
          name="totalLimit"
          symbol={symbol}
          value={v.totalLimit}
          onChange={set("totalLimit")}
          error={err.totalLimit}
        />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium text-ink-2">
          Limits by category (optional)
        </legend>
        {v.lines.map((line, i) => (
          <div key={i} className="flex items-center gap-2">
            <select
              aria-label="Category"
              value={line.categoryId}
              onChange={(e) => setLine(i, { categoryId: e.target.value })}
              className={`${inputClasses} min-w-0 flex-1`}
            >
              <option value="">Choose a category</option>
              {categories
                .filter((c) => c.id === line.categoryId || !used.has(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon ? `${c.icon} ` : ""}
                    {c.name}
                  </option>
                ))}
            </select>
            <div className="w-36 shrink-0">
              <MoneyInput
                id={`line-${i}`}
                name={`line-${i}`}
                symbol={symbol}
                value={line.amount}
                onChange={(amount) => setLine(i, { amount })}
              />
            </div>
            <button
              type="button"
              aria-label="Remove limit"
              onClick={() => set("lines")(v.lines.filter((_, j) => j !== i))}
              className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2"
            >
              <IconTrash />
            </button>
          </div>
        ))}
        {err.lines && <p className="text-sm text-expense">{err.lines}</p>}
        {categories.length === 0 ? (
          <p className="text-sm text-muted">
            Add expense categories to set limits for them.
          </p>
        ) : (
          available.length > 0 && (
            <button
              type="button"
              onClick={() =>
                set("lines")([
                  ...v.lines,
                  { categoryId: available[0].id, amount: "" },
                ])
              }
              className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-3 text-sm font-semibold text-accent hover:bg-accent-soft"
            >
              <IconPlus className="size-4" /> Add a category limit
            </button>
          )
        )}
      </fieldset>
      {versionHint && <p className="text-sm text-muted">{versionHint}</p>}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}
