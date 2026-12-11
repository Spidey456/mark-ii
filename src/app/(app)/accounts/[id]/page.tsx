// Una cuenta: saldo, sus movimientos recientes, editar, archivar y borrar.

import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionButton, ConfirmButton } from "@/components/confirm-button";
import {
  IconArchive,
  IconArrowDown,
  IconArrowUp,
  IconTrash,
} from "@/components/icons";
import { AccountEditForm } from "@/components/manage-forms";
import { Skeleton } from "@/components/skeleton";
import { TransactionList } from "@/components/transaction-list";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { longDate, money } from "@/lib/format";
import { href } from "@/lib/view";
import { db } from "@/server/db";
import { orNotFound, pageContext } from "@/server/page";
import { getAccount } from "@/server/services/accounts";
import { listTransactions } from "@/server/services/transactions";
import {
  archiveAccountAction,
  deleteAccountAction,
  updateAccountAction,
} from "../actions";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage({ params }: PageProps<"/accounts/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Account params={params} />
      </Suspense>
    </div>
  );
}

async function Account({
  params,
}: Pick<PageProps<"/accounts/[id]">, "params">) {
  const ctx = await pageContext();
  const { id } = await params;
  const account = await orNotFound(getAccount(db, ctx.userId, id));
  const recent = await listTransactions(db, ctx.userId, {
    accountId: id,
    limit: 10,
  });
  const back = `/accounts/${id}`;

  return (
    <>
      <PageHeader
        title={account.name}
        subtitle={account.description ?? undefined}
        back={{ href: "/accounts", label: "Accounts" }}
        action={account.archived ? <Badge>Archived</Badge> : undefined}
      />
      <Card className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-medium text-ink-2">Balance · today</p>
          <p
            className={`figures text-4xl font-semibold tracking-tight ${account.balance.startsWith("-") ? "text-expense" : ""}`}
          >
            {money(account.balance, ctx.currency)}
          </p>
          <p className="text-sm text-muted">
            Started with {money(account.initialBalance, ctx.currency)} on{" "}
            {longDate(account.openedOn)}
          </p>
        </div>
        {!account.archived && (
          <div className="flex flex-wrap gap-2">
            <LinkButton
              href={href("/add", { kind: "expense", account: id, back })}
              variant="secondary"
              className="min-h-10 px-4 text-sm"
            >
              <IconArrowDown className="size-4" /> Expense
            </LinkButton>
            <LinkButton
              href={href("/add", { kind: "income", account: id, back })}
              variant="secondary"
              className="min-h-10 px-4 text-sm"
            >
              <IconArrowUp className="size-4" /> Income
            </LinkButton>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle
          href={href("/activity", { account: id, y: ctx.today.slice(0, 4) })}
        >
          Recent activity
        </CardTitle>
        {recent.items.length > 0 ? (
          <TransactionList
            items={recent.items}
            currency={ctx.currency}
            today={ctx.today}
            back={back}
          />
        ) : (
          <p className="text-sm text-muted">
            No transactions in this account yet.
          </p>
        )}
      </Card>

      <Disclosure summary="Edit account">
        <AccountEditForm
          key={ctx.clientRef}
          action={updateAccountAction.bind(null, id)}
          symbol={ctx.symbol}
          initial={{
            name: account.name,
            type: account.type,
            initialBalance: account.initialBalance,
            openedOn: account.openedOn,
            description: account.description ?? "",
          }}
        />
      </Disclosure>

      <div className="flex flex-wrap gap-3">
        <ActionButton
          action={archiveAccountAction.bind(null, id, !account.archived)}
          pending="Saving…"
        >
          <IconArchive />{" "}
          {account.archived ? "Restore account" : "Archive account"}
        </ActionButton>
        {recent.items.length === 0 && (
          <ConfirmButton
            action={deleteAccountAction.bind(null, id)}
            confirm="Tap again to delete"
            pending="Deleting…"
          >
            <IconTrash /> Delete
          </ConfirmButton>
        )}
      </div>
      {!account.archived && account.balance !== "0.00" && (
        <p className="-mt-3 text-sm text-muted">
          Archiving hides it from forms and your total balance. Its history
          stays.
        </p>
      )}
    </>
  );
}
