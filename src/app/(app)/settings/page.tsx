import type { Metadata } from "next";
import { Suspense } from "react";
import { IconLogOut } from "@/components/icons";
import { ProfileSettingsForm } from "@/components/settings-form";
import { Skeleton } from "@/components/skeleton";
import { SubmitButton } from "@/components/submit-button";
import { Card } from "@/components/ui";
import { currencyOptions } from "@/lib/suggestions";
import { db } from "@/server/db";
import { requireReadyUser } from "@/server/page";
import { countAccounts } from "@/server/services/accounts";
import { signOut } from "../../(auth)/actions";
import { updateProfileAction } from "../actions";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <Suspense fallback={<Skeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const { user, profile } = await requireReadyUser();
  const accountCount = await countAccounts(db, user.id);
  return (
    <>
      <Card className="flex flex-col gap-5">
        <h2 className="font-semibold">Profile</h2>
        <ProfileSettingsForm
          action={updateProfileAction}
          initial={{
            displayName: profile.displayName ?? "",
            currency: profile.currency,
            timezone: profile.timezone,
          }}
          currencies={currencyOptions()}
          timeZones={Intl.supportedValuesOf("timeZone")}
          currencyLocked={accountCount > 0}
        />
      </Card>
      <Card className="flex flex-col gap-4">
        <div>
          <h2 className="font-semibold">Account</h2>
          <p className="text-sm text-ink-2">
            Signed in as{" "}
            <span className="font-medium text-ink">{user.email}</span>
          </p>
        </div>
        <form action={signOut}>
          <SubmitButton variant="secondary" full={false} pending="Signing out…">
            <IconLogOut /> Sign out
          </SubmitButton>
        </form>
      </Card>
    </>
  );
}
