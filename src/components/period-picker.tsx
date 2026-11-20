"use client";
// Navegación por período: flechas (anterior/siguiente), y Mes · Año · Rango.
// Cambiar de período es NAVEGAR a otra URL: no modifica datos, el botón "atrás" lo deshace y
// la vista se puede recargar o compartir. Los filtros de la pantalla (`extra`) se conservan.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { periodBounds, shiftPeriod, type Period } from "@/domain/period";
import type { Month } from "@/domain/types";
import { periodLabel } from "@/lib/format";
import { href, periodHref } from "@/lib/view";
import { IconCalendar, IconChevronLeft, IconChevronRight } from "./icons";
import { buttonClasses, inputClasses } from "./ui";

export function PeriodPicker({
  period,
  basePath,
  currentMonth,
  extra = {},
  modes = ["month", "year", "range"],
}: {
  period: Period;
  basePath: string;
  currentMonth: Month;
  extra?: Record<string, string>;
  modes?: Period["kind"][];
}) {
  const router = useRouter();
  const bounds = periodBounds(period);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(bounds.from);
  const [to, setTo] = useState(bounds.to);
  const go = (p: Period) => periodHref(basePath, p, extra);
  const arrow =
    "grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2";

  const modeHref: Record<Period["kind"], string> = {
    month: go({
      kind: "month",
      month: period.kind === "month" ? period.month : currentMonth,
    }),
    year: go({
      kind: "year",
      year: Number(
        (period.kind === "year" ? String(period.year) : bounds.to).slice(0, 4),
      ),
    }),
    range: "#",
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="-ml-3 flex min-w-0 items-center">
          <Link
            href={go(shiftPeriod(period, -1))}
            aria-label="Previous period"
            className={arrow}
          >
            <IconChevronLeft />
          </Link>
          <h2 className="truncate text-lg font-semibold">
            {periodLabel(period)}
          </h2>
          <Link
            href={go(shiftPeriod(period, 1))}
            aria-label="Next period"
            className={arrow}
          >
            <IconChevronRight />
          </Link>
        </div>
        <div
          role="group"
          aria-label="Period type"
          className="flex rounded-full bg-surface-2 p-1 text-sm"
        >
          {modes.map((m) =>
            m === "range" ? (
              <button
                key={m}
                type="button"
                aria-pressed={period.kind === "range" || open}
                onClick={() => setOpen((o) => !o)}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3 font-medium ${
                  period.kind === "range" || open
                    ? "bg-raised text-ink shadow-sm ring-1 ring-border"
                    : "text-muted"
                }`}
              >
                <IconCalendar className="size-4" /> Custom
              </button>
            ) : (
              <Link
                key={m}
                href={modeHref[m]}
                aria-current={period.kind === m ? "true" : undefined}
                className={`inline-flex min-h-9 items-center rounded-full px-3 font-medium ${
                  period.kind === m
                    ? "bg-raised text-ink shadow-sm ring-1 ring-border"
                    : "text-muted"
                }`}
              >
                {m === "month" ? "Month" : "Year"}
              </Link>
            ),
          )}
        </div>
      </div>
      {open && (
        <form
          className="flex flex-wrap items-end gap-2 rounded-card border border-border bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (from && to && from <= to) {
              setOpen(false);
              router.push(href(basePath, { ...extra, from, to }));
            }
          }}
        >
          <label className="flex min-w-36 flex-1 flex-col gap-1 text-sm font-medium text-ink-2">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={inputClasses}
              required
            />
          </label>
          <label className="flex min-w-36 flex-1 flex-col gap-1 text-sm font-medium text-ink-2">
            To
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className={inputClasses}
              required
            />
          </label>
          <button type="submit" className={buttonClasses("primary")}>
            Apply
          </button>
        </form>
      )}
    </div>
  );
}
