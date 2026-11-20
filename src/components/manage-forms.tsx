"use client";
// Administrar: editar una cuenta, las categorías y los recurrentes.

import { useActionState, useState } from "react";
import type { AccountType, CategoryKind, Frequency } from "@/domain/types";
import { EMPTY_FORM, type FormAction } from "@/lib/forms";
import { FREQUENCY_LABEL, money } from "@/lib/format";
import { ActionButton, ConfirmButton } from "./confirm-button";
import {
  CategoryChips,
  MoneyInput,
  Segmented,
  SelectField,
  TextField,
} from "./fields";
import { IconArchive, IconTrash } from "./icons";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

// ── Cuenta ──────────────────────────────────────────────────────────────────

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank" },
  { value: "savings", label: "Savings" },
  { value: "wallet", label: "Digital wallet" },
  { value: "other", label: "Other" },
];

export function AccountEditForm({
  action,
  symbol,
  initial,
}: {
  action: FormAction;
  symbol: string;
  initial: {
    name: string;
    type: AccountType;
    initialBalance: string;
    openedOn: string;
    description: string;
  };
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const set = (key: keyof typeof initial) => (value: string) =>
    setV((x) => ({ ...x, [key]: value }));
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Name"
          name="name"
          value={v.name}
          onChange={set("name")}
          maxLength={60}
          error={err.name}
          required
        />
        <SelectField
          label="Type"
          name="type"
          value={v.type}
          onChange={set("type")}
          options={ACCOUNT_TYPES}
          error={err.type}
        />
        <Field
          label="Starting balance"
          htmlFor="initialBalance"
          error={err.initialBalance}
          hint="What it had when you added it here."
        >
          <MoneyInput
            id="initialBalance"
            name="initialBalance"
            symbol={symbol}
            value={v.initialBalance}
            onChange={set("initialBalance")}
            error={err.initialBalance}
          />
        </Field>
        <TextField
          label="Added on"
          name="openedOn"
          type="date"
          value={v.openedOn}
          onChange={set("openedOn")}
          error={err.openedOn}
          required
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
      <SubmitButton pending="Saving…" full={false}>
        Save changes
      </SubmitButton>
    </form>
  );
}

// ── Categorías ──────────────────────────────────────────────────────────────

const EMOJIS = [
  "🛒",
  "🍔",
  "🏠",
  "🚌",
  "💡",
  "📱",
  "🎬",
  "🩺",
  "📚",
  "🛍️",
  "🔁",
  "💅",
  "🐶",
  "🎁",
  "✈️",
  "💼",
  "💻",
  "📈",
  "🤝",
  "✨",
];

export function NewCategoryForm({ action }: { action: FormAction }) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  return (
    <form action={submit} className="flex flex-col gap-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="icon" value={icon} />
      <Segmented
        label="Money in or out"
        value={kind}
        onChange={setKind}
        size="sm"
        options={[
          { value: "expense", label: "Money out" },
          { value: "income", label: "Money in" },
        ]}
      />
      <TextField
        label="Name"
        name="name"
        value={name}
        onChange={setName}
        placeholder={
          kind === "expense" ? "Gym, Pets, Coffee…" : "Tips, Side gig…"
        }
        maxLength={40}
        error={state.fields.name}
        required
      />
      <Field label="Icon (optional)">
        <div className="flex flex-wrap gap-1.5">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={icon === e}
              aria-label={`Icon ${e}`}
              onClick={() => setIcon(icon === e ? "" : e)}
              className={`grid size-10 place-items-center rounded-xl border text-lg ${icon === e ? "border-accent bg-accent-soft" : "border-border bg-surface hover:bg-surface-2"}`}
            >
              {e}
            </button>
          ))}
        </div>
      </Field>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Adding…" full={false}>
        Add category
      </SubmitButton>
    </form>
  );
}

