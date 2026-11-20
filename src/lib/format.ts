// Cómo se MUESTRAN los datos. Funciones puras, para servidor y navegador.
// Las fechas se formatean en UTC a propósito: "2026-11-19" es un día de calendario, no un
// instante; formatearlo en la zona del navegador podría mostrar el 18.

import { addMonths, daysBetween } from "@/domain/dates";
import { Decimal, formatMoney } from "@/domain/money";
import type { Period } from "@/domain/period";
import type {
  DebtType,
  Frequency,
  IsoDate,
  Month,
  TransactionKind,
} from "@/domain/types";

/** "1234.5" (como viaja en los DTO) → "$1,234.50" en la moneda del usuario. */
export function money(value: string, currency: string): string {
  return formatMoney(new Decimal(value), currency);
}

/** Con signo según el tipo: +$1,200.00 (ingreso), −$45.00 (gasto), $300.00 (transferencia). */
export function signedMoney(
  value: string,
  currency: string,
  kind: TransactionKind,
): string {
  const text = money(value, currency);
  if (kind === "income") return `+${text}`;
  if (kind === "expense") return `−${text}`;
  return text;
}

/** Para ejes de gráficos: $1.2K, $15K, $1.5M. */
export function compactMoney(value: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Solo el símbolo: "USD" → "$", "EUR" → "€". */
export function currencySymbol(currency: string): string {
  const part = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? currency;
}

/** 0.423 → "42%". */
export function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

/** Cambio entre períodos: 0.12 → "+12%", −0.08 → "−8%". */
export function changeLabel(ratio: number): string {
  const n = Math.round(ratio * 100);
  return n > 0 ? `+${n}%` : n < 0 ? `−${Math.abs(n)}%` : "0%";
}

/** Saludo según la hora local: "Good morning, Alex". Sin hora: "Hi, Alex". */
export function greeting(name: string | null, hour?: number): string {
  const part =
    hour === undefined
      ? "Hi"
      : hour < 5
        ? "Up late"
        : hour < 12
          ? "Good morning"
          : hour < 18
            ? "Good afternoon"
            : "Good evening";
  if (part === "Hi") return name ? `Hi, ${name}` : "Hi there";
  return name ? `${part}, ${name}` : part;
}

// ── Fechas ──────────────────────────────────────────────────────────────────

const utc = (date: IsoDate) => new Date(`${date}T00:00:00Z`);
const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });

/** "Nov 19" (o "Nov 19, 2025" si es de otro año que `reference`). */
export function shortDate(date: IsoDate, reference?: IsoDate): string {
  const sameYear = !reference || reference.slice(0, 4) === date.slice(0, 4);
  return fmt({
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(utc(date));
}

/** "Wednesday, November 19" — encabezados de día en el historial. */
export function dayHeading(date: IsoDate, today: IsoDate): string {
  const diff = daysBetween(date, today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return fmt({
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  }).format(utc(date));
}

/** "November 19, 2026" */
export function longDate(date: IsoDate): string {
  return fmt({ month: "long", day: "numeric", year: "numeric" }).format(
    utc(date),
  );
}

/** "2026-11" → "November 2026" */
export function monthLabel(month: Month): string {
  return fmt({ month: "long", year: "numeric" }).format(utc(`${month}-01`));
}

/** "2026-11" → "Nov" */
export function monthShort(month: Month): string {
  return fmt({ month: "short" }).format(utc(`${month}-01`));
}

/** El período como título: "November 2026", "2026", "Nov 1 – Nov 15, 2026". */
export function periodLabel(period: Period): string {
  switch (period.kind) {
    case "month":
      return monthLabel(period.month);
    case "year":
      return String(period.year);
    case "range": {
      const withYear = fmt({ month: "short", day: "numeric", year: "numeric" });
      const sameYear = period.from.slice(0, 4) === period.to.slice(0, 4);
      const from = sameYear
        ? fmt({ month: "short", day: "numeric" }).format(utc(period.from))
        : withYear.format(utc(period.from));
      return `${from} – ${withYear.format(utc(period.to))}`;
    }
  }
}

/** "vs October", "vs 2025", "vs previous 15 days" */
export function previousLabel(period: Period): string {
  switch (period.kind) {
    case "month":
      return `vs ${fmt({ month: "long" }).format(utc(`${addMonths(period.month, -1)}-01`))}`;
    case "year":
      return `vs ${period.year - 1}`;
    case "range":
      return `vs previous ${daysBetween(period.from, period.to) + 1} days`;
  }
}

/** Qué tan cerca está una fecha: "Today", "Tomorrow", "In 3 days", "2 days late". */
export function relativeDue(date: IsoDate, today: IsoDate): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "1 day late";
  if (diff < 0) return `${-diff} days late`;
  if (diff <= 14) return `In ${diff} days`;
  return shortDate(date, today);
}

// ── Etiquetas ───────────────────────────────────────────────────────────────

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  weekly: "Every week",
  biweekly: "Every 2 weeks",
  monthly: "Every month",
  yearly: "Every year",
};

export const DEBT_TYPE_LABEL: Record<DebtType, string> = {
  credit_card: "Credit card",
  personal_loan: "Personal loan",
  bank_loan: "Bank loan",
  borrowed: "Borrowed from someone",
  installments: "Installments",
  other: "Other",
};

export const KIND_LABEL: Record<TransactionKind, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
};
