// Historial: todos los movimientos, por período, con filtros y búsqueda.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityFilters } from "@/components/activity-filters";
import { IconList, IconPlus, IconRepeat } from "@/components/icons";
import { PeriodPicker } from "@/components/period-picker";
import { Skeleton } from "@/components/skeleton";
import { TransactionList } from "@/components/transaction-list";
import { Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { parsePeriod, periodBounds, periodParams } from "@/domain/period";
import type { TransactionKind } from "@/domain/types";
import { money } from "@/lib/format";
import { id as uuid } from "@/lib/validation";
import { flatParams, href } from "@/lib/view";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listAccounts } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";
import { listTransactions } from "@/server/services/transactions";

export const metadata: Metadata = { title: "Activity" };

const KINDS: TransactionKind[] = ["income", "expense", "transfer"];

export default function ActivityPage({ searchParams }: PageProps<"/activity">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Activity"
        action={
          <LinkButton
            href="/recurring"
            variant="secondary"
            className="min-h-10 px-4 text-sm"
          >
            <IconRepeat className="size-4" /> Recurring
          </LinkButton>
        }
      />
      <Suspense fallback={<Skeleton />}>
        <Activity searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Activity({
  searchParams,
}: Pick<PageProps<"/activity">, "searchParams">) {
  const ctx = await pageContext();
  const raw = flatParams(await searchParams);
  const period = parsePeriod(raw, ctx.month);
  const { from, to } = periodBounds(period);

  // Filtros de la URL: lo inválido se ignora (un enlace viejo nunca rompe la pantalla).
  const kind = KINDS.find((k) => k === raw.kind);
  const accountId = uuid.safeParse(raw.account).success
    ? raw.account
    : undefined;
  const categoryId =
    raw.category === "none" || uuid.safeParse(raw.category).success
      ? raw.category
      : undefined;
  const q = raw.q?.trim().slice(0, 60) || undefined;
  const limit = Math.min(500, Math.max(50, Number(raw.limit) || 50));

  const [page, accounts, categories] = await Promise.all([
    listTransactions(db, ctx.userId, {
      from,
      to,
      kind,
      accountId,
      categoryId,
      q,
      limit,
    }),
    listAccounts(db, ctx.userId, { includeArchived: true }),
    listCategories(db, ctx.userId, { includeArchived: true }),
  ]);

  const filters = {
    ...periodParams(period),
    ...(kind ? { kind } : {}),
    ...(accountId ? { account: accountId } : {}),
    ...(categoryId ? { category: categoryId } : {}),
    ...(q ? { q } : {}),
  };
  const back = href("/activity", filters);
  const filtered = Boolean(kind || accountId || categoryId || q);
  const { totals } = page;

  return (
    <>
      <PeriodPicker
        period={period}
        basePath="/activity"
        currentMonth={ctx.month}
        extra={Object.fromEntries(
          Object.entries(filters).filter(
            ([k]) => !["m", "y", "from", "to"].includes(k),
          ),
        )}
      />
      <ActivityFilters
        params={filters}
        accounts={accounts}
        categories={categories}
      />

      <Card className="flex flex-col gap-4">
        <dl className="figures grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-muted">In</dt>
            <dd className="text-lg font-semibold text-income">
              +{money(totals.income, ctx.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Out</dt>
            <dd className="text-lg font-semibold">
              −{money(totals.expenses, ctx.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">
              {totals.count} {totals.count === 1 ? "item" : "items"}
            </dt>
            <dd className="text-lg font-semibold text-ink-2">
              {totals.transfers !== "0.00"
                ? `${money(totals.transfers, ctx.currency)} moved`
                : "—"}
            </dd>
          </div>
        </dl>

        {page.items.length > 0 ? (
          <TransactionList
            items={page.items}
            currency={ctx.currency}
            today={ctx.today}
            back={back}
          />
        ) : (
          <EmptyState
            icon={<IconList className="size-6" />}
            title={filtered ? "No matches" : "Nothing in this period"}
            action={
              filtered ? (
                <LinkButton
                  href={href("/activity", periodParams(period))}
                  variant="secondary"
                >
                  Clear filters
                </LinkButton>
              ) : accounts.some((a) => !a.archived) ? (
                <LinkButton href={href("/add", { back })}>
                  <IconPlus /> Add a transaction
                </LinkButton>
              ) : (
                <LinkButton href="/accounts/new">
                  <IconPlus /> Add an account
                </LinkButton>
              )
            }
          >
            {filtered
              ? "Try another filter or search."
              : "Income, expenses and transfers you log will show up here."}
          </EmptyState>
        )}

        {page.hasMore && (
          <Link
            href={href("/activity", { ...filters, limit: String(limit + 50) })}
            scroll={false}
            className="self-center rounded-full px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft"
          >
            Show more
          </Link>
        )}
      </Card>
    </>
  );
}
