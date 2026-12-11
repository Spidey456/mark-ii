// Una meta: progreso, aportar/retirar, historial, editar, archivar y borrar.

import type { Metadata } from "next";
import { CategoryIcon } from "@/components/category-icon";
import { Suspense } from "react";
import { ActionButton, ConfirmButton } from "@/components/confirm-button";
import { IconArchive, IconTrash, IconCheck } from "@/components/icons";
import { ContributionForm, GoalForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  PageHeader,
  ProgressBar,
} from "@/components/ui";
import { longDate, money, percent, shortDate } from "@/lib/format";
import { db } from "@/server/db";
import { orNotFound, pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { getGoal } from "@/server/services/goals";
import {
  archiveGoalAction,
  contributeAction,
  deleteContributionAction,
  deleteGoalAction,
  updateGoalAction,
} from "../actions";

export const metadata: Metadata = { title: "Goal" };

export default function GoalPage({ params }: PageProps<"/goals/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Goal params={params} />
      </Suspense>
    </div>
  );
}

async function Goal({ params }: Pick<PageProps<"/goals/[id]">, "params">) {
  const ctx = await pageContext();
  const { id } = await params;
  const { goal, contributions } = await orNotFound(
    getGoal(db, ctx.userId, id, ctx.today),
  );
  const accounts = await accountOptions(db, ctx.userId);
  const late =
    goal.targetOn !== null && goal.targetOn < ctx.today && !goal.reached;

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <CategoryIcon
              icon={goal.icon ?? "🎯"}
              className="size-7 text-accent"
            />
            {goal.name}
          </span>
        }
        subtitle={goal.description ?? undefined}
        back={{ href: "/goals", label: "Goals" }}
        action={
          goal.archived ? (
            <Badge>Archived</Badge>
          ) : goal.reached ? (
            <Badge tone="income">
              <IconCheck className="size-3.5" /> Reached
            </Badge>
          ) : undefined
        }
      />
      <Card className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink-2">Saved</p>
            <p className="figures text-4xl font-semibold tracking-tight">
              {money(goal.saved, ctx.currency)}
            </p>
          </div>
          <p className="figures pb-1 text-lg font-semibold text-ink-2">
            {percent(goal.ratio)}
          </p>
        </div>
        <ProgressBar
          ratio={goal.ratio}
          tone={goal.reached ? "income" : "accent"}
          label={`${percent(goal.ratio)} of the target`}
        />
        <dl className="figures grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Target</dt>
            <dd className="font-semibold">
              {money(goal.targetAmount, ctx.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Still to go</dt>
            <dd className="font-semibold">
              {money(goal.remaining, ctx.currency)}
            </dd>
          </div>
          {goal.targetOn && (
            <div>
              <dt className="text-muted">By</dt>
              <dd className={`font-semibold ${late ? "text-expense" : ""}`}>
                {longDate(goal.targetOn)}
              </dd>
            </div>
          )}
        </dl>
        {goal.monthlyNeeded && (
          <p className="rounded-2xl bg-accent-soft px-4 py-3 text-sm">
            Set aside{" "}
            <span className="figures font-semibold">
              {money(goal.monthlyNeeded, ctx.currency)}
            </span>{" "}
            a month to get there on time.
          </p>
        )}
        {goal.account && (
          <p className="text-sm text-muted">
            Kept in {goal.account.name}. Saving here sets money aside — it
            doesn&apos;t move it.
          </p>
        )}
      </Card>

      {!goal.archived && (
        <Card className="flex flex-col gap-4">
          <CardTitle>Update your savings</CardTitle>
          <ContributionForm
            key={ctx.clientRef}
            action={contributeAction.bind(null, goal.id)}
            symbol={ctx.symbol}
            today={ctx.today}
            clientRef={ctx.clientRef}
            canWithdraw={goal.saved !== "0.00"}
          />
        </Card>
      )}

      <Card className="flex flex-col gap-2">
        <CardTitle>History</CardTitle>
        {contributions.length === 0 ? (
          <p className="text-sm text-muted">No money added yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {contributions.map((c) => {
              const out = c.amount.startsWith("-");
              return (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">
                      {c.note ?? (out ? "Withdrawal" : "Added")}
                    </span>
                    <span className="text-sm text-muted">
                      {shortDate(c.occurredOn, ctx.today)}
                    </span>
                  </span>
                  <span
                    className={`figures font-semibold ${out ? "" : "text-income"}`}
                  >
                    {out
                      ? `−${money(c.amount.slice(1), ctx.currency)}`
                      : `+${money(c.amount, ctx.currency)}`}
                  </span>
                  <ConfirmButton
                    action={deleteContributionAction.bind(null, c.id)}
                    variant="ghost"
                    confirm="Delete?"
                    pending="…"
                  >
                    <IconTrash className="size-4" />
                    <span className="sr-only">Delete</span>
                  </ConfirmButton>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Disclosure summary="Edit goal">
        <GoalForm
          key={ctx.clientRef}
          action={updateGoalAction.bind(null, goal.id)}
          symbol={ctx.symbol}
          accounts={accounts}
          submitLabel="Save changes"
          initial={{
            name: goal.name,
            icon: goal.icon ?? "",
            targetAmount: goal.targetAmount,
            targetOn: goal.targetOn ?? "",
            accountId: goal.account?.id ?? "",
            description: goal.description ?? "",
          }}
        />
      </Disclosure>
      <div className="flex flex-wrap gap-3">
        <ActionButton
          action={archiveGoalAction.bind(null, goal.id, !goal.archived)}
          pending="Saving…"
        >
          <IconArchive />{" "}
          {goal.archived
            ? "Restore goal"
            : goal.reached
              ? "Mark as done"
              : "Archive goal"}
        </ActionButton>
        <ConfirmButton
          action={deleteGoalAction.bind(null, goal.id)}
          confirm="Tap again to delete"
          pending="Deleting…"
        >
          <IconTrash /> Delete
        </ConfirmButton>
      </div>
    </>
  );
}
