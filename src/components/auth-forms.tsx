"use client";
// Formularios de acceso. Campos CONTROLADOS (su valor vive en useState): React 19 vacía los
// no controlados al terminar una acción y, si hubo un error, perderías lo escrito.
// Las acciones llegan por props: este archivo no sabe nada del servidor.

import Link from "next/link";
import { useActionState, useState } from "react";
import { GoogleLogo, IconEye, IconEyeOff, IconMail } from "./icons";
import { SubmitButton } from "./submit-button";
import { Field, inputClasses, Notice } from "./ui";

export interface AuthFormState {
  error: string | null;
  fields: Record<string, string>;
  sentTo?: string;
  needsConfirmation?: boolean;
}
type Action = (prev: AuthFormState, form: FormData) => Promise<AuthFormState>;

const EMPTY: AuthFormState = { error: null, fields: {} };

function EmailInput({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <Field label="Email" htmlFor="email" error={error}>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClasses}
      />
    </Field>
  );
}

function PasswordInput({
  value,
  onChange,
  error,
  hint,
  isNew = false,
  label = "Password",
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
  isNew?: boolean;
  label?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} htmlFor="password" error={error} hint={hint}>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          required
          minLength={isNew ? 8 : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`${inputClasses} pr-12`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-full text-muted hover:text-ink"
        >
          {visible ? <IconEyeOff /> : <IconEye />}
        </button>
      </div>
    </Field>
  );
}

export function GoogleButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <SubmitButton variant="secondary" pending="Opening Google…">
        <GoogleLogo /> Continue with Google
      </SubmitButton>
    </form>
  );
}

/** Pantalla "revisa tu correo", compartida por registro y recuperación. */
function CheckYourEmail({
  email,
  title,
  children,
}: {
  email: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <IconMail className="size-7" />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-ink-2">
          We sent a link to{" "}
          <span className="font-medium text-ink">{email}</span>.
        </p>
      </div>
      <p className="text-sm text-muted">{children}</p>
    </div>
  );
}

export function SignInForm({
  action,
  resendAction,
}: {
  action: Action;
  resendAction: Action;
}) {
  const [state, submit] = useActionState(action, EMPTY);
  const [resent, resend] = useActionState(resendAction, EMPTY);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <form action={submit} className="flex flex-col gap-4">
        <EmailInput
          value={email}
          onChange={setEmail}
          error={state.fields.email}
        />
        <PasswordInput
          value={password}
          onChange={setPassword}
          error={state.fields.password}
        />
        <div className="-mt-1 text-right">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-accent hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        <SubmitButton pending="Signing in…">Sign in</SubmitButton>
      </form>

      {state.needsConfirmation && (
        <form action={resend}>
          <input type="hidden" name="email" value={email} />
          {resent.sentTo ? (
            <Notice tone="success">New link sent to {resent.sentTo}.</Notice>
          ) : (
            <SubmitButton variant="ghost" pending="Sending…">
              Resend confirmation link
            </SubmitButton>
          )}
        </form>
      )}
    </div>
  );
}

export function SignUpForm({ action }: { action: Action }) {
  const [state, submit] = useActionState(action, EMPTY);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (state.sentTo) {
    return (
      <CheckYourEmail email={state.sentTo} title="Check your inbox">
        Open the link to confirm your email and set up your space. It may take a
        minute — peek at your spam folder too.
      </CheckYourEmail>
    );
  }

  return (
    <form action={submit} className="flex flex-col gap-4">
      <EmailInput
        value={email}
        onChange={setEmail}
        error={state.fields.email}
      />
      <PasswordInput
        value={password}
        onChange={setPassword}
        error={state.fields.password}
        hint="At least 8 characters."
        isNew
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm({ action }: { action: Action }) {
  const [state, submit] = useActionState(action, EMPTY);
  const [email, setEmail] = useState("");

  if (state.sentTo) {
    return (
      <CheckYourEmail email={state.sentTo} title="Check your inbox">
        If there&apos;s an account with that email, the link will let you choose
        a new password.
      </CheckYourEmail>
    );
  }
  return (
    <form action={submit} className="flex flex-col gap-4">
      <EmailInput
        value={email}
        onChange={setEmail}
        error={state.fields.email}
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Sending…">Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: Action }) {
  const [state, submit] = useActionState(action, EMPTY);
  const [password, setPassword] = useState("");
  return (
    <form action={submit} className="flex flex-col gap-4">
      <PasswordInput
        label="New password"
        value={password}
        onChange={setPassword}
        error={state.fields.password}
        hint="At least 8 characters."
        isNew
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending="Saving…">Save new password</SubmitButton>
    </form>
  );
}
