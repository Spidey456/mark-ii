// Vista previa de pantallas con datos de EJEMPLO. Solo en desarrollo; en producción, 404.
// Sirve para revisar el diseño (capturas) sin sesión ni base de datos.
// Uso: /dev/preview?screen=home|home-empty|welcome-1|welcome-2|welcome-3|settings

import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { HomeScreen } from "@/components/screens/home";
import { ProfileSettingsForm } from "@/components/settings-form";
import { Card, Logo } from "@/components/ui";
import {
  AccountForm,
  CategoriesStep,
  ProfileStep,
  Steps,
} from "@/components/welcome-steps";
import { CATEGORY_SUGGESTIONS, currencyOptions } from "@/lib/suggestions";
import { updateProfileAction } from "../../(app)/actions";
import {
  createAccountStep,
  saveCategoriesStep,
  saveProfileStep,
} from "../../welcome/actions";

export default function PreviewPage({
  searchParams,
}: PageProps<"/dev/preview">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { screen } = await searchParams;

  const shell = (children: React.ReactNode) => (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:px-6">
        {children}
      </main>
    </div>
  );
  const welcome = (step: number, title: string, children: React.ReactNode) => (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 py-8">
      <div className="flex w-full max-w-lg flex-col gap-8">
        <Logo />
        <Steps current={step} />
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <Card>{children}</Card>
      </div>
    </div>
  );

  switch (screen) {
    case "home-empty":
      return shell(
        <HomeScreen
          displayName={null}
          currency="USD"
          accounts={[]}
          categoryCount={0}
        />,
      );
    case "welcome-1":
      return welcome(
        1,
        "Let's set up your space",
        <ProfileStep
          action={saveProfileStep}
          currencies={currencyOptions()}
          initial={{ displayName: "", currency: null, timezone: "UTC" }}
        />,
      );
    case "welcome-2":
      return welcome(
        2,
        "Where do you keep your money?",
        <AccountForm action={createAccountStep} currencySymbol="$" />,
      );
    case "welcome-3":
      return welcome(
        3,
        "How does your money move?",
        <CategoriesStep
          action={saveCategoriesStep}
          suggestions={CATEGORY_SUGGESTIONS}
        />,
      );
    case "settings":
      return shell(
        <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <Card>
            <ProfileSettingsForm
              action={updateProfileAction}
              initial={{
                displayName: "Alex",
                currency: "USD",
                timezone: "America/Managua",
              }}
              currencies={currencyOptions()}
              timeZones={Intl.supportedValuesOf("timeZone")}
              currencyLocked
            />
          </Card>
        </div>,
      );
    default:
      return shell(
        <HomeScreen
          displayName="Alex"
          currency="USD"
          categoryCount={0}
          accounts={[
            { id: "1", name: "Main bank", type: "bank", balance: "2480.35" },
            { id: "2", name: "Wallet cash", type: "cash", balance: "64.00" },
            {
              id: "3",
              name: "Emergency savings",
              type: "savings",
              balance: "1200.00",
            },
          ]}
        />,
      );
  }
}
