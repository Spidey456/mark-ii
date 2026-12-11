// Presupuestos: el mensual de este mes (con su historial) y los de período propio.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IconPlus, IconTarget } from "@/components/icons";
import { UsageRow } from "@/components/plan-cards";
import { PlanTabs } from "@/components/plan-tabs";
import { Skeleton } from "@/components/skeleton";
import {
  Badge,
  Card,
  CardTitle,
  EmptyState,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { addMonths, monthsInRange } from "@/domain/dates";
import { monthShort, percent, shortDate } from "@/lib/format";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import {
  listBudgets,
  measureBudget,
  monthlyBudgetFor,
  monthlyHistory,
} from "@/server/services/budgets";

export const metadata: Metadata = { title: "Budgets" };

export default function BudgetsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="Plan"
        action={
          <LinkButton href="/budgets/new" className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> New budget
          </LinkButton>
        }
      />
      <PlanTabs active="/budgets" />
      <Suspense fallback={<Skeleton />}>
        <Budgets />
      </Suspense>
    </div>
  );
}

async function Budgets() {
  const ctx = await pageContext();
  const budgets = await listBudgets(db, ctx.userId);
  if (budgets.length === 0) {
    return (
      <EmptyState
        icon={<IconTarget className="size-6" />}
        title="No budgets yet"
        action={
          <LinkButton href="/budgets/new">
            <IconPlus /> Create a budget
          </LinkButton>
        }
      >
        Budgets are optional. Set a monthly limit — for everything, for a few
        categories, or both — or one for a trip or the holidays.
      </EmptyState>
    );
  }
  const monthly = monthlyBudgetFor(budgets, ctx.month);
  const months = monthsInRange(addMonths(ctx.month, -5), ctx.month);
  const custom = budgets.filter((b) => b.period === "custom");
  const [usage, history, customUsage] = await Promise.all([
    monthly ? measureBudget(db, ctx.userId, monthly, ctx.month) : null,
    monthlyHistory(db, ctx.userId, budgets, months),
    Promise.all(custom.map((b) => measureBudget(db, ctx.userId, b, ctx.month))),
  ]);

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-4">
      {monthly && usage ? (
        <Card className="flex flex-col gap-4">
          <CardTitle
            href={`/budgets/${monthly.id}`}
            linkLabel="Details"
            hint="This month"
          >
            {monthly.name}
          </CardTitle>
          <UsageRow
            label={
              usage.overall.basis === "total"
                ? "All spending"
                : "Budgeted categories"
            }
            usage={usage.overall}
            currency={ctx.currency}
            big
          />
          {usage.lines.map((l) => (
            <UsageRow
              key={l.categoryId}
              label={l.name}
              icon={l.icon}
              usage={l}
              currency={ctx.currency}
            />
          ))}
        </Card>
      ) : (
        <Card className="flex flex-col gap-3">
          <CardTitle>No monthly budget this month</CardTitle>
          <LinkButton
            href="/budgets/new"
            variant="secondary"
            className="self-start"
          >
            <IconPlus /> Set one up
          </LinkButton>
        </Card>
      )}

      {history.some((h) => h.usage) && (
        <Card className="flex flex-col gap-3">
          <CardTitle hint="How each month went against its budget">
            Last 6 months
          </CardTitle>
          <ul
            className="grid grid-cols-6 items-end gap-2"
            aria-label="Budget used per month"
          >
            {history.map((h) => {
              const ratio = h.usage?.ratio ?? 0;
              const tone = !h.usage
                ? "bg-surface-2"
                : h.usage.status === "over"
                  ? "bg-expense"
                  : h.usage.status === "warning"
                    ? "bg-warning"
                    : "bg-accent";
              return (
                <li
                  key={h.month}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="figures text-xs font-medium text-ink-2">
                    {h.usage ? percent(ratio) : "—"}
                  </span>
                  <span className="flex h-24 w-full max-w-10 items-end overflow-hidden rounded-lg bg-surface-2">
                    <span
                      className={`w-full rounded-lg ${tone}`}
                      style={{ height: `${Math.min(1, ratio) * 100}%` }}
                    />
                  </span>
                  <span className="text-xs text-muted">
                    {monthShort(h.month)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {custom.length > 0 && (
        <Card className="flex flex-col gap-4">
          <CardTitle>For a period</CardTitle>
          {custom.map((b, i) => {
            const state =
              b.endsOn! < ctx.today
                ? "Ended"
                : b.startsOn > ctx.today
                  ? "Upcoming"
                  : null;
            return (
              <Link
                key={b.id}
                href={`/budgets/${b.id}`}
                className="-mx-2 flex flex-col gap-2 rounded-2xl px-2 py-2 hover:bg-surface-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{b.name}</span>
                  <span className="flex items-center gap-2 text-sm text-muted">
                    {shortDate(b.startsOn, ctx.today)} –{" "}
                    {shortDate(b.endsOn!, ctx.today)}
                    {state && <Badge>{state}</Badge>}
                  </span>
                </div>
                <UsageRow
                  label="Spent"
                  usage={customUsage[i].overall}
                  currency={ctx.currency}
                />
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}
