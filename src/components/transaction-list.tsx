// Lista de movimientos agrupada por día. Solo presentación (sirve en servidor y cliente).
// El monto lleva signo Y color: el color nunca es la única pista (+ ingreso, − gasto).

import Link from "next/link";
import type { TransactionKind } from "@/domain/types";
import { dayHeading, KIND_LABEL, signedMoney } from "@/lib/format";
import { href } from "@/lib/view";
import { CategoryIcon } from "./category-icon";
import { IconArrowDown, IconArrowUp, IconRepeat, IconTransfer } from "./icons";
import { RowIcon } from "./ui";

export interface TransactionItem {
  id: string;
  kind: TransactionKind;
  amount: string;
  occurredOn: string;
  account: { name: string };
  toAccount: { name: string } | null;
  category: { name: string; icon: string | null } | null;
  debt: { name: string } | null;
  fromRecurring: boolean;
  description: string | null;
}

const KIND_ICON = {
  income: <IconArrowUp className="size-5" />,
  expense: <IconArrowDown className="size-5" />,
  transfer: <IconTransfer className="size-5" />,
};

function Row({
  t,
  currency,
  back,
}: {
  t: TransactionItem;
  currency: string;
  back: string;
}) {
  const title =
    t.description ?? t.category?.name ?? t.debt?.name ?? KIND_LABEL[t.kind];
  const detail =
    t.kind === "transfer"
      ? `${t.account.name} → ${t.toAccount?.name ?? "?"}`
      : [t.description ? t.category?.name : null, t.account.name]
          .filter(Boolean)
          .join(" · ");
  return (
    <li>
      <Link
        href={href(`/transactions/${t.id}`, { back })}
        className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-surface-2"
      >
        <RowIcon
          tone={
            t.kind === "income"
              ? "income"
              : t.kind === "transfer"
                ? "accent"
                : "muted"
          }
        >
          {t.kind !== "transfer" && t.category?.icon ? (
            <CategoryIcon icon={t.category.icon} />
          ) : (
            KIND_ICON[t.kind]
          )}
        </RowIcon>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{title}</span>
          <span className="flex items-center gap-1.5 truncate text-sm text-muted">
            {t.fromRecurring && (
              <>
                <IconRepeat className="size-3.5 shrink-0" />
                <span className="sr-only">Recurring ·</span>
              </>
            )}
            {t.debt && (
              <span className="shrink-0 text-ink-2">Debt payment ·</span>
            )}
            <span className="truncate">{detail}</span>
          </span>
        </span>
        <span
          className={`figures shrink-0 font-semibold ${
            t.kind === "income"
              ? "text-income"
              : t.kind === "transfer"
                ? "text-ink-2"
                : ""
          }`}
        >
          {signedMoney(t.amount, currency, t.kind)}
        </span>
      </Link>
    </li>
  );
}

export function TransactionList({
  items,
  currency,
  today,
  back,
  grouped = true,
}: {
  items: TransactionItem[];
  currency: string;
  today: string;
  back: string;
  grouped?: boolean;
}) {
  if (!grouped) {
    return (
      <ul className="flex flex-col">
        {items.map((t) => (
          <Row key={t.id} t={t} currency={currency} back={back} />
        ))}
      </ul>
    );
  }
  const days: { date: string; items: TransactionItem[] }[] = [];
  for (const t of items) {
    const last = days[days.length - 1];
    if (last?.date === t.occurredOn) last.items.push(t);
    else days.push({ date: t.occurredOn, items: [t] });
  }
  return (
    <div className="flex flex-col gap-4">
      {days.map((day) => (
        <section key={day.date} aria-label={dayHeading(day.date, today)}>
          <h3 className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">
            {dayHeading(day.date, today)}
          </h3>
          <ul className="flex flex-col">
            {day.items.map((t) => (
              <Row key={t.id} t={t} currency={currency} back={back} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
