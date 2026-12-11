// Recurrentes: lo que toca registrar (vencido, hoy, próximos 7 días) y la lista completa.

import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { Suspense } from "react";
import { ActionButton } from "@/components/confirm-button";
import { IconPlus, IconRepeat } from "@/components/icons";
import { RecordForm } from "@/components/manage-forms";
import { Skeleton } from "@/components/skeleton";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  RowIcon,
} from "@/components/ui";
import { FREQUENCY_LABEL, relativeDue, signedMoney } from "@/lib/format";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { dueSoon, listRecurring } from "@/server/services/recurring";
import { recordOccurrenceAction, skipOccurrenceAction } from "./actions";

export const metadata: Metadata = { title: "Recurring" };

export default function RecurringPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Recurring"
        subtitle="Things that repeat — record each one with a tap."
        back={{ href: "/activity", label: "Activity" }}
        action={
          <LinkButton href="/recurring/new" className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> New
          </LinkButton>
        }
      />
      <Suspense fallback={<Skeleton />}>
        <Recurring />
      </Suspense>
    </div>
  );
}

async function Recurring() {
  const ctx = await pageContext();
  const [items, accounts] = await Promise.all([
    listRecurring(db, ctx.userId, ctx.today),
    accountOptions(db, ctx.userId),
  ]);
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<IconRepeat className="size-6" />}
        title="Nothing recurring yet"
        action={
          <LinkButton href="/recurring/new">
            <IconPlus /> Add a recurring item
          </LinkButton>
        }
      >
        Rent, subscriptions, a salary… Add what repeats and we&apos;ll remind
        you when it&apos;s due. You confirm each one, so the amount can change.
      </EmptyState>
    );
  }
  const due = dueSoon(items);
  return (
    <>
      {due.length > 0 && (
        <Card className="flex flex-col gap-4">
          <h2 className="font-semibold">To record</h2>
          {due.map((r) => (
            <div
              key={r.id}
              className="flex flex-col gap-3 rounded-2xl border border-border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/recurring/${r.id}`}
                    className="font-medium hover:underline"
                  >
                    {r.description}
                  </Link>
                  <p
                    className={`text-sm ${r.status === "overdue" ? "font-medium text-expense" : "text-muted"}`}
                  >
                    {relativeDue(r.nextDueOn, ctx.today)} · {r.account.name}
                  </p>
                </div>
                <ActionButton
                  action={skipOccurrenceAction.bind(
                    null,
                    r.id,
                    r.nextDueOn,
                    "/recurring",
                  )}
                  variant="ghost"
                  pending="…"
                >
                  Skip
                </ActionButton>
              </div>
              <RecordForm
                key={`${r.id}-${r.nextDueOn}-${ctx.clientRef}`}
                action={recordOccurrenceAction.bind(null, r.id)}
                symbol={ctx.symbol}
                currency={ctx.currency}
                accounts={accounts}
                occurrenceOn={r.nextDueOn}
                amount={r.amount}
                accountId={r.account.id}
                today={ctx.today}
                clientRef={ctx.clientRef}
                back="/recurring"
                compact
              />
            </div>
          ))}
        </Card>
      )}
      <Card className="flex flex-col gap-1">
        <h2 className="mb-1 font-semibold">All recurring</h2>
        <ul className="flex flex-col divide-y divide-line">
          {items.map((r) => (
            <li key={r.id}>
              <Link
                href={`/recurring/${r.id}`}
                className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-3 hover:bg-surface-2"
              >
                <RowIcon tone={r.kind === "income" ? "income" : "muted"}>
                  <CategoryIcon
                    icon={r.category?.icon}
                    fallback={<IconRepeat />}
                  />
                </RowIcon>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{r.description}</span>
                  <span className="truncate text-sm text-muted">
                    {FREQUENCY_LABEL[r.frequency]} · next{" "}
                    {relativeDue(r.nextDueOn, ctx.today).toLowerCase()}
                  </span>
                </span>
                {r.paused ? (
                  <Badge>Paused</Badge>
                ) : (
                  <span
                    className={`figures font-semibold ${r.kind === "income" ? "text-income" : ""}`}
                  >
                    {signedMoney(r.amount, ctx.currency, r.kind)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
