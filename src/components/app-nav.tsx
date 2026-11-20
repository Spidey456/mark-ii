"use client";
// Navegación principal. Celular: barra inferior para el pulgar con el botón "+" al centro
// (igual que Mark I). Computadora: los mismos destinos en la barra superior.
// Es de cliente porque necesita saber en qué ruta estás (usePathname).

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconChart,
  IconHome,
  IconList,
  IconPlus,
  IconSettings,
  IconTarget,
} from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./ui";

const TABS = [
  { href: "/", label: "Home", Icon: IconHome, match: (p: string) => p === "/" },
  {
    href: "/activity",
    label: "Activity",
    Icon: IconList,
    match: (p: string) =>
      p.startsWith("/activity") ||
      p.startsWith("/transactions") ||
      p.startsWith("/recurring"),
  },
  {
    href: "/budgets",
    label: "Plan",
    Icon: IconTarget,
    match: (p: string) =>
      p.startsWith("/budgets") ||
      p.startsWith("/goals") ||
      p.startsWith("/debts"),
  },
  {
    href: "/reports",
    label: "Reports",
    Icon: IconChart,
    match: (p: string) => p.startsWith("/reports"),
  },
];

/**
 * Next 16 (Cache Components): la ruta actual solo se conoce al pedir la página, así que los
 * componentes que la leen van dentro de <Suspense>. Mientras llega, se dibuja la MISMA barra
 * sin resaltar la pestaña (path = null): nada salta de lugar.
 */
export function AppHeader() {
  return <HeaderView path={usePathname()} />;
}

export function AppHeaderFallback() {
  return <HeaderView path={null} />;
}

function HeaderView({ path: current }: { path: string | null }) {
  const path = current ?? "";
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <nav
          aria-label="Sections"
          className="hidden items-center gap-1 md:flex"
        >
          {TABS.map(({ href, label, match }) => (
            <Link
              key={href}
              href={href}
              aria-current={match(path) ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium transition ${
                match(path)
                  ? "bg-raised text-ink shadow-sm ring-1 ring-border"
                  : "text-ink-2 hover:bg-surface-2"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link
            href="/add"
            className="hidden min-h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink shadow-sm hover:brightness-105 md:inline-flex"
          >
            <IconPlus className="size-4" /> Add
          </Link>
          <ThemeToggle />
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={path.startsWith("/settings") ? "page" : undefined}
            className="grid size-11 place-items-center rounded-full text-ink-2 hover:bg-surface-2"
          >
            <IconSettings className="size-[22px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  return <BottomNavView path={usePathname()} />;
}

export function BottomNavFallback() {
  return <BottomNavView path={null} />;
}

function BottomNavView({ path: current }: { path: string | null }) {
  const path = current ?? "";
  if (path === "/add") return null; // el formulario ocupa la pantalla
  const tab = ({ href, label, Icon, match }: (typeof TABS)[number]) => (
    <Link
      key={href}
      href={href}
      aria-current={match(path) ? "page" : undefined}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
        match(path) ? "text-accent" : "text-muted"
      }`}
    >
      <span
        aria-hidden
        className={`grid h-7 w-14 place-items-center rounded-full transition ${
          match(path) ? "bg-accent-soft" : ""
        }`}
      >
        <Icon className="size-6" />
      </span>
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center px-2">
        {TABS.slice(0, 2).map(tab)}
        <Link
          href="/add"
          aria-label="Add a transaction"
          className="mx-1 -mt-6 grid size-14 shrink-0 place-items-center rounded-full bg-accent text-accent-ink shadow-lg ring-4 ring-bg"
        >
          <IconPlus className="size-7" />
        </Link>
        {TABS.slice(2).map(tab)}
      </div>
    </nav>
  );
}
