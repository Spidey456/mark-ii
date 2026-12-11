// "¿En qué se fue el dinero?": barras horizontales de mayor a menor, un solo color.
// La guía de visualización las prefiere al pastel: barras con la misma base se comparan mucho
// mejor que porciones de un círculo. El valor y el porcentaje van escritos al lado.

import { money, percent } from "@/lib/format";
import { CategoryIcon } from "./category-icon";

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
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-1.5">
              <CategoryIcon icon={s.icon} className="size-4 text-accent" />
              <span className="truncate">{s.name}</span>
            </span>
            <span className="figures shrink-0 text-ink-2">
              {money(s.total, currency)}{" "}
              <span className="text-muted">· {percent(s.share)}</span>
            </span>
          </div>
          <div className="tube h-2 rounded-full">
            <div
              className="tube-fill h-full rounded-full bg-accent"
              style={{ width: `${(s.share / top) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
