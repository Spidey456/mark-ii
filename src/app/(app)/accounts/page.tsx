// Cuentas: dónde está el dinero. Saldo actual de cada una (calculado del libro contable).

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IconPlus, IconWallet } from "@/components/icons";
import { ACCOUNT_ICON } from "@/components/screens/home";
import { Skeleton } from "@/components/skeleton";
import {
  Card,
  Disclosure,
  EmptyState,
  LinkButton,
  PageHeader,
} from "@/components/ui";
import { Decimal, sum } from "@/domain/money";
import { money } from "@/lib/format";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listAccounts, type AccountDTO } from "@/server/services/accounts";

export const metadata: Metadata = { title: "Accounts" };

export default function AccountsPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        title="Accounts"
        back={{ href: "/", label: "Home" }}
        action={
          <LinkButton href="/accounts/new" className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> New account
          </LinkButton>
        }
      />
      <Suspense fallback={<Skeleton />}>
        <Accounts />
      </Suspense>
    </div>
  );
}

function Rows({
  accounts,
  currency,
}: {
  accounts: AccountDTO[];
  currency: string;
}) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {accounts.map((a) => {
        const Icon = ACCOUNT_ICON[a.type];
        return (
          <li key={a.id}>
            <Link
              href={`/accounts/${a.id}`}
              className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-3 hover:bg-surface-2"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
                <Icon />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{a.name}</span>
                {a.description && (
                  <span className="truncate text-sm text-muted">
                    {a.description}
                  </span>
                )}
              </span>
              <span
                className={`figures font-semibold ${a.balance.startsWith("-") ? "text-expense" : ""}`}
              >
                {money(a.balance, currency)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function Accounts() {
  const ctx = await pageContext();
  const all = await listAccounts(db, ctx.userId, { includeArchived: true });
  const active = all.filter((a) => !a.archived);
  const archived = all.filter((a) => a.archived);
  if (all.length === 0) {
    return (
      <EmptyState
        icon={<IconWallet className="size-6" />}
        title="No accounts yet"
        action={
          <LinkButton href="/accounts/new">
            <IconPlus /> Add your first account
          </LinkButton>
        }
      >
        Cash, a bank account, a digital wallet — add each place you keep money.
      </EmptyState>
    );
  }
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-medium text-ink-2">
            Total balance · today
          </p>
          <p className="figures text-4xl font-semibold tracking-tight">
            {money(
              sum(active.map((a) => new Decimal(a.balance))).toFixed(2),
              ctx.currency,
            )}
          </p>
        </div>
        <Rows accounts={active} currency={ctx.currency} />
      </Card>
      {archived.length > 0 && (
        <Disclosure summary={`Archived (${archived.length})`}>
          <p className="mb-2 text-sm text-muted">
            Archived accounts keep their history but don&apos;t count toward
            your balance.
          </p>
          <Rows accounts={archived} currency={ctx.currency} />
        </Disclosure>
      )}
    </>
  );
}
