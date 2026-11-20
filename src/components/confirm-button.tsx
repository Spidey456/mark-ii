"use client";
// Botón para acciones que no se deshacen (borrar). Sin ventanas emergentes: el primer toque
// pide confirmación en el mismo botón ("Tap again to delete") y el segundo la ejecuta.
// Si no se confirma en unos segundos, vuelve a su estado normal.
//
// Truco: el MISMO botón es type="button" (no envía) y pasa a type="submit" al armarse. Así el
// foco del teclado no se pierde y no hace falta cancelar eventos.

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { EMPTY_FORM, type FormAction } from "@/lib/forms";
import { SubmitButton } from "./submit-button";
import { buttonClasses, Notice } from "./ui";

function ArmedButton({
  armed,
  onArm,
  idle,
  confirm,
  pending,
  variant,
  full,
}: {
  armed: boolean;
  onArm: () => void;
  idle: ReactNode;
  confirm: string;
  pending: string;
  variant: "danger" | "secondary" | "ghost";
  full: boolean;
}) {
  const status = useFormStatus();
  return (
    <button
      type={armed ? "submit" : "button"}
      onClick={armed ? undefined : onArm}
      disabled={status.pending}
      aria-live="polite"
      className={buttonClasses(armed ? "danger" : variant, full)}
    >
      {status.pending ? pending : armed ? confirm : idle}
    </button>
  );
}

export function ConfirmButton({
  action,
  children,
  confirm = "Tap again to confirm",
  pending = "Working…",
  variant = "danger",
  full = false,
}: {
  action: FormAction;
  children: ReactNode;
  confirm?: string;
  pending?: string;
  variant?: "danger" | "secondary" | "ghost";
  full?: boolean;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <form action={submit} className="flex flex-col gap-2">
      <ArmedButton
        armed={armed}
        onArm={() => setArmed(true)}
        idle={children}
        confirm={confirm}
        pending={pending}
        variant={variant}
        full={full}
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
    </form>
  );
}

/** Sin confirmación (archivar, pausar: se deshacen con otro toque). */
export function ActionButton({
  action,
  children,
  pending = "Working…",
  variant = "secondary",
  full = false,
}: {
  action: FormAction;
  children: ReactNode;
  pending?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  full?: boolean;
}) {
  const [state, submit] = useActionState(action, EMPTY_FORM);
  return (
    <form action={submit} className="flex flex-col gap-2">
      <SubmitButton variant={variant} full={full} pending={pending}>
        {children}
      </SubmitButton>
      {state.error && <Notice tone="error">{state.error}</Notice>}
    </form>
  );
}
