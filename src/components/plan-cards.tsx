// Piezas de planificación que se repiten en el inicio y en sus pantallas: el progreso de una
// meta, el de una deuda y el uso de un presupuesto. Solo presentación.

import Link from "next/link";
import type { UsageStatus } from "@/domain/budgets";
import { money, percent, relativeDue, shortDate } from "@/lib/format";
import { CategoryIcon } from "./category-icon";
import { IconCheck } from "./icons";
import { Badge, ProgressBar, type Tone } from "./ui";

export interface GoalSummary {
  id: string;
  name: string;
  icon: string | null;
  saved: string;
  targetAmount: string;
  ratio: number;
  reached: boolean;
  targetOn: string | null;
  monthlyNeeded: string | null;
}

export function GoalRow({
  goal,
  currency,
  today,
}: {
  goal: GoalSummary;
  currency: string;
  today: string;
}) {
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="-mx-2 flex flex-col gap-2 rounded-2xl px-2 py-2.5 transition hover:bg-surface-2"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 font-medium">
          <CategoryIcon
            icon={goal.icon ?? "🎯"}
            className="size-5 text-accent"
          />
          <span className="truncate">{goal.name}</span>
        </span>
        {goal.reached ? (
          <Badge tone="income">
            <IconCheck className="size-3.5" /> Reached
          </Badge>
        ) : (
          <span className="figures shrink-0 text-sm text-ink-2">
            {percent(goal.ratio)}
          </span>
        )}
      </div>
      <ProgressBar
        ratio={goal.ratio}
        tone={goal.reached ? "income" : "accent"}
        label={`${goal.name}: ${percent(goal.ratio)} saved`}
      />
      <p className="figures flex flex-wrap justify-between gap-x-3 text-sm text-muted">
        <span>
          <span className="font-medium text-ink">
            {money(goal.saved, currency)}
          </span>{" "}
          of {money(goal.targetAmount, currency)}
        </span>
        {goal.monthlyNeeded && goal.targetOn && (
          <span>
            {money(goal.monthlyNeeded, currency)}/mo · by{" "}
            {shortDate(goal.targetOn, today)}
          </span>
        )}
      </p>
    </Link>
  );
}

export interface DebtSummary {
  id: string;
  name: string;
  balance: string;
  originalAmount: string;
  paidRatio: number;
  nextDueOn: string | null;
  minimumPayment: string | null;
  closed: boolean;
}

export function DebtRow({
  debt,
  currency,
  today,
}: {
  debt: DebtSummary;
  currency: string;
  today: string;
}) {
  const late = debt.nextDueOn !== null && debt.nextDueOn < today;
  return (
    <Link
      href={`/debts/${debt.id}`}
      className="-mx-2 flex flex-col gap-2 rounded-2xl px-2 py-2.5 transition hover:bg-surface-2"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate font-medium">{debt.name}</span>
        <span className="figures shrink-0 font-semibold">
          {money(debt.balance, currency)}
        </span>
      </div>
      <ProgressBar
        ratio={debt.paidRatio}
        tone="income"
        size="sm"
        label={`${debt.name}: ${percent(debt.paidRatio)} paid`}
      />
      <p className="flex flex-wrap justify-between gap-x-3 text-sm text-muted">
        <span>
          {debt.closed
            ? "Paid off"
            : `${percent(debt.paidRatio)} paid of ${money(debt.originalAmount, currency)}`}
        </span>
        {debt.nextDueOn && (
          <span className={late ? "font-medium text-expense" : ""}>
            {late ? "Overdue" : "Due"}{" "}
            {relativeDue(debt.nextDueOn, today).toLowerCase()}
            {debt.minimumPayment
              ? ` · min ${money(debt.minimumPayment, currency)}`
              : ""}
          </span>
        )}
      </p>
    </Link>
  );
}

const STATUS_TONE: Record<UsageStatus, Tone> = {
  ok: "accent",
  warning: "warning",
  over: "expense",
};
const STATUS_LABEL: Record<UsageStatus, string> = {
  ok: "On track",
  warning: "Almost there",
  over: "Over",
};

export interface UsageView {
  limit: string;
  spent: string;
  remaining: string;
  ratio: number;
  status: UsageStatus;
}

/** Una línea de uso: nombre, gastado de límite, barra y lo que queda (o cuánto se pasó). */
export function UsageRow({
  label,
  icon,
  usage,
  currency,
  big = false,
}: {
  label: string;
  icon?: string | null;
  usage: UsageView;
  currency: string;
  big?: boolean;
}) {
  const over = usage.status === "over";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span
          className={`flex min-w-0 items-center gap-1.5 ${big ? "font-semibold" : "text-sm font-medium"}`}
        >
          <CategoryIcon icon={icon} className="size-4 text-accent" />
          <span className="truncate">{label}</span>
        </span>
        {usage.status !== "ok" && (
          <Badge tone={STATUS_TONE[usage.status]}>
            {STATUS_LABEL[usage.status]}
          </Badge>
        )}
      </div>
      <ProgressBar
        ratio={usage.ratio}
        tone={STATUS_TONE[usage.status]}
        size={big ? "md" : "sm"}
        label={`${label}: ${percent(usage.ratio)} used`}
      />
      <p className="figures flex justify-between gap-3 text-sm text-muted">
        <span>
          <span className="font-medium text-ink">
            {money(usage.spent, currency)}
          </span>{" "}
          of {money(usage.limit, currency)}
        </span>
        <span className={over ? "font-medium text-expense" : ""}>
          {over
            ? `${money(usage.remaining.replace("-", ""), currency)} over`
            : `${money(usage.remaining, currency)} left`}
        </span>
      </p>
    </div>
  );
}
