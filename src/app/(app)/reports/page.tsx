// Reportes: por defecto el año actual; también un mes o un rango propio (?m, ?y, ?from&to).

import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportsScreen } from "@/components/screens/reports";
import { Skeleton } from "@/components/skeleton";
import { PageHeader } from "@/components/ui";
import { parsePeriod, type Period } from "@/domain/period";
import { flatParams } from "@/lib/view";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { getReport } from "@/server/services/insights";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage({ searchParams }: PageProps<"/reports">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reports" subtitle="How your money moves over time." />
      <Suspense fallback={<Skeleton />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Reports({
  searchParams,
}: Pick<PageProps<"/reports">, "searchParams">) {
  const ctx = await pageContext();
  const raw = flatParams(await searchParams);
  const chosen = raw.m || raw.y || (raw.from && raw.to);
  const period: Period = chosen
    ? parsePeriod(raw, ctx.month)
    : { kind: "year", year: Number(ctx.today.slice(0, 4)) };
  const data = await getReport(db, ctx.userId, period, ctx.today);
  return (
    <ReportsScreen
      period={period}
      currentMonth={ctx.month}
      currency={ctx.currency}
      data={data}
    />
  );
}
