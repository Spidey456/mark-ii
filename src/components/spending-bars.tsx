// "¿En qué se fue el dinero?": barras horizontales de mayor a menor, un solo color.
// La guía de visualización las prefiere al pastel: barras con la misma base se comparan mucho
// mejor que porciones de un círculo. El valor y el porcentaje van escritos al lado.

import { money, percent } from "@/lib/format";

export function SpendingBars({
  slices,
  currency,
}: {
  slices: {
    key: string;
    name: string;
    icon: string | null;
    total: string;
    share: number;
  }[];
  currency: string;
}) {
  const top = slices[0]?.share || 1;
  return (
    <ul className="flex flex-col gap-3">
      {slices.map((s) => (
        <li key={s.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              {s.icon && <span aria-hidden>{s.icon}</span>}
              {s.name}
            </span>
            <span className="figures shrink-0 text-ink-2">
              {money(s.total, currency)}{" "}
              <span className="text-muted">· {percent(s.share)}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${(s.share / top) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
