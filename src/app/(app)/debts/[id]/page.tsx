// Una deuda: saldo y progreso, registrar pagos y cargos, su evolución, historial y ajustes.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AreaTrend } from "@/components/charts";
import { ActionButton, ConfirmButton } from "@/components/confirm-button";
import { IconCheck, IconTrash } from "@/components/icons";
import { ChargeForm, DebtForm, PaymentForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  PageHeader,
  ProgressBar,
} from "@/components/ui";
import { addMonths, endOfMonth, monthOf, monthsInRange } from "@/domain/dates";
import { debtBalanceAt } from "@/domain/debts";
import { Decimal } from "@/domain/money";
import {
  DEBT_TYPE_LABEL,
  FREQUENCY_LABEL,
  longDate,
  money,
  percent,
  relativeDue,
  shortDate,
} from "@/lib/format";
import { href } from "@/lib/view";
import { db } from "@/server/db";
import { orNotFound, pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { getDebt } from "@/server/services/debts";
import { createTransactionAction } from "../../transactions/actions";
import {
  addChargeAction,
  closeDebtAction,
  deleteChargeAction,
  deleteDebtAction,
  updateDebtAction,
} from "../actions";

export const metadata: Metadata = { title: "Debt" };

export default function DebtPage({ params }: PageProps<"/debts/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Debt params={params} />
      </Suspense>
    </div>
  );
}

