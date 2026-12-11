// Indicador con su tendencia: se usa en el inicio y en los reportes.

import type { CSSProperties, ReactNode } from "react";
import { Sparkline } from "./sparkline";
import { Card } from "./ui";

export const KPI_VALUE =
  "figures leading-tight font-semibold tracking-tight whitespace-nowrap";

/** Tamaño de la cifra según su largo y el ancho de la tarjeta: un monto nunca se parte. */
export function kpiSize(value: string, max: string) {
  return {
    fontSize: `clamp(0.8125rem, ${(165 / Math.max(value.length, 1)).toFixed(2)}cqi, ${max})`,
  };
}

/** Un indicador del período: ícono, cifra, cambio y su tendencia. */
export function Kpi({
  label,
  value,
  hint,
  icon,
  color,
  values,
  info,
  className = "",
}: {
  label: string;
  value: string;
  hint: ReactNode;
  icon: ReactNode;
  color: string;
  values: number[];
  info?: ReactNode;
  className?: string;
}) {
  return (
    <Card
      tint={color}
      className={`@container flex min-w-0 flex-col overflow-hidden pb-0! ${className}`}
    >
      <span
        aria-hidden
        className="pane mb-3 grid size-9 place-items-center rounded-xl text-ink"
        style={{ "--tint": color } as CSSProperties}
      >
        {icon}
      </span>
      <p className="flex items-center gap-1 text-sm font-medium text-ink-2">
        {label}
        {info}
      </p>
      <p className={KPI_VALUE} style={kpiSize(value, "1.875rem")}>
        {value}
      </p>
      <p className="mt-1 mb-3 text-xs font-medium text-ink-2">{hint}</p>
      <Sparkline
        values={values}
        color={color}
        className="-mx-5 mt-auto h-12 w-[calc(100%+2.5rem)]"
      />
    </Card>
  );
}
