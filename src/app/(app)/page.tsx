// Inicio (panel). Patrón de todas las páginas (Next 16 + Cache Components, igual que Mark I):
// la función exportada solo pone <Suspense>; adentro, un contenedor async verifica la
// sesión y pide datos a los servicios; la presentación (components/screens) solo dibuja.

import { Suspense } from "react";
import { HomeScreen } from "@/components/screens/home";
import { Skeleton } from "@/components/skeleton";
import { parsePeriod } from "@/domain/period";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listCategories } from "@/server/services/categories";
import { getDashboard } from "@/server/services/insights";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Home searchParams={searchParams} />
    </Suspense>
  );
}

async function Home({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const ctx = await pageContext();
  const period = parsePeriod(await searchParams, ctx.month);
  const [data, categories] = await Promise.all([
    getDashboard(db, ctx.userId, period, ctx.today),
    listCategories(db, ctx.userId),
  ]);
  return (
    <HomeScreen
      displayName={ctx.profile.displayName}
      currency={ctx.currency}
      period={period}
      currentMonth={ctx.month}
      today={ctx.today}
      data={data}
      hasCategories={categories.length > 0}
    />
  );
}
