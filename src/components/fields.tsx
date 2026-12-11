"use client";
// Campos de formulario reutilizables. Todos CONTROLADOS: React 19 vacía los campos no
// controlados al terminar una acción, y si la acción devolvió un error perderías lo escrito.

import type { ReactNode } from "react";
import { CategoryIcon } from "./category-icon";
import { Field, inputClasses } from "./ui";

/** Interruptor de 2–4 opciones (más rápido que un menú en el celular). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode; activeClassName?: string }[];
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-surface-2 p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 font-semibold transition sm:px-3 [&_svg]:shrink-0 ${
            size === "sm" ? "min-h-9 text-sm" : "min-h-11 text-[15px]"
          } ${
            value === o.value
              ? (o.activeClassName ?? "pane text-ink")
              : "text-muted hover:text-ink-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Monto con el símbolo de la moneda y teclado numérico. `big` = el monto protagonista. */
export function MoneyInput({
  id,
  name,
  value,
  onChange,
  symbol,
  error,
  big = false,
  placeholder = "0.00",
  autoFocus,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  symbol: string;
  error?: string;
  big?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="relative">
      <span
        className={`pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-muted ${big ? "text-2xl" : ""}`}
      >
        {symbol}
      </span>
      <input
        id={id}
        name={name}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={`${inputClasses} figures ${big ? "min-h-16 pl-12 text-3xl font-semibold" : "pl-12"}`}
      />
    </div>
  );
}

export function TextField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  placeholder,
  maxLength,
  required,
  type = "text",
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  type?: "text" | "date";
}) {
  return (
    <Field label={label} htmlFor={name} error={error} hint={hint}>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClasses}
      />
    </Field>
  );
}

export function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  error,
  hint,
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  hint?: string;
  /** Primera opción vacía ("None", "Choose…"). */
  placeholder?: string;
}) {
  return (
    <Field label={label} htmlFor={name} error={error} hint={hint}>
      <select
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClasses}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Pastillas para elegir una categoría (con su ícono). Tocar la elegida la quita. */
export function CategoryChips({
  categories,
  value,
  onChange,
  emptyHint,
}: {
  categories: { id: string; name: string; icon: string | null }[];
  value: string;
  onChange: (value: string) => void;
  emptyHint: ReactNode;
}) {
  if (categories.length === 0) {
    return <p className="text-sm text-muted">{emptyHint}</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(value === c.id ? "" : c.id)}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm transition ${
            value === c.id
              ? "gem border-transparent"
              : "border-line bg-surface-2 text-ink-2 hover:border-accent hover:text-ink"
          }`}
        >
          <CategoryIcon icon={c.icon} className="size-4" />
          {c.name}
        </button>
      ))}
    </div>
  );
}
