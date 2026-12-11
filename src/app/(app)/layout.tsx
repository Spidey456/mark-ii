// Marco de las pantallas con sesión. El grupo "(app)" no aparece en la URL.

import { Suspense } from "react";
import {
  AppHeader,
  AppSidebar,
  AppSidebarFallback,
  BottomNav,
  BottomNavFallback,
} from "@/components/app-nav";
import { AppShell } from "@/components/app-shell";
import { SavedToast } from "@/components/saved-toast";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* La navegación lee la ruta actual: va en <Suspense> (Cache Components). */}
      <AppShell
        sidebar={
          <Suspense fallback={<AppSidebarFallback />}>
            <AppSidebar />
          </Suspense>
        }
        header={<AppHeader />}
        bottomNav={
          <Suspense fallback={<BottomNavFallback />}>
            <BottomNav />
          </Suspense>
        }
      >
        {children}
      </AppShell>
      {/* useSearchParams necesita un <Suspense> (Cache Components). */}
      <Suspense>
        <SavedToast />
      </Suspense>
    </>
  );
}
