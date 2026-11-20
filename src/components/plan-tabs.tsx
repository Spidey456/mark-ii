// Pestañas de "Plan": presupuestos, metas y deudas. Son enlaces (cada una tiene su URL).

import Link from "next/link";

const TABS = [
  { href: "/budgets", label: "Budgets" },
  { href: "/goals", label: "Goals" },
  { href: "/debts", label: "Debts" },
] as const;

export function PlanTabs({
  active,
}: {
  active: (typeof TABS)[number]["href"];
}) {
  return (
    <nav
      aria-label="Plan"
      className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1"
    >
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === active ? "page" : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-xl text-[15px] font-semibold transition ${
            t.href === active
              ? "bg-raised text-ink shadow-sm ring-1 ring-border"
              : "text-muted hover:text-ink-2"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
