// Bienvenida, paso 3 de 3: categorías. Opcional; nada viene marcado de antemano.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoriesStep, Steps } from "@/components/welcome-steps";
import { SubmitButton } from "@/components/submit-button";
import { Card } from "@/components/ui";
import { CATEGORY_SUGGESTIONS } from "@/lib/suggestions";
import { requireWelcomeUser } from "@/server/page";
import { finishWelcome, saveCategoriesStep } from "../actions";

export const metadata: Metadata = { title: "Your categories" };

export default function WelcomeCategoriesPage() {
  return (
    <>
      <Steps current={3} />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          How does your money move?
        </h1>
        <p className="text-ink-2">
          Tap the ones that fit your life. These are only ideas — rename or add
          more later.
        </p>
      </div>
      <Card>
        <Suspense fallback={<div className="h-96" />}>
          <Step />
        </Suspense>
      </Card>
      <form action={finishWelcome} className="-mt-2">
        <SubmitButton variant="ghost" pending="…">
          Skip — I&apos;ll set these up later
        </SubmitButton>
      </form>
    </>
  );
}

async function Step() {
  const { profile } = await requireWelcomeUser();
  if (!profile) redirect("/welcome");
  return (
    <CategoriesStep
      action={saveCategoriesStep}
      suggestions={CATEGORY_SUGGESTIONS}
    />
  );
}
