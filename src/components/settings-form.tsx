"use client";
// Formulario de perfil en Ajustes. Campos controlados (ver auth-forms.tsx).

import { useActionState, useState } from "react";
import type { CurrencyOption } from "@/lib/suggestions";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

interface State {
  error: string | null;
  fields: Record<string, string>;
  saved?: boolean;
}

export function ProfileSettingsForm({
  action,
  initial,
  currencies,
  timeZones,
  currencyLocked,
}: {
  action: (prev: State, form: FormData) => Promise<State>;
  initial: { displayName: string; currency: string; timezone: string };
  currencies: { popular: CurrencyOption[]; others: CurrencyOption[] };
  timeZones: string[];
  currencyLocked: boolean;
}) {
  const [state, submit] = useActionState(action, { error: null, fields: {} });
  const [values, setValues] = useState(initial);
  const bind = (name: keyof typeof values) => ({
    name,
    id: name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  return (
    <form action={submit} className="flex flex-col gap-5">
      <Field
        label="Name"
        htmlFor="displayName"
        error={state.fields.displayName}
      >
        <input
          {...bind("displayName")}
          maxLength={60}
          className={inputClasses}
        />
      </Field>
      <Field
        label="Currency"
        htmlFor="currency"
        error={state.fields.currency}
        hint={
          currencyLocked
            ? "Locked because your accounts already use it. Multi-currency support is planned."
            : undefined
        }
      >
        {/* Un select deshabilitado no se envía: se manda el valor en un campo oculto. */}
        {currencyLocked && (
          <input type="hidden" name="currency" value={values.currency} />
        )}
        <select
          {...bind("currency")}
          name={currencyLocked ? undefined : "currency"}
          disabled={currencyLocked}
          className={`${inputClasses} disabled:opacity-60`}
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
      <Field
        label="Time zone"
        htmlFor="timezone"
        hint="Decides what “today” means for your records."
        error={state.fields.timezone}
      >
        <select {...bind("timezone")} className={inputClasses}>
          {timeZones.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </Field>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="success">Saved.</Notice>}
      <SubmitButton pending="Saving…" full={false} className="self-start">
        Save changes
      </SubmitButton>
    </form>
  );
}
