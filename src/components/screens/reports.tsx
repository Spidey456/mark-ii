// Reportes (solo presentación): resumen del período contra el anterior, mes a mes,
// categorías comparadas, ahorro y evolución de la deuda.

import Link from "next/link";
import type { Period } from "@/domain/period";
import type { Month } from "@/domain/types";
import {
  changeLabel,
  money,
  monthLabel,
  monthShort,
  percent,
  previousLabel,
} from "@/lib/format";
import { periodHref } from "@/lib/view";
import { AreaTrend, TrendChart } from "../charts";
import { IconArrowDown, IconArrowUp, IconChart, IconPiggy } from "../icons";
import { Kpi } from "../kpi";
import { PeriodPicker } from "../period-picker";
import { Card, CardTitle, EmptyState } from "../ui";

export interface ReportView {
  totals: { income: string; expenses: string; net: string };
  previous: { income: string; expenses: string; net: string };
  changes: {
    income: number | null;
    expenses: number | null;
    net: number | null;
  };
  savingsRate: number | null;
  months: {
    month: Month;
    income: string;
    expenses: string;
    net: string;
    saved: string;
    debt: string;
  }[];
  expenses: {
    key: string;
    name: string;
    current: string;
    previous: string;
    change: number | null;
  }[];
  income: {
    key: string;
    name: string;
    current: string;
    previous: string;
    change: number | null;
  }[];
  savedInPeriod: string;
  debtNow: string;
  debtChange: string;
  hasDebts: boolean;
  hasGoals: boolean;
}

const signed = (value: string, currency: string) =>
  value.startsWith("-")
    ? `−${money(value.slice(1), currency)}`
    : `+${money(value, currency)}`;

