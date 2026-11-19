// Marco de las pantallas con sesión. El grupo "(app)" no aparece en la URL.

import { AppHeader } from "@/components/app-header";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:px-6">
        {children}
      </main>
    </div>
  );
}
