"use client";
// Filtros del historial: tipo, cuenta, categoría y búsqueda. Cada cambio NAVEGA (la URL guarda
// los filtros), así el servidor trae solo lo pedido y "atrás" deshace el último filtro.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { href } from "@/lib/view";
import { IconSearch } from "./icons";
import { inputClasses } from "./ui";

export function ActivityFilters({
  params,
  accounts,
  categories,
}: {
  /** Los parámetros actuales (período incluido), para conservarlos. */
  params: Record<string, string>;
  accounts: { id: string; name: string }[];
  categories: {
    id: string;
    kind: "income" | "expense";
    name: string;
    icon: string | null;
  }[];
}) {
  const router = useRouter();
  const path = usePathname();
  const [q, setQ] = useState(params.q ?? "");
  const first = useRef(true);

  const go = (patch: Record<string, string | undefined>) => {
    // Cambiar un filtro vuelve a la primera página de resultados.
    const next = { ...params, ...patch, limit: undefined };
    router.push(href(path, next), { scroll: false });
  };

  // La búsqueda espera a que dejes de escribir (no navega en cada letra).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => go({ q: q.trim() || undefined }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al texto
  }, [q]);

  const kind = params.kind ?? "";
  const kinds = [
    { value: "", label: "All" },
    { value: "expense", label: "Expenses" },
    { value: "income", label: "Income" },
    { value: "transfer", label: "Transfers" },
  ];
  const visibleCategories = categories.filter((c) => !kind || kind === c.kind);

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Type"
        className="flex gap-1 overflow-x-auto rounded-full bg-surface-2 p-1 text-sm"
      >
        {kinds.map((k) => (
          <button
            key={k.value}
            type="button"
            aria-pressed={kind === k.value}
            onClick={() =>
              go({ kind: k.value || undefined, category: undefined })
            }
            className={`inline-flex min-h-9 flex-1 items-center justify-center rounded-full px-3 font-medium whitespace-nowrap ${
              kind === k.value
                ? "bg-raised text-ink shadow-sm ring-1 ring-border"
                : "text-muted"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.2fr]">
        <select
          aria-label="Account"
          value={params.account ?? ""}
          onChange={(e) => go({ account: e.target.value || undefined })}
          className={inputClasses}
        >
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Category"
          value={params.category ?? ""}
          onChange={(e) => go({ category: e.target.value || undefined })}
          disabled={kind === "transfer"}
          className={inputClasses}
        >
          <option value="">All categories</option>
          <option value="none">Uncategorized</option>
          {visibleCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon ? `${c.icon} ` : ""}
              {c.name}
            </option>
          ))}
        </select>
        <label className="relative">
          <span className="sr-only">Search</span>
          <IconSearch className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search descriptions, notes…"
            maxLength={60}
            className={`${inputClasses} pl-11`}
          />
        </label>
      </div>
    </div>
  );
}
