import type { Metadata } from "next";
import { Suspense } from "react";
import { GoalForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import { Card, PageHeader } from "@/components/ui";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { accountOptions } from "@/server/services/accounts";
import { createGoalAction } from "../actions";

export const metadata: Metadata = { title: "New goal" };

export default function NewGoalPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader title="New goal" back={{ href: "/goals", label: "Goals" }} />
      <Card>
        <Suspense fallback={<Skeleton />}>
          <Form />
        </Suspense>
      </Card>
    </div>
  );
}

async function Form() {
  const ctx = await pageContext();
  const accounts = await accountOptions(db, ctx.userId);
  return (
    <GoalForm
      action={createGoalAction}
      symbol={ctx.symbol}
      accounts={accounts}
      submitLabel="Create goal"
      initial={{
        name: "",
        icon: "🎯",
        targetAmount: "",
        targetOn: "",
        accountId: "",
        description: "",
      }}
    />
  );
}
