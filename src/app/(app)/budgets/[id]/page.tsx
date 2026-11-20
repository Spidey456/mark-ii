// Un presupuesto: cómo va (por categoría), su historial mensual, editar y borrar.

import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { IconTrash } from "@/components/icons";
import { UsageRow } from "@/components/plan-cards";
import { BudgetForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  PageHeader,
} from "@/components/ui";
import {
  addMonths,
  monthOf,
  monthsInRange,
  startOfMonth,
} from "@/domain/dates";
import { longDate, money, monthLabel, percent } from "@/lib/format";
import { db } from "@/server/db";
import { orNotFound, pageContext } from "@/server/page";
import {
  getBudget,
  listBudgets,
  measureBudget,
  monthlyHistory,
} from "@/server/services/budgets";
import { listCategories } from "@/server/services/categories";
import { deleteBudgetAction, updateBudgetAction } from "../actions";

export const metadata: Metadata = { title: "Budget" };

export default function BudgetPage({ params }: PageProps<"/budgets/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Budget params={params} />
      </Suspense>
    </div>
  );
}

async function Budget({ params }: Pick<PageProps<"/budgets/[id]">, "params">) {
  const ctx = await pageContext();
  const { id } = await params;
  const budget = await orNotFound(getBudget(db, ctx.userId, id));
  const monthly = budget.period === "monthly";
  const past =
    monthly &&
    budget.endsOn !== null &&
    budget.endsOn < startOfMonth(ctx.month);
  // El mes que se mide: el actual, o el último en que rigió una versión pasada.
  const month = past ? monthOf(budget.endsOn!) : ctx.month;
  const firstMonth = monthOf(budget.startsOn);
  const months = monthly
    ? monthsInRange(
        firstMonth > addMonths(month, -11) ? firstMonth : addMonths(month, -11),
        month,
      )
    : [];

  const [usage, categories, all] = await Promise.all([
    measureBudget(db, ctx.userId, budget, month),
    listCategories(db, ctx.userId),
    listBudgets(db, ctx.userId),
  ]);
  const history = monthly
    ? await monthlyHistory(db, ctx.userId, all, months)
    : [];
  const versioned =
    monthly && !past && budget.startsOn < startOfMonth(ctx.month);
  const span = monthly
    ? past
      ? `${monthLabel(firstMonth)} – ${monthLabel(month)} · past version`
      : `Every month since ${monthLabel(firstMonth)}`
    : `${longDate(budget.startsOn)} – ${longDate(budget.endsOn!)}`;

  return (
    <>
      <PageHeader
        title={budget.name}
        subtitle={span}
        back={{ href: "/budgets", label: "Budgets" }}
        action={past ? <Badge>History</Badge> : undefined}
      />
      <Card className="flex flex-col gap-4">
        <CardTitle hint={monthly ? monthLabel(month) : "Whole period"}>
          How it&apos;s going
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
        {usage.unbudgeted !== "0.00" && (
          <p className="text-sm text-muted">
            <span className="figures font-medium text-ink-2">
              {money(usage.unbudgeted, ctx.currency)}
            </span>{" "}
            spent in categories without a limit
            {usage.overall.basis === "total"
              ? " (counted in the overall limit)."
              : "."}
          </p>
        )}
      </Card>

      {history.length > 1 && (
        <Card className="flex flex-col gap-2">
          <CardTitle>Month by month</CardTitle>
          <ul className="flex flex-col divide-y divide-line">
            {[...history].reverse().map((h) => (
              <li
                key={h.month}
                className="figures flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="font-medium">{monthLabel(h.month)}</span>
                {h.usage ? (
                  <span className="flex items-center gap-2">
                    {money(h.usage.spent, ctx.currency)} of{" "}
                    {money(h.usage.limit, ctx.currency)}
                    <Badge
                      tone={
                        h.usage.status === "over"
                          ? "expense"
                          : h.usage.status === "warning"
                            ? "warning"
                            : "income"
                      }
                    >
                      {percent(h.usage.ratio)}
                    </Badge>
                  </span>
                ) : (
                  <span className="text-muted">No budget</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {!past && (
        <Disclosure summary="Edit budget">
          <BudgetForm
            key={ctx.clientRef}
            action={updateBudgetAction.bind(null, budget.id)}
            symbol={ctx.symbol}
            categories={categories.filter(
              (c) =>
                c.kind === "expense" ||
                budget.lines.some((l) => l.categoryId === c.id),
            )}
            submitLabel="Save changes"
            lockPeriod
            versionHint={
              versioned
                ? "Changes apply from this month on. Past months keep the limits they had."
                : undefined
            }
            initial={{
              name: budget.name,
              period: budget.period,
              startsOn: budget.startsOn,
              endsOn: budget.endsOn ?? "",
              totalLimit: budget.totalLimit ?? "",
              lines: budget.lines.map((l) => ({
                categoryId: l.categoryId,
                amount: l.amount,
              })),
            }}
          />
        </Disclosure>
      )}
      {!past && (
        <>
          <ConfirmButton
            action={deleteBudgetAction.bind(null, budget.id)}
            confirm="Tap again to confirm"
            pending="Saving…"
          >
            <IconTrash /> {versioned ? "Stop this budget" : "Delete budget"}
          </ConfirmButton>
          {versioned && (
            <p className="-mt-3 text-sm text-muted">
              It stops from this month on. Past months keep their history.
            </p>
          )}
        </>
      )}
    </>
  );
}
