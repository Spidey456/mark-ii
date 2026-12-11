"use client";
// Navegación principal. Celular: barra inferior para el pulgar con el botón "+" al centro
// (igual que Mark I). Computadora: barra lateral con todos los destinos.
// Es de cliente porque necesita saber en qué ruta estás (usePathname).

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconChart,
  IconHome,
  IconList,
  IconPlus,
  IconRepeat,
  IconSettings,
  IconTag,
  IconTarget,
  IconWallet,
} from "./icons";
import { buttonClasses, Logo } from "./ui";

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

const starts =
  (...prefixes: string[]) =>
  (p: string) =>
    prefixes.some((x) => p.startsWith(x));

// Barra lateral (computadora). "Plan" es un grupo: sus tres pantallas van debajo.
const SIDE_MAIN = [
  TABS[0],
  { ...TABS[1], match: starts("/activity", "/transactions") },
];
const SIDE_PLAN = [
  { href: "/budgets", label: "Budgets", match: starts("/budgets") },
  { href: "/goals", label: "Goals", match: starts("/goals") },
  { href: "/debts", label: "Debts", match: starts("/debts") },
];
const SIDE_MORE = [
  {
    href: "/accounts",
    label: "Accounts",
    Icon: IconWallet,
    match: starts("/accounts"),
  },
  {
    href: "/categories",
    label: "Categories",
    Icon: IconTag,
    match: starts("/categories"),
  },
  {
    href: "/recurring",
    label: "Recurring",
    Icon: IconRepeat,
    match: starts("/recurring"),
  },
  {
    href: "/settings",
    label: "Settings",
    Icon: IconSettings,
    match: starts("/settings"),
  },
];

/**
 * Next 16 (Cache Components): la ruta actual solo se conoce al pedir la página, así que los
 * componentes que la leen van dentro de <Suspense>. Mientras llega, se dibuja la MISMA barra
 * sin resaltar el destino (path = null): nada salta de lugar.
 */
export function AppSidebar() {
  return <SidebarView path={usePathname()} />;
}

export function AppSidebarFallback({ path = null }: { path?: string | null }) {
  return <SidebarView path={path} />;
}

interface SideItem {
  href: string;
  label: string;
  /** Sin ícono = subpantalla: va con sangría. */
  Icon?: typeof IconHome;
  match: (p: string) => boolean;
}

function SideLink({ item, path }: { item: SideItem; path: string }) {
  const { href, label, Icon } = item;
  const active = item.match(path);
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-10 items-center gap-3 rounded-2xl pr-3 text-[15px] transition active:scale-[0.98] ${
          Icon ? "pl-3" : "pl-11"
        } ${
          active
            ? "pane font-semibold text-ink"
            : "font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
        }`}
      >
        {Icon && (
          <Icon className={`size-5 shrink-0 ${active ? "text-accent" : ""}`} />
        )}
        {label}
      </Link>
    </li>
  );
}

function SidebarView({ path: current }: { path: string | null }) {
  const path = current ?? "";
  const link = (item: SideItem) => (
    <SideLink key={item.href} item={item} path={path} />
  );
  return (
    <div className="hidden rounded-l-[2rem] border-r border-(--glass-edge) bg-(--glass-side) lg:block">
      <div className="sticky top-0 flex max-h-dvh flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-7">
        <Link href="/" aria-label="Home" className="self-start px-2">
          <Logo />
        </Link>
        <Link
          href="/add"
          className={`${buttonClasses("primary", true)} shrink-0`}
        >
          <IconPlus className="size-5" /> Add
        </Link>
        <nav aria-label="Sections" className="flex flex-col gap-4">
          <ul className="flex flex-col gap-0.5">
            {SIDE_MAIN.map(link)}
            <li>
              <p
                id="side-plan"
                className="flex min-h-10 items-center gap-3 px-3 text-[15px] font-medium text-ink-2"
              >
                <IconTarget className="size-5 shrink-0" /> Plan
              </p>
              <ul aria-labelledby="side-plan" className="flex flex-col gap-0.5">
                {SIDE_PLAN.map(link)}
              </ul>
            </li>
            {link(TABS[3])}
          </ul>
          <ul className="flex flex-col gap-0.5 border-t border-line pt-4">
            {SIDE_MORE.map(link)}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** Barra de arriba (solo celular y tableta). */
export function AppHeader() {
  return (
    <header className="glass-bar sticky top-0 z-20 border-b border-(--glass-edge) pt-[env(safe-area-inset-top)] lg:hidden">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className="-mr-2 grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 active:scale-95"
        >
          <IconSettings className="size-[22px]" />
        </Link>
      </div>
    </header>
  );
}

export function BottomNav() {
  return <BottomNavView path={usePathname()} />;
}

export function BottomNavFallback({ path = null }: { path?: string | null }) {
  return <BottomNavView path={path} />;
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
          match(path) ? "pane" : ""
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
      className="glass-bar fixed inset-x-0 bottom-0 z-20 border-t border-(--glass-edge) pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-center px-2">
        {TABS.slice(0, 2).map(tab)}
        <Link
          href="/add"
          aria-label="Add a transaction"
          className="gem mx-1 -mt-6 grid size-14 shrink-0 place-items-center rounded-full transition active:scale-95"
        >
          <IconPlus className="size-7" />
        </Link>
        {TABS.slice(2).map(tab)}
      </div>
    </nav>
  );
}
