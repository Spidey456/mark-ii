import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/skeleton";
import { Card, PageHeader } from "@/components/ui";
import { AccountForm } from "@/components/welcome-steps";
import { requireReadyUser } from "@/server/page";
import { currencySymbol } from "@/lib/format";
import { createAccountAction } from "../../actions";

export const metadata: Metadata = { title: "New account" };

export default function NewAccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <PageHeader
        title="New account"
        back={{ href: "/accounts", label: "Accounts" }}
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
  const { profile } = await requireReadyUser();
  return (
    <AccountForm
      action={createAccountAction}
      currencySymbol={currencySymbol(profile.currency)}
    />
  );
}