function ChangeCell({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">new</span>;
  return <span className="text-ink-2">{changeLabel(value)}</span>;
}

function Comparison({
  rows,
  currency,
  vs,
  empty,
}: {
  rows: ReportView["expenses"];
  currency: string;
  vs: string;
  empty: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="figures w-full text-xs sm:text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="px-1 py-1 text-left font-normal">Category</th>
            <th className="px-1 py-1 text-right font-normal">Now</th>
            <th className="px-1 py-1 text-right font-normal">
              {vs.replace("vs ", "")}
            </th>
            <th className="px-1 py-1 text-right font-normal">±</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line">
              <td className="max-w-28 truncate px-1 py-2 font-medium sm:max-w-48">
                {r.name}
              </td>
              <td className="px-1 py-2 text-right">
                {money(r.current, currency)}
              </td>
              <td className="px-1 py-2 text-right text-ink-2">
                {money(r.previous, currency)}
              </td>
              <td className="px-1 py-2 text-right">
                <ChangeCell value={r.change} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReportsScreen({
  period,
  currentMonth,
  currency,
  data,
}: {
  period: Period;
  currentMonth: Month;
  currency: string;
  data: ReportView;
}) {
  const vs = previousLabel(period);
  const empty =
    data.months.every((m) => m.income === "0.00" && m.expenses === "0.00") &&
    !data.hasDebts &&
    !data.hasGoals;
  const multiMonth = data.months.length > 1;
  // Los meses que aún no llegan no cuentan para la tendencia.
  const past = data.months.filter((m) => m.month <= currentMonth);

  return (
    <>
      <PeriodPicker
        period={period}
        basePath="/reports"
        currentMonth={currentMonth}
      />
      {empty ? (
        <EmptyState
          icon={<IconChart className="size-6" />}
          title="Nothing to analyze yet"
        >
          Reports build themselves from what you log. Add some income and
          expenses, then come back to see your trends.
        </EmptyState>
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <CardTitle hint={`Compared ${vs.replace("vs ", "with ")}`}>
              Summary
            </CardTitle>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <Kpi
                label="Income"
                icon={<IconArrowUp className="size-5" />}
                color="var(--series-in)"
                value={money(data.totals.income, currency)}
                hint={
                  data.changes.income === null
                    ? "—"
                    : `${changeLabel(data.changes.income)} ${vs}`
                }
                values={past.map((m) => Number(m.income))}
              />
              <Kpi
                label="Expenses"
                icon={<IconArrowDown className="size-5" />}
                color="var(--series-out)"
                value={money(data.totals.expenses, currency)}
                hint={
                  data.changes.expenses === null
                    ? "—"
                    : `${changeLabel(data.changes.expenses)} ${vs}`
                }
                values={past.map((m) => Number(m.expenses))}
              />
              <Kpi
                label="Cash flow"
                icon={<IconChart className="size-5" />}
                color="var(--series-save)"
                value={signed(data.totals.net, currency)}
                hint={`${signed(data.previous.net, currency)} ${vs.replace("vs ", "in ")}`}
                values={past.map((m) => Number(m.net))}
              />
              <Kpi
                label="Kept"
                icon={<IconPiggy className="size-5" />}
                color="var(--accent)"
                value={
                  data.savingsRate === null
                    ? "—"
                    : percent(Math.max(0, data.savingsRate))
                }
                hint="of income, after expenses"
                values={[]}
              />
            </div>
          </section>

          <Card className="flex flex-col gap-4">
            <CardTitle
              hint={multiMonth ? "Tap a month to see its activity" : undefined}
            >
              Income vs expenses
            </CardTitle>
            <TrendChart
              data={past.length > 0 ? past : data.months}
              currency={currency}
              basePath="/activity"
            />
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            {multiMonth && (
              <Card className="flex min-w-0 flex-col gap-2 lg:row-span-2">
                <CardTitle>Month by month</CardTitle>
                <div className="-mx-1 overflow-x-auto">
                  <table className="figures w-full text-xs sm:text-sm">
                    <thead className="text-xs text-muted">
                      <tr>
                        <th className="px-1 py-1 text-left font-normal">
                          Month
                        </th>
                        <th className="px-1 py-1 text-right font-normal">In</th>
                        <th className="px-1 py-1 text-right font-normal">
                          Out
                        </th>
                        <th className="px-1 py-1 text-right font-normal">
                          Net
                        </th>
                        {data.hasGoals && (
                          <th className="px-1 py-1 text-right font-normal">
                            Saved
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {data.months.map((m) => (
                        <tr key={m.month} className="border-t border-line">
                          <td className="px-1 py-2">
                            <Link
                              href={periodHref("/", {
                                kind: "month",
                                month: m.month,
                              })}
                              className="font-medium underline-offset-4 hover:underline"
                            >
                              {monthShort(m.month)}
                            </Link>
                          </td>
                          <td className="px-1 py-2 text-right text-income">
                            {money(m.income, currency)}
                          </td>
                          <td className="px-1 py-2 text-right">
                            {money(m.expenses, currency)}
                          </td>
                          <td
                            className={`px-1 py-2 text-right font-medium ${m.net.startsWith("-") ? "text-expense" : ""}`}
                          >
                            {signed(m.net, currency)}
                          </td>
                          {data.hasGoals && (
                            <td className="px-1 py-2 text-right text-ink-2">
                              {money(m.saved, currency)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            <Card className="flex flex-col gap-3">
              <CardTitle>Spending by category</CardTitle>
              <Comparison
                rows={data.expenses}
                currency={currency}
                vs={vs}
                empty="No expenses in this period."
              />
            </Card>

            <Card className="flex flex-col gap-3">
              <CardTitle>Income by source</CardTitle>
              <Comparison
                rows={data.income}
                currency={currency}
                vs={vs}
                empty="No income in this period."
              />
            </Card>

            {data.hasGoals && (
              <Card className="flex flex-col gap-2">
                <CardTitle href="/goals" linkLabel="Goals">
                  Savings
                </CardTitle>
                <p className="text-sm text-ink-2">
                  You set aside{" "}
                  <span className="figures font-semibold text-ink">
                    {signed(data.savedInPeriod, currency).replace("+", "")}
                  </span>{" "}
                  toward your goals in this period.
                </p>
              </Card>
            )}

            {data.hasDebts && (
              <Card className="flex flex-col gap-3">
                <CardTitle
                  href="/debts"
                  linkLabel="Debts"
                  hint={`Now ${money(data.debtNow, currency)} · ${data.debtChange.startsWith("-") ? `down ${money(data.debtChange.slice(1), currency)}` : data.debtChange === "0.00" ? "no change" : `up ${money(data.debtChange, currency)}`} over the period`}
                >
                  Debt over time
                </CardTitle>
                {multiMonth ? (
                  <AreaTrend
                    data={data.months.map((m) => ({
                      month: m.month,
                      value: m.debt,
                    }))}
                    currency={currency}
                    label="Debt"
                  />
                ) : (
                  <p className="text-sm text-muted">
                    At the end of {monthLabel(data.months[0].month)}:{" "}
                    {money(data.months[0].debt, currency)}.
                  </p>
                )}
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
