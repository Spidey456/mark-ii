// Marco de las pantallas con sesión. El grupo "(app)" no aparece en la URL.

import { Suspense } from "react";
import {
  AppHeader,
  AppHeaderFallback,
  BottomNav,
  BottomNavFallback,
} from "@/components/app-nav";
import { SavedToast } from "@/components/saved-toast";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      {/* La navegación lee la ruta actual: va en <Suspense> (Cache Components). */}
      <Suspense fallback={<AppHeaderFallback />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 md:pb-16">
        {children}
      </main>
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
      {/* useSearchParams necesita un <Suspense> (Cache Components). */}
      <Suspense>
        <SavedToast />
      </Suspense>
    </div>
  );
}
