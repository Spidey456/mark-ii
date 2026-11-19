// Inicio. Patrón de todas las páginas (Next 16 + Cache Components, igual que Mark I):
// la función exportada solo pone <Suspense>; adentro, un contenedor async verifica la
// sesión y pide datos a los servicios; la presentación (components/screens) solo dibuja.

import { Suspense } from "react";
import { HomeScreen } from "@/components/screens/home";
import { Skeleton } from "@/components/skeleton";
import { db } from "@/server/db";
import { requireReadyUser } from "@/server/page";
import { listAccounts } from "@/server/services/accounts";
import { listCategories } from "@/server/services/categories";

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const { user, profile } = await requireReadyUser();
  const [accounts, categories] = await Promise.all([
    listAccounts(db, user.id),
    listCategories(db, user.id),
  ]);
  return (
    <HomeScreen
      displayName={profile.displayName}
      currency={profile.currency}
      accounts={accounts}
      categoryCount={categories.length}
    />
  );
}
