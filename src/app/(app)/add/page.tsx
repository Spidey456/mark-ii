// Registrar un movimiento. Acepta ?kind=expense|income|transfer, ?debt=…, ?account=… y
// ?back=… (a dónde volver después de guardar; solo rutas internas).

import type { Metadata } from "next";
import { Suspense } from "react";
import { IconWallet, IconPlus } from "@/components/icons";
import { Skeleton } from "@/components/skeleton";
import { TransactionForm } from "@/components/transaction-form";
import { Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import type { TransactionKind } from "@/domain/types";
import { flatParams } from "@/lib/view";
import { db } from "@/server/db";
import { safeReturn } from "@/server/forms";
import { pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";
import { listOpenDebtOptions } from "@/server/services/debts";
import { createTransactionAction } from "../transactions/actions";

export const metadata: Metadata = { title: "Add" };

export default function AddPage({ searchParams }: PageProps<"/add">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <Suspense fallback={<Skeleton />}>
        <Add searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Add({ searchParams }: Pick<PageProps<"/add">, "searchParams">) {
  const ctx = await pageContext();
  const raw = flatParams(await searchParams);
  const back = safeReturn(raw.back, "/activity");
  const [accounts, categories, debts] = await Promise.all([
    accountOptions(db, ctx.userId),
    listCategories(db, ctx.userId),
    listOpenDebtOptions(db, ctx.userId),
  ]);
  const kind: TransactionKind = raw.debt
    ? "expense"
    : ((["expense", "income", "transfer"] as const).find(
        (k) => k === raw.kind,
      ) ?? "expense");
  const header = (
    <PageHeader title="New transaction" back={{ href: back, label: "Back" }} />
  );

  if (accounts.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={<IconWallet className="size-6" />}
          title="Add an account first"
          action={
            <LinkButton href="/accounts/new">
              <IconPlus /> Add an account
            </LinkButton>
          }
        >
          Every transaction comes out of (or goes into) one of your accounts —
          cash, a bank, a wallet.
        </EmptyState>
      </>
    );
  }

  const accountId =
    accounts.find((a) => a.id === raw.account)?.id ?? accounts[0].id;
  return (
    <>
      {header}
      <Card>
        <TransactionForm
          action={createTransactionAction}
          currency={ctx.currency}
          symbol={ctx.symbol}
          today={ctx.today}
          accounts={accounts}
          categories={categories}
          debts={debts}
          clientRef={ctx.clientRef}
          back={back}
          allowTransfer={accounts.length > 1}
          initial={{
            kind: kind === "transfer" && accounts.length < 2 ? "expense" : kind,
            amount: "",
            occurredOn: ctx.today,
            accountId,
            toAccountId: accounts.find((a) => a.id !== accountId)?.id ?? "",
            categoryId: "",
            debtId: debts.find((d) => d.id === raw.debt)?.id ?? "",
            description: "",
            note: "",
          }}
        />
      </Card>
    </>
  );
}
