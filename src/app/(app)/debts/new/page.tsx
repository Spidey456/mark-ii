import type { Metadata } from "next";
import { Suspense } from "react";
import { DebtForm } from "@/components/plan-forms";
import { Skeleton } from "@/components/skeleton";
import { Card, PageHeader } from "@/components/ui";
import { pageContext } from "@/server/page";
import { createDebtAction } from "../actions";

export const metadata: Metadata = { title: "Add debt" };

export default function NewDebtPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <PageHeader
        title="Add a debt"
        back={{ href: "/debts", label: "Debts" }}
      />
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
  return (
    <DebtForm
      action={createDebtAction}
      symbol={ctx.symbol}
      submitLabel="Add debt"
      initial={{
        name: "",
        type: "credit_card",
        originalAmount: "",
        openingBalance: "",
        openedOn: ctx.today,
        interestRate: "",
        paymentFrequency: "",
        dueOn: "",
        minimumPayment: "",
        notes: "",
      }}
    />
  );
}
