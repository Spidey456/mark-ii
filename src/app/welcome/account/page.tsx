// Bienvenida, paso 2 de 3: la primera cuenta. Opcional.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountForm, Steps } from "@/components/welcome-steps";
import { SubmitButton } from "@/components/submit-button";
import { Card } from "@/components/ui";
import { currencySymbol } from "@/lib/format";
import { requireWelcomeUser } from "@/server/page";
import { createAccountStep, skipToCategories } from "../actions";

export const metadata: Metadata = { title: "Your first account" };

export default function WelcomeAccountPage() {
  return (
    <>
      <Steps current={2} />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Where do you keep your money?
        </h1>
        <p className="text-ink-2">
          Add one place to start — cash, a bank, a digital wallet. You can add
          more anytime.
        </p>
      </div>
      <Card>
        <Suspense fallback={<div className="h-96" />}>
          <Step />
        </Suspense>
      </Card>
      <form action={skipToCategories} className="-mt-2">
        <SubmitButton variant="ghost" pending="…">
          Skip for now
        </SubmitButton>
      </form>
    </>
  );
}

async function Step() {
  const { profile } = await requireWelcomeUser();
  if (!profile) redirect("/welcome"); // primero la moneda
  return (
    <AccountForm
      action={createAccountStep}
      currencySymbol={currencySymbol(profile.currency)}
    />
  );
}
