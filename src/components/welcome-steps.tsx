"use client";
// Los tres pasos de la bienvenida. Ligeros: un paso por pantalla, lo esencial primero, y los
// pasos opcionales se pueden saltar. Campos controlados (ver auth-forms.tsx).

import { useActionState, useEffect, useState } from "react";
import type { CategorySuggestion, CurrencyOption } from "@/lib/suggestions";
import { currencyForLocale } from "@/lib/suggestions";
import { CategoryIcon } from "./category-icon";
import {
  IconBank,
  IconCash,
  IconCheck,
  IconDots,
  IconPiggy,
  IconWallet,
} from "./icons";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

export interface FormState {
  error: string | null;
  fields: Record<string, string>;
}
type Action = (prev: FormState, form: FormData) => Promise<FormState>;
const EMPTY: FormState = { error: null, fields: {} };

/** Indicador "paso 1 de 3": barras, no números sueltos. */
export function Steps({
  current,
  total = 3,
}: {
  current: number;
  total?: number;
}) {
  return (
    <div
      className="flex gap-1.5"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-label={`Step ${current} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < current ? "bg-accent" : "bg-surface-2"}`}
        />
      ))}
    </div>
  );
}

// ── Paso 1: nombre y moneda ─────────────────────────────────────────────────

export function ProfileStep({
  action,
  currencies,
  initial,
}: {
  action: Action;
  currencies: { popular: CurrencyOption[]; others: CurrencyOption[] };
  initial: { displayName: string; currency: string | null; timezone: string };
}) {
  const [state, submit] = useActionState(action, EMPTY);
  const [name, setName] = useState(initial.displayName);
  const [currency, setCurrency] = useState(initial.currency ?? "USD");
  const [timezone, setTimezone] = useState(initial.timezone);

  // Solo en el navegador: detectar zona horaria y sugerir moneda (si no había una guardada).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dato que solo el navegador conoce
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    if (!initial.currency) {
      const guess = currencyForLocale(navigator.language);
      if (guess) setCurrency(guess);
    }
  }, [initial.currency]);

  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="timezone" value={timezone} />
      <Field
        label="What should we call you?"
        htmlFor="displayName"
        hint="Optional — just for a friendlier hello."
        error={state.fields.displayName}
      >
        <input
          id="displayName"
          name="displayName"
          autoComplete="given-name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClasses}
        />
      </Field>
      <Field
        label="Your currency"
        htmlFor="currency"
        hint="Everything you track will use it. You can't mix currencies yet."
        error={state.fields.currency}
      >
        <select
          id="currency"
          name="currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className={inputClasses}
        >
          <optgroup label="Popular">
            {currencies.popular.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="All currencies">
            {currencies.others.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>
      <p className="text-sm text-muted">
        Time zone:{" "}
        <span className="text-ink-2">{timezone.replace(/_/g, " ")}</span>
      </p>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">Continue</SubmitButton>
    </form>
  );
}

// ── Paso 2: primera cuenta (opcional) ───────────────────────────────────────

const ACCOUNT_TYPES = [
  { value: "cash", label: "Cash", Icon: IconCash, placeholder: "Wallet cash" },
  {
    value: "bank",
    label: "Bank",
    Icon: IconBank,
    placeholder: "Main bank account",
  },
  {
    value: "savings",
    label: "Savings",
    Icon: IconPiggy,
    placeholder: "Savings account",
  },
  {
    value: "wallet",
    label: "Digital wallet",
    Icon: IconWallet,
    placeholder: "PayPal, Apple Pay…",
  },
  {
    value: "other",
    label: "Other",
    Icon: IconDots,
    placeholder: "Account name",
  },
] as const;

