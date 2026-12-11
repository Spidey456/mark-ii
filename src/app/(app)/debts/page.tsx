// Deudas: total pendiente, cada deuda con su progreso, y las saldadas.

import type { Metadata } from "next";
import { Suspense } from "react";
import { IconCard, IconPlus, IconCheck } from "@/components/icons";
import { DebtRow } from "@/components/plan-cards";
import { PlanTabs } from "@/components/plan-tabs";
import { Skeleton } from "@/components/skeleton";
import {
  Card,
  Disclosure,
  EmptyState,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { money } from "@/lib/format";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listDebts, outstandingTotal } from "@/server/services/debts";

export const metadata: Metadata = { title: "Debts" };

export default function DebtsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="Plan"
        action={
          <LinkButton href="/debts/new" className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> Add debt
          </LinkButton>
        }
      />
      <PlanTabs active="/debts" />
      <Suspense fallback={<Skeleton />}>
        <Debts />
      </Suspense>
    </div>
  );
}

async function Debts() {
  const ctx = await pageContext();
  const debts = await listDebts(db, ctx.userId, ctx.today);
  const open = debts.filter((d) => !d.closed);
  const closed = debts.filter((d) => d.closed);
  if (debts.length === 0) {
    return (
      <EmptyState
        icon={<IconCard className="size-6" />}
        title="No debts tracked"
        action={
          <LinkButton href="/debts/new">
            <IconPlus /> Add a debt
          </LinkButton>
        }
      >
        A credit card, a loan, money a friend lent you… Add it and every payment
        you record brings the balance down. Only the basics are required.
      </EmptyState>
    );
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-4">
      <Card className="flex flex-col gap-1">
        <p className="text-sm font-medium text-ink-2">Left to pay · today</p>
        <p className="figures text-4xl font-semibold tracking-tight">
          {money(outstandingTotal(debts).toFixed(2), ctx.currency)}
        </p>
        <p className="text-sm text-muted">
          {open.length} open {open.length === 1 ? "debt" : "debts"}
        </p>
      </Card>
      <Card className="flex flex-col gap-1">
        {open.length === 0 ? (
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <IconCheck className="size-4 text-income" /> Nothing left to pay.
          </p>
        ) : (
          open.map((d) => (
            <DebtRow
              key={d.id}
              debt={d}
              currency={ctx.currency}
              today={ctx.today}
            />
          ))
        )}
      </Card>
      {closed.length > 0 && (
        <Disclosure summary={`Paid off (${closed.length})`}>
          {closed.map((d) => (
            <DebtRow
              key={d.id}
              debt={d}
              currency={ctx.currency}
              today={ctx.today}
            />
          ))}
        </Disclosure>
      )}
    </div>
  );
}
