// Piezas base del sistema de diseño. Todas usan los tokens de globals.css, así el modo oscuro
// y cualquier ajuste de marca se hacen en un solo lugar.

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink shadow-sm hover:brightness-105 active:brightness-95",
  secondary:
    "bg-surface text-ink border border-border shadow-sm hover:bg-surface-2 active:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2 active:bg-surface-2",
  danger: "bg-expense-soft text-expense hover:brightness-95",
};

/** Clases de un botón: píldora, altura cómoda para el pulgar (≥ 44 px). */
export function buttonClasses(variant: Variant = "primary", full = false) {
  return [
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5",
    "text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    full ? "w-full" : "",
  ].join(" ");
}

export function Button({
  variant = "primary",
  full = false,
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; full?: boolean }) {
  return (
    <button
      className={`${buttonClasses(variant, full)} ${className}`}
      {...props}
    />
  );
}

export function LinkButton({
  variant = "primary",
  full = false,
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; full?: boolean }) {
  return (
    <Link
      className={`${buttonClasses(variant, full)} ${className}`}
      {...props}
    />
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-card border border-border bg-surface p-5 shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

/** Etiqueta + campo + ayuda o error, siempre con la misma estructura. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-expense" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Estilo compartido de inputs y selects. */
export const inputClasses =
  "min-h-12 w-full rounded-2xl border border-border bg-surface-2/60 px-4 text-base text-ink placeholder:text-muted transition focus:border-accent focus:bg-surface focus:outline-none aria-[invalid=true]:border-expense";

/** Logo: monograma en el color de marca + nombre (que vive en lib/brand.ts). */
export function Logo({ withName = true }: { withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-xl bg-accent text-base font-bold text-accent-ink"
      >
        M
      </span>
      {withName && (
        <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
      )}
    </span>
  );
}

/** Estado vacío: nunca un hueco que parezca roto. Ícono, explicación corta y una acción. */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border px-6 py-8 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-ink-2">{children}</p>
      </div>
      {action}
    </div>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success";
  children: ReactNode;
}) {
  const styles = {
    info: "bg-accent-soft text-ink",
    error: "bg-expense-soft text-expense",
    success: "bg-income-soft text-income",
  }[tone];
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl px-4 py-3 text-sm ${styles}`}
    >
      {children}
    </p>
  );
}