export function AccountForm({
  action,
  currencySymbol,
  submitLabel = "Add account",
}: {
  action: Action;
  currencySymbol: string;
  submitLabel?: string;
}) {
  const [state, submit] = useActionState(action, EMPTY);
  const [type, setType] =
    useState<(typeof ACCOUNT_TYPES)[number]["value"]>("bank");
  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const current = ACCOUNT_TYPES.find((t) => t.value === type)!;

  return (
    <form action={submit} className="flex flex-col gap-5">
      <input type="hidden" name="type" value={type} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-ink-2">Type</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {ACCOUNT_TYPES.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border text-xs font-medium transition ${
                type === value
                  ? "pane border-transparent text-ink [--rim-lo:var(--accent)]!"
                  : "border-line bg-surface-2 text-ink-2 hover:border-accent hover:text-ink"
              }`}
            >
              <Icon className="size-6" />
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Name" htmlFor="name" error={state.fields.name}>
        <input
          id="name"
          name="name"
          required
          maxLength={60}
          placeholder={current.placeholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(state.fields.name)}
          className={inputClasses}
        />
      </Field>
      <Field
        label="How much is in it right now?"
        htmlFor="initialBalance"
        hint="Leave it empty for zero. Negative is fine for overdrafts."
        error={state.fields.initialBalance}
      >
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-muted">
            {currencySymbol}
          </span>
          <input
            id="initialBalance"
            name="initialBalance"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            aria-invalid={Boolean(state.fields.initialBalance)}
            className={`${inputClasses} figures pl-12`}
          />
        </div>
      </Field>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Adding…">{submitLabel}</SubmitButton>
    </form>
  );
}

// ── Paso 3: categorías (opcional) ───────────────────────────────────────────

export function CategoriesStep({
  action,
  suggestions,
}: {
  action: Action;
  suggestions: CategorySuggestion[];
}) {
  const [state, submit] = useActionState(action, EMPTY);
  // Nada preseleccionado: no asumimos cómo gana o gasta nadie.
  const [picked, setPicked] = useState<CategorySuggestion[]>([]);
  const [custom, setCustom] = useState("");
  const [customKind, setCustomKind] = useState<"income" | "expense">("expense");
  const [extra, setExtra] = useState<CategorySuggestion[]>([]);

  const all = [...suggestions, ...extra];
  const isPicked = (c: CategorySuggestion) =>
    picked.some((p) => p.kind === c.kind && p.name === c.name);
  const toggle = (c: CategorySuggestion) =>
    setPicked((list) =>
      isPicked(c)
        ? list.filter((p) => !(p.kind === c.kind && p.name === c.name))
        : [...list, c],
    );
  const addCustom = () => {
    const name = custom.trim();
    if (!name) return;
    const c: CategorySuggestion = { kind: customKind, name, icon: "✨" };
    if (
      !all.some(
        (x) => x.kind === c.kind && x.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setExtra((e) => [...e, c]);
    }
    setPicked((p) => (isPicked(c) ? p : [...p, c]));
    setCustom("");
  };

  const group = (kind: "income" | "expense", title: string) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium text-ink-2">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {all
          .filter((c) => c.kind === kind)
          .map((c) => (
            <button
              key={`${c.kind}-${c.name}`}
              type="button"
              aria-pressed={isPicked(c)}
              onClick={() => toggle(c)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition ${
                isPicked(c)
                  ? "gem border-transparent"
                  : "border-line bg-surface-2 text-ink-2 hover:border-accent hover:text-ink"
              }`}
            >
              <CategoryIcon icon={c.icon} className="size-4" />
              {c.name}
              {isPicked(c) && <IconCheck className="size-4" />}
            </button>
          ))}
      </div>
    </fieldset>
  );

  return (
    <form action={submit} className="flex flex-col gap-6">
      <input type="hidden" name="categories" value={JSON.stringify(picked)} />
      {group("income", "Money in")}
      {group("expense", "Money out")}

      <div className="flex flex-col gap-2">
        <label htmlFor="custom" className="text-sm font-medium text-ink-2">
          Something missing? Add your own
        </label>
        <div className="flex gap-2">
          {/* Interruptor de dos opciones: más claro que un menú para algo binario. */}
          <div
            role="group"
            aria-label="Money in or out"
            className="flex shrink-0 rounded-2xl bg-surface-2 p-1"
          >
            {(
              [
                ["expense", "Out"],
                ["income", "In"],
              ] as const
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                aria-pressed={customKind === kind}
                onClick={() => setCustomKind(kind)}
                className={`min-h-10 rounded-xl px-3 text-sm font-semibold ${
                  customKind === kind ? "pane text-ink" : "text-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            id="custom"
            maxLength={40}
            placeholder="e.g. Gym, Pets"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            className={`${inputClasses} min-w-0`}
          />
          <button
            type="button"
            onClick={addCustom}
            className="min-h-12 shrink-0 rounded-2xl bg-surface-2 px-4 text-sm font-semibold"
          >
            Add
          </button>
        </div>
      </div>

      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…" disabled={picked.length === 0}>
        {picked.length === 0
          ? "Pick a few to continue"
          : `Save ${picked.length} ${picked.length === 1 ? "category" : "categories"}`}
      </SubmitButton>
    </form>
  );
}
