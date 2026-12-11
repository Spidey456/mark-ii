// Mini gráfico de tendencia para un indicador. Es un apoyo visual (aria-hidden): la cifra, el
// cambio y el gráfico grande ya dicen lo mismo con números.

import { useId } from "react";

export function Sparkline({
  values,
  color,
  className = "",
}: {
  values: number[];
  color: string;
  className?: string;
}) {
  const id = useId();
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (values.length < 2 || min === max) return <div className="h-5" />;
  const x = (i: number) => (i / (values.length - 1)) * 100;
  // Aire arriba y abajo para que el trazo no se corte.
  const y = (v: number) => 34 - ((v - min) / (max - min)) * 30;
  const line = values
    .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join("");
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.35} />
          <stop offset="1" stopColor={color} stopOpacity={0.04} />
        </linearGradient>
      </defs>
      <path d={`${line}L100 40L0 40Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
