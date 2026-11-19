import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IconArrowLeft } from "@/components/icons";
import { Skeleton } from "@/components/skeleton";
import { Card } from "@/components/ui";
import { AccountForm } from "@/components/welcome-steps";
import { currencySymbol } from "@/lib/format";
import { requireReadyUser } from "@/server/page";
import { createAccountAction } from "../../actions";

export const metadata: Metadata = { title: "New account" };

export default function NewAccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <Link
        href="/"
        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-sm font-medium text-ink-2 hover:bg-surface-2"
      >
        <IconArrowLeft className="size-4" /> Home
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">New account</h1>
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
