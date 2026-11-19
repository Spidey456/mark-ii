// Pantalla de inicio (solo presentación: recibe datos ya listos, no sabe de dónde vienen).
//
// Fase 1: muestra lo que ya existe — el balance de tus cuentas y una guía de primeros pasos.
// Nada de "próximamente": cada módulo aparecerá cuando funcione de verdad.

import Link from "next/link";
import { Decimal, sum } from "@/domain/money";
import type { AccountType } from "@/domain/types";
import { greeting, money } from "@/lib/format";
import {
  IconBank,
  IconCash,
  IconCheck,
  IconDots,
  IconPiggy,
  IconPlus,
  IconSparkles,
  IconWallet,
} from "../icons";
import { Card, EmptyState, LinkButton } from "../ui";

export interface HomeAccount {
  id: string;
  name: string;
  type: AccountType;
  balance: string;
}

const ACCOUNT_ICON: Record<AccountType, typeof IconBank> = {
  cash: IconCash,
  bank: IconBank,
  savings: IconPiggy,
  wallet: IconWallet,
  other: IconDots,
};

export function HomeScreen({
  displayName,
  currency,
  accounts,
  categoryCount,
}: {
  displayName: string | null;
  currency: string;
  accounts: HomeAccount[];
  categoryCount: number;
}) {
  const total = sum(accounts.map((a) => new Decimal(a.balance)));
  const steps = [
    { done: true, label: "Pick your currency" },
    {
      done: accounts.length > 0,
      label: "Add an account",
      href: "/accounts/new",
    },
    {
      done: categoryCount > 0,
      label: "Choose your categories",
      href: "/categories/new",
    },
  ];
  const pending = steps.filter((s) => !s.done).length;

  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-ink-2">{greeting(displayName)} 👋</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Your money, at a glance
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Cifra principal: una sola por pantalla. */}
        <Card className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink-2">Total balance</p>
            <p className="text-5xl font-semibold tracking-tight break-words">
              {money(total.toFixed(2), currency)}
            </p>
            <p className="text-sm text-muted">
              {accounts.length === 0
                ? "Add an account to see your balance."
                : `Across ${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}.`}
            </p>
          </div>

          {accounts.length === 0 ? (
            <EmptyState
              icon={<IconWallet className="size-6" />}
              title="No accounts yet"
              action={
                <LinkButton href="/accounts/new">
                  <IconPlus /> Add your first account
                </LinkButton>
              }
            >
              Accounts are where your money lives — cash, a bank, a digital
              wallet.
            </EmptyState>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {accounts.map((a) => {
                const Icon = ACCOUNT_ICON[a.type];
                return (
                  <li key={a.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
                      <Icon />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {a.name}
                    </span>
                    <span className="figures font-semibold">
                      {money(a.balance, currency)}
                    </span>
                  </li>
                );
              })}
              <li className="pt-3">
                <LinkButton
                  href="/accounts/new"
                  variant="ghost"
                  className="-ml-2 px-3"
                >
                  <IconPlus /> Add account
                </LinkButton>
              </li>
            </ul>
          )}
        </Card>

        {pending > 0 ? (
          <Card className="flex flex-col gap-4 self-start">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <IconSparkles />
              </span>
              <div>
                <h2 className="font-semibold">Getting started</h2>
                <p className="text-sm text-muted">
                  {pending} {pending === 1 ? "step" : "steps"} left · all
                  optional
                </p>
              </div>
            </div>
            <ol className="flex flex-col gap-2">
              {steps.map((s) => (
                <li key={s.label} className="flex items-center gap-3">
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full ${
                      s.done ? "bg-income text-surface" : "border-2 border-line"
                    }`}
                  >
                    {s.done && <IconCheck className="size-4" />}
                  </span>
                  {s.done || !s.href ? (
                    <span className={s.done ? "text-muted line-through" : ""}>
                      {s.label}
                    </span>
                  ) : (
                    <Link
                      href={s.href}
                      className="font-medium text-accent hover:underline"
                    >
                      {s.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        ) : (
          <Card className="flex flex-col gap-2 self-start">
            <h2 className="font-semibold">You&apos;re all set up ✨</h2>
            <p className="text-sm text-ink-2">
              Your space is ready. Tracking income and spending comes next.
            </p>
          </Card>
        )}
      </div>
    </>
  );
}
