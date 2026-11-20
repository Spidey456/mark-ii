import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BudgetForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import { Card, Notice, PageHeader } from "@/components/ui";
import { addDays } from "@/domain/dates";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listBudgets, monthlyBudgetFor } from "@/server/services/budgets";
import { listCategories } from "@/server/services/categories";
import { createBudgetAction } from "../actions";

export const metadata: Metadata = { title: "New budget" };

export default function NewBudgetPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader
        title="New budget"
        back={{ href: "/budgets", label: "Budgets" }}
      />
      <Suspense fallback={<Skeleton />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const ctx = await pageContext();
  const [categories, budgets] = await Promise.all([
    listCategories(db, ctx.userId),
    listBudgets(db, ctx.userId),
  ]);
  const monthly = monthlyBudgetFor(budgets, ctx.month);
  return (
    <>
      {monthly && (
        <Notice>
          You already have a monthly budget.{" "}
          <Link
            href={`/budgets/${monthly.id}`}
            className="font-semibold underline"
          >
            Edit it
          </Link>{" "}
          — or create one for specific dates below.
        </Notice>
      )}
      <Card>
        <BudgetForm
          action={createBudgetAction}
          symbol={ctx.symbol}
          categories={categories.filter((c) => c.kind === "expense")}
          submitLabel="Create budget"
          initial={{
            name: monthly ? "" : "Monthly budget",
            period: monthly ? "custom" : "monthly",
            startsOn: ctx.today,
            endsOn: addDays(ctx.today, 13),
            totalLimit: "",
            lines: [],
          }}
        />
      </Card>
    </>
  );
}
