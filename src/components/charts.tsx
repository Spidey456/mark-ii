"use client";
// Gráficos (Recharts dibuja en el navegador: mide el ancho y responde al toque).
// Decisiones de la guía de visualización (igual que Mark I):
//   • Colores de serie validados para daltonismo (--series-in / --series-out); el verde y el
//     rojo del texto NO se usan juntos en un gráfico.
//   • Leyenda siempre visible: el color nunca es la única pista.
//   • Una línea vertical marca el mes mirado; tocar un mes lleva a él.
//   • "View as table": los mismos números para quien prefiera leerlos.
//   • Un solo eje: nunca dos escalas en el mismo gráfico.

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Month } from "@/domain/types";
import { compactMoney, money, monthLabel, monthShort } from "@/lib/format";
import { periodHref } from "@/lib/view";

const AXIS = { fill: "var(--muted)", fontSize: 12 };

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {items.map((s) => (
        <li key={s.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-sm"
            style={{ background: s.color }}
          />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function TableToggle({
  table,
  onToggle,
}: {
  table: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="self-start text-sm text-ink-2 underline underline-offset-4"
    >
      {table ? "View as chart" : "View as table"}
    </button>
  );
}

function Tip({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; color: string }[];
}) {
  return (
    <div className="glass rounded-xl px-3 py-2 text-sm shadow-lg [--glass-card:var(--surface)]! [--glass-low:var(--surface)]!">
      <p className="mb-1 text-xs text-ink-2">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2">
          <span
            aria-hidden
            className="h-0.5 w-3 rounded"
            style={{ background: r.color }}
          />
          <span className="figures font-semibold">{r.value}</span>
          <span className="text-xs text-muted">{r.label}</span>
        </p>
      ))}
    </div>
  );
}

export interface TrendPoint {
  month: Month;
  income: string;
  expenses: string;
}

const TREND = [
  { key: "income", label: "Income", color: "var(--series-in)" },
  { key: "expenses", label: "Expenses", color: "var(--series-out)" },
] as const;

/** Ingresos vs. gastos por mes (dos líneas con área). */
export function TrendChart({
  data,
  currency,
  selected,
  basePath = "/",
}: {
  data: TrendPoint[];
  currency: string;
  selected?: Month;
  basePath?: string;
}) {
  const router = useRouter();
  const gradient = useId();
  const [table, setTable] = useState(false);
  const go = (month: Month) =>
    router.push(periodHref(basePath, { kind: "month", month }));
  // Recharts dibuja con números; los textos exactos (Decimal) se usan para mostrar.
  const rows = data.map((d) => ({
    ...d,
    nIncome: Number(d.income),
    nExpenses: Number(d.expenses),
  }));

  return (
    <div className="flex flex-col gap-3">
      <Legend items={TREND.map((s) => ({ label: s.label, color: s.color }))} />
      {table ? (
        <table className="figures w-full text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 text-left font-normal">Month</th>
              {TREND.map((s) => (
                <th key={s.key} className="py-1 text-right font-normal">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-t border-line">
                <td className="py-1.5">
                  <button
                    type="button"
                    onClick={() => go(d.month)}
                    className="underline underline-offset-4"
                  >
                    {monthShort(d.month)} {d.month.slice(2, 4)}
                  </button>
                </td>
                <td className="py-1.5 text-right">
                  {money(d.income, currency)}
                </td>
                <td className="py-1.5 text-right">
                  {money(d.expenses, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div
          className="h-52"
          role="img"
          aria-label="Income and expenses by month"
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 320, height: 208 }}
          >
            <AreaChart
              data={rows}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              onClick={(state) => {
                const month = state?.activeLabel;
                if (typeof month === "string") go(month);
              }}
              className="cursor-pointer"
            >
              <defs>
                {TREND.map((s) => (
                  <linearGradient
                    key={s.key}
                    id={`${gradient}-${s.key}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0" stopColor={s.color} stopOpacity={0.32} />
                    <stop offset="1" stopColor={s.color} stopOpacity={0.03} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="month"
                tickFormatter={monthShort}
                tickLine={false}
                axisLine={{ stroke: "var(--line)" }}
                tick={AXIS}
              />
              <YAxis
                tickFormatter={(v: number) => compactMoney(v, currency)}
                tickLine={false}
                axisLine={false}
                width={48}
                tick={AXIS}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <Tip
                      title={monthLabel(String(label))}
                      rows={TREND.map((s) => ({
                        label: s.label,
                        color: s.color,
                        value: money(
                          (payload[0].payload as TrendPoint)[s.key],
                          currency,
                        ),
                      }))}
                    />
                  ) : null
                }
              />
              {selected && <ReferenceLine x={selected} stroke="var(--muted)" />}
              {TREND.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key === "income" ? "nIncome" : "nExpenses"}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#${gradient}-${s.key})`}
                  fillOpacity={1}
                  dot={{ r: 4, fill: s.color, strokeWidth: 0, fillOpacity: 1 }}
                  activeDot={{ r: 6, stroke: "var(--surface)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <TableToggle table={table} onToggle={() => setTable((t) => !t)} />
    </div>
  );
}

/** Una sola serie en el tiempo (deuda pendiente, ahorro acumulado). Sin leyenda: el título la nombra. */
export function AreaTrend({
  data,
  currency,
  label,
  color = "var(--series-out)",
}: {
  data: { month: Month; value: string }[];
  currency: string;
  label: string;
  color?: string;
}) {
  const [table, setTable] = useState(false);
  const rows = data.map((d) => ({ ...d, n: Number(d.value) }));
  return (
    <div className="flex flex-col gap-3">
      {table ? (
        <table className="figures w-full text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 text-left font-normal">Month</th>
              <th className="py-1 text-right font-normal">{label}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-t border-line">
                <td className="py-1.5">{monthLabel(d.month)}</td>
                <td className="py-1.5 text-right">
                  {money(d.value, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="h-44" role="img" aria-label={`${label} by month`}>
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 320, height: 176 }}
          >
            <AreaChart
              data={rows}
              margin={{ top: 6, right: 4, bottom: 0, left: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="month"
                tickFormatter={monthShort}
                tickLine={false}
                axisLine={{ stroke: "var(--line)" }}
                tick={AXIS}
              />
              <YAxis
                tickFormatter={(v: number) => compactMoney(v, currency)}
                tickLine={false}
                axisLine={false}
                width={48}
                tick={AXIS}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
                content={({ active, payload, label: month }) =>
                  active && payload?.length ? (
                    <Tip
                      title={monthLabel(String(month))}
                      rows={[
                        {
                          label,
                          color,
                          value: money(
                            String(
                              (payload[0].payload as { value: string }).value,
                            ),
                            currency,
                          ),
                        },
                      ]}
                    />
                  ) : null
                }
              />
              <Area
                type="monotone"
                dataKey="n"
                stroke={color}
                strokeWidth={2}
                fill={color}
                fillOpacity={0.12}
                dot={{ r: 3, fill: color, strokeWidth: 0 }}
                activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <TableToggle table={table} onToggle={() => setTable((t) => !t)} />
    </div>
  );
}
