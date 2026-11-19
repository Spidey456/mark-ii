// Barra superior de la app. En la Fase 1 hay dos destinos (inicio y ajustes); la navegación
// crecerá con cada módulo en lugar de mostrar secciones vacías.

import Link from "next/link";
import { IconSettings } from "./icons";
import { Logo } from "./ui";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className="grid size-11 place-items-center rounded-full text-ink-2 hover:bg-surface-2"
        >
          <IconSettings className="size-[22px]" />
        </Link>
      </div>
    </header>
  );
}
