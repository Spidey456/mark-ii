// Editar o borrar un movimiento.

import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { IconTrash } from "@/components/icons";
import { Skeleton } from "@/components/skeleton";
import { TransactionForm } from "@/components/transaction-form";
import { Card, Notice, PageHeader } from "@/components/ui";
import { flatParams } from "@/lib/view";
import { db } from "@/server/db";
import { safeReturn } from "@/server/forms";
import { orNotFound, pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";
import { listOpenDebtOptions } from "@/server/services/debts";
import { getTransaction } from "@/server/services/transactions";
import { deleteTransactionAction, updateTransactionAction } from "../actions";

export const metadata: Metadata = { title: "Edit transaction" };

export default function TransactionPage({
  params,
  searchParams,
}: PageProps<"/transactions/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Edit params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Edit({
  params,
  searchParams,
}: Pick<PageProps<"/transactions/[id]">, "params" | "searchParams">) {
  const ctx = await pageContext();
  const { id } = await params;
  const back = safeReturn(flatParams(await searchParams).back, "/activity");
  const tx = await orNotFound(getTransaction(db, ctx.userId, id));
  const [active, categories, debts] = await Promise.all([
    accountOptions(db, ctx.userId),
    listCategories(db, ctx.userId, { includeArchived: true }),
    listOpenDebtOptions(db, ctx.userId),
  ]);

  // Si el movimiento usa una cuenta, categoría o deuda archivada/saldada, se conserva como opción.
  const accounts = [...active];
  for (const a of [tx.account, tx.toAccount]) {
    if (a && !accounts.some((x) => x.id === a.id))
      accounts.push({ ...a, type: "other", balance: "0.00" });
  }
  const usable = categories.filter(
    (c) => !c.archived || c.id === tx.category?.id,
  );
  const debtOptions =
    tx.debt && !debts.some((d) => d.id === tx.debt!.id)
      ? [...debts, { ...tx.debt, balance: tx.amount }]
      : debts;

  return (
    <>
      <PageHeader
        title="Edit transaction"
        back={{ href: back, label: "Back" }}
      />
      {tx.fromRecurring && (
        <Notice>This was recorded from a recurring item.</Notice>
      )}
      <Card>
        <TransactionForm
          key={ctx.clientRef}
          action={updateTransactionAction.bind(null, tx.id)}
          currency={ctx.currency}
          symbol={ctx.symbol}
          today={ctx.today}
          accounts={accounts}
          categories={usable}
          debts={debtOptions}
          back={back}
          submitLabel="Save changes"
          allowTransfer={!tx.fromRecurring && accounts.length > 1}
          initial={{
            kind: tx.kind,
            amount: tx.amount,
            occurredOn: tx.occurredOn,
            accountId: tx.account.id,
            toAccountId: tx.toAccount?.id ?? "",
            categoryId: tx.category?.id ?? "",
            debtId: tx.debt?.id ?? "",
            description: tx.description ?? "",
            note: tx.note ?? "",
          }}
        />
      </Card>
      <ConfirmButton
        action={deleteTransactionAction.bind(null, tx.id, back)}
        confirm="Tap again to delete"
        pending="Deleting…"
      >
        <IconTrash /> Delete transaction
      </ConfirmButton>
    </>
  );
}
