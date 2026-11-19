// Bienvenida, paso 1 de 3: nombre (opcional) y moneda.

import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileStep, Steps } from "@/components/welcome-steps";
import { Card } from "@/components/ui";
import { currencyOptions } from "@/lib/suggestions";
import { requireWelcomeUser } from "@/server/page";
import { saveProfileStep } from "./actions";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <>
      <Steps current={1} />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Let&apos;s set up your space
        </h1>
        <p className="text-ink-2">
          Two quick things and you&apos;re in. Everything else can wait.
        </p>
      </div>
      <Card>
        <Suspense fallback={<div className="h-72" />}>
          <Step />
        </Suspense>
      </Card>
    </>
  );
}

async function Step() {
  const { profile } = await requireWelcomeUser();
  return (
    <ProfileStep
      action={saveProfileStep}
      currencies={currencyOptions()}
      initial={{
        displayName: profile?.displayName ?? "",
        currency: profile?.currency ?? null,
        timezone: profile?.timezone ?? "UTC",
      }}
    />
  );
}
