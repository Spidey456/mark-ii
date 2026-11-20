import type { Metadata } from "next";
import { Suspense } from "react";
import { IconPlus, IconWallet } from "@/components/icons";
import { RecurringForm } from "@/components/manage-forms";
import { Skeleton } from "@/components/skeleton";
import { Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";
import { createRecurringAction } from "../actions";

export const metadata: Metadata = { title: "New recurring item" };

export default function NewRecurringPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader
        title="New recurring item"
        back={{ href: "/recurring", label: "Recurring" }}
      />
      <Suspense fallback={<Skeleton />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const ctx = await pageContext();
  const [accounts, categories] = await Promise.all([
    accountOptions(db, ctx.userId),
    listCategories(db, ctx.userId),
  ]);
  if (accounts.length === 0) {
    return (
      <EmptyState
        icon={<IconWallet className="size-6" />}
        title="Add an account first"
        action={
          <LinkButton href="/accounts/new">
            <IconPlus /> Add an account
          </LinkButton>
        }
      >
        A recurring item is paid from (or received in) one of your accounts.
      </EmptyState>
    );
  }
  return (
    <Card>
      <RecurringForm
        action={createRecurringAction}
        symbol={ctx.symbol}
        currency={ctx.currency}
        accounts={accounts}
        categories={categories}
        submitLabel="Create"
        initial={{
          kind: "expense",
          description: "",
          amount: "",
          accountId: accounts[0].id,
          categoryId: "",
          frequency: "monthly",
          startOn: ctx.today,
        }}
      />
    </Card>
  );
}
