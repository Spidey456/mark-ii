import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  IconChevronRight,
  IconLogOut,
  IconRepeat,
  IconTag,
  IconWallet,
} from "@/components/icons";
import { ProfileSettingsForm } from "@/components/settings-form";
import { Skeleton } from "@/components/skeleton";
import { AppearancePicker } from "@/components/appearance-picker";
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
      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="font-semibold">Appearance</h2>
          <p className="text-sm text-muted">
            Auto follows your phone or computer. Saved on this device.
          </p>
        </div>
        <AppearancePicker />
      </Card>
      <Card className="flex flex-col gap-1">
        <h2 className="mb-1 font-semibold">Your setup</h2>
        {[
          {
            href: "/accounts",
            label: "Accounts",
            hint: "Where your money lives",
            Icon: IconWallet,
          },
          {
            href: "/categories",
            label: "Categories",
            hint: "How you group income and spending",
            Icon: IconTag,
          },
          {
            href: "/recurring",
            label: "Recurring",
            hint: "Bills, subscriptions, salary",
            Icon: IconRepeat,
          },
        ].map(({ href, label, hint, Icon }) => (
          <Link
            key={href}
            href={href}
            className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-surface-2"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
              <Icon />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{label}</span>
              <span className="truncate text-sm text-muted">{hint}</span>
            </span>
            <IconChevronRight className="size-5 text-muted" />
          </Link>
        ))}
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
