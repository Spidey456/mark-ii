// Un recurrente: registrar o saltar la próxima, lo ya registrado, editar, pausar y borrar.

import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionButton, ConfirmButton } from "@/components/confirm-button";
import { IconPause, IconPlay, IconTrash } from "@/components/icons";
import { RecordForm, RecurringForm } from "@/components/manage-forms";
import { Skeleton } from "@/components/skeleton";
import { TransactionList } from "@/components/transaction-list";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  PageHeader,
} from "@/components/ui";
import {
  FREQUENCY_LABEL,
  longDate,
  relativeDue,
  signedMoney,
} from "@/lib/format";
import { db } from "@/server/db";
import { orNotFound, pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";
import { getRecurring } from "@/server/services/recurring";
import { listTransactions } from "@/server/services/transactions";
import {
  deleteRecurringAction,
  pauseRecurringAction,
  recordOccurrenceAction,
  skipOccurrenceAction,
  updateRecurringAction,
} from "../actions";

export const metadata: Metadata = { title: "Recurring item" };

export default function RecurringItemPage({
  params,
}: PageProps<"/recurring/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Item params={params} />
      </Suspense>
    </div>
  );
}

async function Item({ params }: Pick<PageProps<"/recurring/[id]">, "params">) {
  const ctx = await pageContext();
  const { id } = await params;
  const r = await orNotFound(getRecurring(db, ctx.userId, id, ctx.today));
  const [accounts, categories, history] = await Promise.all([
    accountOptions(db, ctx.userId),
    listCategories(db, ctx.userId),
    listTransactions(db, ctx.userId, { recurringId: id, limit: 12 }),
  ]);
  const recorded = history.items;
  const back = `/recurring/${id}`;

  return (
    <>
      <PageHeader
        title={r.description}
        subtitle={`${FREQUENCY_LABEL[r.frequency]} · ${signedMoney(r.amount, ctx.currency, r.kind)} · ${r.account.name}`}
        back={{ href: "/recurring", label: "Recurring" }}
        action={r.paused ? <Badge>Paused</Badge> : undefined}
      />
      {!r.paused && (
        <Card className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Next: {longDate(r.nextDueOn)}</h2>
              <p
                className={`text-sm ${r.status === "overdue" ? "font-medium text-expense" : "text-muted"}`}
              >
                {relativeDue(r.nextDueOn, ctx.today)}
              </p>
            </div>
            <ActionButton
              action={skipOccurrenceAction.bind(null, r.id, r.nextDueOn, null)}
              variant="ghost"
              pending="…"
            >
              Skip this one
            </ActionButton>
          </div>
          <RecordForm
            key={`${r.nextDueOn}-${ctx.clientRef}`}
            action={recordOccurrenceAction.bind(null, r.id)}
            symbol={ctx.symbol}
            currency={ctx.currency}
            accounts={accounts}
            occurrenceOn={r.nextDueOn}
            amount={r.amount}
            accountId={r.account.id}
            today={ctx.today}
            clientRef={ctx.clientRef}
          />
        </Card>
      )}
      {recorded.length > 0 && (
        <Card className="flex flex-col gap-3">
          <CardTitle>Recorded</CardTitle>
          <TransactionList
            items={recorded}
            currency={ctx.currency}
            today={ctx.today}
            back={back}
            grouped={false}
          />
        </Card>
      )}
      <Disclosure summary="Edit">
        <RecurringForm
          key={ctx.clientRef}
          action={updateRecurringAction.bind(null, r.id)}
          symbol={ctx.symbol}
          currency={ctx.currency}
          accounts={
            accounts.some((a) => a.id === r.account.id)
              ? accounts
              : [...accounts, { ...r.account, balance: "0.00" }]
          }
          categories={categories}
          submitLabel="Save changes"
          initial={{
            kind: r.kind,
            description: r.description,
            amount: r.amount,
            accountId: r.account.id,
            categoryId: r.category?.id ?? "",
            frequency: r.frequency,
            startOn: r.startOn,
          }}
        />
      </Disclosure>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          action={pauseRecurringAction.bind(null, r.id, !r.paused)}
          pending="Saving…"
        >
          {r.paused ? (
            <>
              <IconPlay /> Resume
            </>
          ) : (
            <>
              <IconPause /> Pause
            </>
          )}
        </ActionButton>
        <ConfirmButton
          action={deleteRecurringAction.bind(null, r.id)}
          confirm="Tap again to delete"
          pending="Deleting…"
        >
          <IconTrash /> Delete
        </ConfirmButton>
      </div>
      <p className="-mt-3 text-sm text-muted">
        Deleting keeps what you already recorded in your history.
      </p>
    </>
  );
}
