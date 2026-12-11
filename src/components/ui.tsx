// Piezas base del sistema de diseño. Todas usan los tokens de globals.css, así el modo oscuro
// y cualquier ajuste de marca se hacen en un solo lugar.

import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "gem hover:brightness-110 active:brightness-95",
  secondary: "pane text-ink hover:brightness-110",
  ghost: "text-ink-2 hover:bg-surface-2 active:bg-surface-2",
  danger: "pane [--tint:var(--expense)]! text-expense hover:brightness-110",
};

/** Clases de un botón: píldora, altura cómoda para el pulgar (≥ 44 px). */
export function buttonClasses(variant: Variant = "primary", full = false) {
  return [
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5",
    "text-[15px] font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60",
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
  tint,
}: {
  children: ReactNode;
  className?: string;
  /** Color (token) que tiñe el cristal, p. ej. "var(--series-in)". */
  tint?: string;
}) {
  return (
    <div
      className={`glass rounded-card p-5 ${className}`}
      style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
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
  "min-h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-base text-ink placeholder:text-muted transition focus:border-accent focus:bg-surface focus:outline-none aria-[invalid=true]:border-expense";

/** Logo: monograma en el color de marca + nombre (que vive en lib/brand.ts). */
export function Logo({ withName = true }: { withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden
        className="gem grid size-9 place-items-center rounded-xl text-base font-bold"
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
    <div className="glass-empty flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-8 text-center">
      <span className="pane grid size-12 place-items-center rounded-2xl text-accent">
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

/** Título de pantalla: enlace "atrás" opcional, título, subtítulo y una acción a la derecha. */
export function PageHeader({
  title,
  subtitle,
  back,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {back && (
        <Link
          href={back.href}
          className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-full px-2 text-sm font-medium text-ink-2 hover:bg-surface-2"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="size-4"
          >
            <path d="m14.5 6-6 6 6 6" />
          </svg>
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="text-ink-2">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

/** Encabezado de una tarjeta: título y, a la derecha, un enlace ("See all"). */
export function CardTitle({
  children,
  href,
  linkLabel = "See all",
  hint,
}: {
  children: ReactNode;
  href?: string;
  linkLabel?: string;
  hint?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-semibold">{children}</h2>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="-mt-1 -mr-2 inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium text-accent hover:bg-accent-soft"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export type Tone = "accent" | "income" | "expense" | "warning" | "muted";

const BAR_TONE: Record<Tone, string> = {
  accent: "bg-accent",
  income: "bg-income",
  expense: "bg-expense",
  warning: "bg-warning",
  muted: "bg-muted",
};

/** Barra de progreso (presupuestos, metas, deudas). El valor también va en texto al lado. */
export function ProgressBar({
  ratio,
  tone = "accent",
  label,
  size = "md",
}: {
  ratio: number;
  tone?: Tone;
  label: string;
  size?: "sm" | "md";
}) {
  const width = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(ratio, 9.99) * 100)}
      className={`tube w-full overflow-hidden rounded-full ${size === "sm" ? "h-1.5" : "h-2.5"}`}
    >
      <div
        className={`tube-fill h-full rounded-full transition-[width] duration-500 ${BAR_TONE[tone]}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

/** Pastilla corta de estado ("Over", "Paused", "Due today"). Siempre con texto, nunca solo color. */
export function Badge({
  tone = "muted",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  const styles: Record<Tone, string> = {
    accent: "bg-accent-soft text-accent",
    income: "bg-income-soft text-income",
    expense: "bg-expense-soft text-expense",
    warning: "bg-warning-soft text-warning",
    muted: "bg-surface-2 text-ink-2",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

/** Un indicador: etiqueta, cifra y una línea de contexto (cambio vs. período anterior…). */
export function Stat({
  label,
  value,
  hint,
  tone,
  info,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "income" | "expense";
  /** Explicación del término (un InfoTip). */
  info?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="flex items-center gap-1.5 text-sm font-medium text-ink-2">
        {tone && (
          <span
            aria-hidden
            className={`size-2 rounded-full ${tone === "income" ? "bg-income" : "bg-expense"}`}
          />
        )}
        {label}
        {info}
      </p>
      <p className="figures truncate text-xl font-semibold tracking-tight sm:text-2xl">
        {value}
      </p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Ícono redondeado de una fila (emoji de la categoría o un ícono). */
export function RowIcon({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  const styles: Record<Tone, string> = {
    accent: "bg-accent-soft text-accent",
    income: "bg-income-soft text-income",
    expense: "bg-expense-soft text-expense",
    warning: "bg-warning-soft text-warning",
    muted: "pane text-accent",
  };
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-items-center rounded-xl text-lg ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

/** Sección plegable: lo secundario (editar, archivados) a un toque, sin estorbar. */
export function Disclosure({
  summary,
  children,
  open = false,
}: {
  summary: ReactNode;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details open={open} className="group glass rounded-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-semibold [&::-webkit-details-marker]:hidden">
        {summary}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          aria-hidden
          className="size-5 text-muted transition group-open:rotate-180"
        >
          <path d="m6 9.5 6 6 6-6" />
        </svg>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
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
