// Metas de ahorro: total apartado, cada meta con su progreso, y las archivadas.

import type { Metadata } from "next";
import { Suspense } from "react";
import { IconPlus, IconTarget } from "@/components/icons";
import { GoalRow } from "@/components/plan-cards";
import { PlanTabs } from "@/components/plan-tabs";
import { Skeleton } from "@/components/skeleton";
import {
  Card,
  Disclosure,
  EmptyState,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { Decimal, sum } from "@/domain/money";
import { money } from "@/lib/format";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listGoals } from "@/server/services/goals";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="Plan"
        action={
          <LinkButton href="/goals/new" className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> New goal
          </LinkButton>
        }
      />
      <PlanTabs active="/goals" />
      <Suspense fallback={<Skeleton />}>
        <Goals />
      </Suspense>
    </div>
  );
}

async function Goals() {
  const ctx = await pageContext();
  const goals = await listGoals(db, ctx.userId, ctx.today);
  const active = goals.filter((g) => !g.archived);
  const archived = goals.filter((g) => g.archived);
  if (goals.length === 0) {
    return (
      <EmptyState
        icon={<IconTarget className="size-6" />}
        title="No goals yet"
        action={
          <LinkButton href="/goals/new">
            <IconPlus /> Create your first goal
          </LinkButton>
        }
      >
        An emergency fund, a trip, a new laptop… Set a target, add money when
        you can, and watch the bar fill up.
      </EmptyState>
    );
  }
  const saved = sum(active.map((g) => new Decimal(g.saved)));
  const target = sum(active.map((g) => new Decimal(g.targetAmount)));
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-4">
      <Card className="flex flex-col gap-1">
        <p className="text-sm font-medium text-ink-2">
          Saved toward your goals
        </p>
        <p className="figures text-4xl font-semibold tracking-tight">
          {money(saved.toFixed(2), ctx.currency)}
        </p>
        <p className="text-sm text-muted">
          of {money(target.toFixed(2), ctx.currency)} across {active.length}{" "}
          {active.length === 1 ? "goal" : "goals"} · money set aside, still in
          your accounts
        </p>
      </Card>
      <Card className="flex flex-col gap-1">
        {active.length === 0 ? (
          <p className="text-sm text-muted">No active goals.</p>
        ) : (
          active.map((g) => (
            <GoalRow
              key={g.id}
              goal={g}
              currency={ctx.currency}
              today={ctx.today}
            />
          ))
        )}
      </Card>
      {archived.length > 0 && (
        <Disclosure summary={`Completed & archived (${archived.length})`}>
          {archived.map((g) => (
            <GoalRow
              key={g.id}
              goal={g}
              currency={ctx.currency}
              today={ctx.today}
            />
          ))}
        </Disclosure>
      )}
    </div>
  );
}
