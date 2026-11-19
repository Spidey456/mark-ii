"use client";
// Botón de envío que se desactiva mientras el formulario trabaja (evita el doble toque y
// muestra que algo pasa).

import { useFormStatus } from "react-dom";
import type { ComponentProps, ReactNode } from "react";
import { buttonClasses } from "./ui";

export function SubmitButton({
  children,
  pending: pendingLabel = "Working…",
  variant = "primary",
  full = true,
  className = "",
  ...props
}: ComponentProps<"button"> & {
  pending?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  full?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || props.disabled}
      aria-disabled={pending}
      className={`${buttonClasses(variant, full)} ${className}`}
      {...props}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