async function Debt({ params }: Pick<PageProps<"/debts/[id]">, "params">) {
  const ctx = await pageContext();
  const { id } = await params;
  const { debt, events } = await orNotFound(
    getDebt(db, ctx.userId, id, ctx.today),
  );
  const accounts = await accountOptions(db, ctx.userId);
  const back = `/debts/${id}`;
  const owes = new Decimal(debt.balance).gt(0);

  // Evolución: saldo al cierre de cada mes desde que se registró (máx. 12 meses).
  const start =
    monthOf(debt.openedOn) < addMonths(ctx.month, -11)
      ? addMonths(ctx.month, -11)
      : monthOf(debt.openedOn);
  const domainEvents = events.map((e) => ({
    on: e.on,
    kind: e.kind,
    amount: new Decimal(e.amount),
  }));
  const evolution = monthsInRange(start, ctx.month).map((month) => ({
    month,
    value: Decimal.max(
      0,
      debtBalanceAt(
        {
          openingBalance: new Decimal(debt.openingBalance),
          openedOn: debt.openedOn,
        },
        domainEvents,
        month === ctx.month ? ctx.today : endOfMonth(month),
      ),
    ).toFixed(2),
  }));
  const suggested =
    debt.minimumPayment && new Decimal(debt.minimumPayment).lte(debt.balance)
      ? debt.minimumPayment
      : "";

  return (
    <>
      <PageHeader
        title={debt.name}
        subtitle={DEBT_TYPE_LABEL[debt.type]}
        back={{ href: "/debts", label: "Debts" }}
        action={debt.closed ? <Badge tone="income">Paid off</Badge> : undefined}
      />
      <Card className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink-2">Left to pay</p>
            <p className="figures text-4xl font-semibold tracking-tight">
              {money(debt.balance, ctx.currency)}
            </p>
          </div>
          <p className="figures pb-1 text-sm text-ink-2">
            {percent(debt.paidRatio)} paid
          </p>
        </div>
        <ProgressBar
          ratio={debt.paidRatio}
          tone="income"
          label={`${percent(debt.paidRatio)} of the original amount paid`}
        />
        <dl className="figures grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Original</dt>
            <dd className="font-semibold">
              {money(debt.originalAmount, ctx.currency)}
            </dd>
          </div>
          {debt.nextDueOn && (
            <div>
              <dt className="text-muted">Next payment</dt>
              <dd
                className={`font-semibold ${debt.nextDueOn < ctx.today ? "text-expense" : ""}`}
              >
                {shortDate(debt.nextDueOn, ctx.today)} ·{" "}
                {relativeDue(debt.nextDueOn, ctx.today).toLowerCase()}
              </dd>
            </div>
          )}
          {debt.minimumPayment && (
            <div>
              <dt className="text-muted">Minimum</dt>
              <dd className="font-semibold">
                {money(debt.minimumPayment, ctx.currency)}
              </dd>
            </div>
          )}
          {debt.interestRate && (
            <div>
              <dt className="text-muted">Interest</dt>
              <dd className="font-semibold">
                {Number(debt.interestRate)}% / year
              </dd>
            </div>
          )}
          {debt.paymentFrequency && (
            <div>
              <dt className="text-muted">Payments</dt>
              <dd className="font-semibold">
                {FREQUENCY_LABEL[debt.paymentFrequency]}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-muted">Since</dt>
            <dd className="font-semibold">{longDate(debt.openedOn)}</dd>
          </div>
        </dl>
        {debt.notes && (
          <p className="text-sm whitespace-pre-line text-ink-2">{debt.notes}</p>
        )}
      </Card>

      {!debt.closed && owes && (
        <Card className="flex flex-col gap-4">
          <CardTitle hint="It's recorded as an expense from your account, and lowers this balance.">
            Record a payment
          </CardTitle>
          {accounts.length > 0 ? (
            <PaymentForm
              key={ctx.clientRef}
              action={createTransactionAction}
              symbol={ctx.symbol}
              currency={ctx.currency}
              debtId={debt.id}
              accounts={accounts}
              today={ctx.today}
              clientRef={ctx.clientRef}
              back={back}
              suggested={suggested}
            />
          ) : (
            <p className="text-sm text-muted">
              <Link href="/accounts/new" className="font-medium text-accent">
                Add an account
              </Link>{" "}
              to record payments from it.
            </p>
          )}
        </Card>
      )}

      {evolution.length > 1 && (
        <Card className="flex flex-col gap-3">
          <CardTitle>Balance over time</CardTitle>
          <AreaTrend data={evolution} currency={ctx.currency} label="Balance" />
        </Card>
      )}

      <Card className="flex flex-col gap-2">
        <CardTitle>History</CardTitle>
        {events.length === 0 ? (
          <p className="text-sm text-muted">No payments yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">
                    {e.kind === "payment" ? "Payment" : (e.detail ?? "Charge")}
                  </span>
                  <span className="text-sm text-muted">
                    {shortDate(e.on, ctx.today)}
                    {e.kind === "payment" && e.detail
                      ? ` · from ${e.detail}`
                      : ""}
                  </span>
                </span>
                <span
                  className={`figures font-semibold ${e.kind === "payment" ? "text-income" : ""}`}
                >
                  {e.kind === "payment"
                    ? `−${money(e.amount, ctx.currency)}`
                    : `+${money(e.amount, ctx.currency)}`}
                </span>
                {e.kind === "payment" ? (
                  <Link
                    href={href(`/transactions/${e.id}`, { back })}
                    className="min-h-10 rounded-full px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft"
                  >
                    Edit
                  </Link>
                ) : (
                  <ConfirmButton
                    action={deleteChargeAction.bind(null, e.id)}
                    variant="ghost"
                    confirm="Delete?"
                    pending="…"
                  >
                    <IconTrash className="size-4" />
                    <span className="sr-only">Delete charge</span>
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!debt.closed && (
        <Disclosure summary="Add interest or a charge">
          <p className="mb-3 text-sm text-muted">
            For things that make the balance go up: interest, fees, or new
            purchases on a card.
          </p>
          <ChargeForm
            key={ctx.clientRef}
            action={addChargeAction.bind(null, debt.id)}
            symbol={ctx.symbol}
            today={ctx.today}
            clientRef={ctx.clientRef}
          />
        </Disclosure>
      )}

      <Disclosure summary="Edit details">
        <DebtForm
          key={ctx.clientRef}
          action={updateDebtAction.bind(null, debt.id)}
          symbol={ctx.symbol}
          submitLabel="Save changes"
          editing
          initial={{
            name: debt.name,
            type: debt.type,
            originalAmount: debt.originalAmount,
            openingBalance: debt.openingBalance,
            openedOn: debt.openedOn,
            interestRate: debt.interestRate
              ? String(Number(debt.interestRate))
              : "",
            paymentFrequency: debt.paymentFrequency ?? "",
            dueOn: debt.dueOn ?? "",
            minimumPayment: debt.minimumPayment ?? "",
            notes: debt.notes ?? "",
          }}
        />
      </Disclosure>

      <div className="flex flex-wrap gap-3">
        <ActionButton
          action={closeDebtAction.bind(null, debt.id, !debt.closed)}
          pending="Saving…"
        >
          <IconCheck /> {debt.closed ? "Reopen debt" : "Mark as paid off"}
        </ActionButton>
        <ConfirmButton
          action={deleteDebtAction.bind(null, debt.id)}
          confirm="Tap again to delete"
          pending="Deleting…"
        >
          <IconTrash /> Delete
        </ConfirmButton>
      </div>
      <p className="-mt-3 text-sm text-muted">
        Deleting a debt keeps its payments in your history as regular expenses.
      </p>
    </>
  );
}