/** Una fila de categoría con renombrar en el mismo lugar, archivar y borrar. */
export function CategoryRow({
  category,
  update,
  archive,
  remove,
}: {
  category: { name: string; icon: string | null; archived: boolean };
  update: FormAction;
  archive: FormAction;
  remove: FormAction;
}) {
  const [editing, setEditing] = useState(false);
  const [state, submit] = useActionState(update, EMPTY_FORM);
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState(category.icon ?? "");
  if (editing) {
    return (
      <li className="flex flex-col gap-3 py-3">
        <form action={submit} className="flex flex-wrap items-start gap-2">
          <input
            aria-label="Icon"
            name="icon"
            value={icon}
            maxLength={16}
            onChange={(e) => setIcon(e.target.value)}
            className={`${inputClasses} w-16 text-center`}
          />
          <input
            aria-label="Name"
            name="name"
            value={name}
            maxLength={40}
            required
            onChange={(e) => setName(e.target.value)}
            className={`${inputClasses} min-w-0 flex-1`}
            aria-invalid={Boolean(state.fields.name)}
          />
          <SubmitButton full={false} pending="Saving…">
            Save
          </SubmitButton>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-12 rounded-full px-4 text-sm font-medium text-ink-2 hover:bg-surface-2"
          >
            Cancel
          </button>
        </form>
        {(state.fields.name || state.error) && (
          <Notice tone="error">{state.fields.name ?? state.error}</Notice>
        )}
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center gap-2 py-2.5">
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-xl bg-surface-2 text-lg"
      >
        {category.icon || "•"}
      </span>
      <span
        className={`min-w-0 flex-1 truncate font-medium ${category.archived ? "text-muted" : ""}`}
      >
        {category.name}
      </span>
      {!category.archived && (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-10 rounded-full px-3 text-sm font-medium text-accent hover:bg-accent-soft"
        >
          Edit
        </button>
      )}
      <ActionButton action={archive} variant="ghost" pending="…">
        {category.archived ? (
          "Restore"
        ) : (
          <>
            <IconArchive className="size-4" />
            <span className="sr-only">Archive</span>
          </>
        )}
      </ActionButton>
      {category.archived && (
        <ConfirmButton
          action={remove}
          variant="ghost"
          confirm="Delete?"
          pending="…"
        >
          <IconTrash className="size-4" />
          <span className="sr-only">Delete</span>
        </ConfirmButton>
      )}
    </li>
  );
}

// ── Recurrentes ─────────────────────────────────────────────────────────────

export interface RecurringValues {
  kind: CategoryKind;
  description: string;
  amount: string;
  accountId: string;
  categoryId: string;
  frequency: Frequency;
  startOn: string;
}

const FREQUENCIES = Object.entries(FREQUENCY_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export function RecurringForm({
  action,
  symbol,
  currency,
  accounts,
  categories,
  initial,
  submitLabel,
}: {
  action: FormAction;
  symbol: string;
  currency: string;
  accounts: { id: string; name: string; balance: string }[];
  categories: {
    id: string;
    kind: CategoryKind;
    name: string;
    icon: string | null;
  }[];
  initial: RecurringValues;
  submitLabel: string;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [v, setV] = useState(initial);
  const set =
    <K extends keyof RecurringValues>(key: K) =>
    (value: RecurringValues[K]) =>
      setV((x) => ({ ...x, [key]: value }));
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="kind" value={v.kind} />
      <input type="hidden" name="categoryId" value={v.categoryId} />
      <Segmented
        label="Type"
        value={v.kind}
        onChange={(kind) =>
          setV((x) => ({
            ...x,
            kind,
            categoryId: kind === x.kind ? x.categoryId : "",
          }))
        }
        options={[
          { value: "expense", label: "Expense" },
          { value: "income", label: "Income" },
        ]}
      />
      <TextField
        label="Name"
        name="description"
        value={v.description}
        onChange={set("description")}
        placeholder={
          v.kind === "expense" ? "Rent, Netflix, Gym…" : "Salary, Allowance…"
        }
        maxLength={120}
        error={err.description}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Usual amount"
          htmlFor="amount"
          error={err.amount}
          hint="You can change it each time."
        >
          <MoneyInput
            id="amount"
            name="amount"
            symbol={symbol}
            value={v.amount}
            onChange={set("amount")}
            error={err.amount}
          />
        </Field>
        <SelectField
          label={v.kind === "income" ? "Received in" : "Paid from"}
          name="accountId"
          value={v.accountId}
          onChange={set("accountId")}
          placeholder="Choose an account"
          options={accounts.map((a) => ({
            value: a.id,
            label: `${a.name} · ${money(a.balance, currency)}`,
          }))}
          error={err.accountId}
        />
        <SelectField
          label="How often"
          name="frequency"
          value={v.frequency}
          onChange={(f) => set("frequency")(f as Frequency)}
          options={FREQUENCIES}
          error={err.frequency}
        />
        <TextField
          label="Next date"
          name="startOn"
          type="date"
          value={v.startOn}
          onChange={set("startOn")}
          error={err.startOn}
          hint="The first (or next) time it happens."
          required
        />
      </div>
      <Field label="Category (optional)" error={err.categoryId}>
        <CategoryChips
          categories={categories.filter((c) => c.kind === v.kind)}
          value={v.categoryId}
          onChange={set("categoryId")}
          emptyHint={`No ${v.kind} categories yet.`}
        />
      </Field>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}

/** Registrar la ocurrencia pendiente (el monto se puede ajustar: gastos variables). */
export function RecordForm({
  action,
  symbol,
  currency,
  accounts,
  occurrenceOn,
  amount: usual,
  accountId: usualAccount,
  today,
  clientRef,
  back,
  compact = false,
}: {
  action: FormAction;
  symbol: string;
  currency: string;
  accounts: { id: string; name: string; balance: string }[];
  occurrenceOn: string;
  amount: string;
  accountId: string;
  today: string;
  clientRef: string;
  back?: string;
  compact?: boolean;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [amount, setAmount] = useState(usual);
  const [accountId, setAccountId] = useState(usualAccount);
  // Se registra con la fecha prevista si ya pasó o es hoy; si es futura, con la de hoy.
  const [date, setDate] = useState(
    occurrenceOn <= today ? occurrenceOn : today,
  );
  const err = state.fields;
  return (
    <form action={submit} className="flex flex-col gap-3">
      <input type="hidden" name="occurrenceOn" value={occurrenceOn} />
      <input type="hidden" name="clientRef" value={clientRef} />
      {back && <input type="hidden" name="back" value={back} />}
      <div
        className={`grid gap-3 ${compact ? "grid-cols-2" : "sm:grid-cols-3"}`}
      >
        <Field
          label="Amount"
          htmlFor={`r-amount-${occurrenceOn}`}
          error={err.amount}
        >
          <MoneyInput
            id={`r-amount-${occurrenceOn}`}
            name="amount"
            symbol={symbol}
            value={amount}
            onChange={setAmount}
            error={err.amount}
          />
        </Field>
        <TextField
          label="Date"
          name="occurredOn"
          type="date"
          value={date}
          onChange={setDate}
          error={err.occurredOn}
          required
        />
        {!compact && (
          <SelectField
            label="Account"
            name="accountId"
            value={accountId}
            onChange={setAccountId}
            options={accounts.map((a) => ({
              value: a.id,
              label: `${a.name} · ${money(a.balance, currency)}`,
            }))}
            error={err.accountId}
          />
        )}
      </div>
      {compact && <input type="hidden" name="accountId" value={accountId} />}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Recording…" full={!compact}>
        Record
      </SubmitButton>
    </form>
  );
}
