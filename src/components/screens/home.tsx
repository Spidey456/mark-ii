// Inicio (panel). Solo presentación: recibe la "foto" del período ya calculada en el servidor.
//
// Jerarquía (spec §4A y §12): una cifra principal (saldo disponible HOY), luego lo del período
// (ingresos, gastos, flujo de caja), y lo demás en tarjetas que se exploran a un toque.
// Cada módulo vacío muestra cómo empezar, nunca un hueco.

import Link from "next/link";
import type { Period } from "@/domain/period";
import type { AccountType, Month } from "@/domain/types";
import {
  changeLabel,
  greeting,
  money,
  percent,
  previousLabel,
  relativeDue,
  signedMoney,
} from "@/lib/format";
import { href, periodHref } from "@/lib/view";
import { TrendChart, type TrendPoint } from "../charts";
import {
  IconArrowDown,
  IconArrowUp,
  IconBank,
  IconCard,
  IconCash,
  IconDots,
  IconList,
  IconPiggy,
  IconPlus,
  IconRepeat,
  IconTarget,
  IconTransfer,
  IconWallet,
} from "../icons";
import { PeriodPicker } from "../period-picker";
import {
  DebtRow,
  GoalRow,
  UsageRow,
  type DebtSummary,
  type GoalSummary,
  type UsageView,
} from "../plan-cards";
import { SpendingBars } from "../spending-bars";
import { TransactionList, type TransactionItem } from "../transaction-list";
import { Card, CardTitle, EmptyState, LinkButton, Stat } from "../ui";

export interface HomeData {
  totals: { income: string; expenses: string; net: string };
  changes: { income: number | null; expenses: number | null };
  savingsRate: number | null;
  balance: string;
  accounts: { id: string; name: string; type: AccountType; balance: string }[];
  saved: string;
  savedInPeriod: string;
  debt: string;
  netWorth: string | null;
  budget: {
    id: string;
    name: string;
    usage: {
      overall: UsageView & { basis: "total" | "categories" };
      lines: (UsageView & {
        categoryId: string;
        name: string;
        icon: string | null;
      })[];
    };
  } | null;
  trend: TrendPoint[];
  spending: {
    key: string;
    name: string;
    icon: string | null;
    total: string;
    share: number;
  }[];
  goals: GoalSummary[];
  debts: DebtSummary[];
  recent: TransactionItem[];
  upcoming: {
    id: string;
    kind: "income" | "expense";
    description: string;
    amount: string;
    nextDueOn: string;
    status: string;
  }[];
}

export const ACCOUNT_ICON: Record<AccountType, typeof IconBank> = {
  cash: IconCash,
  bank: IconBank,
  savings: IconPiggy,
  wallet: IconWallet,
  other: IconDots,
};

function Change({ value, label }: { value: number | null; label: string }) {
  if (value === null) return <>No data {label.replace("vs ", "for ")}</>;
  return (
    <>
      {changeLabel(value)} {label}
    </>
  );
}

export function HomeScreen({
  displayName,
  currency,
  period,
  currentMonth,
  today,
  data,
  hasCategories,
}: {
  displayName: string | null;
  currency: string;
  period: Period;
  currentMonth: Month;
  today: string;
  data: HomeData;
  hasCategories: boolean;
}) {
  const vs = previousLabel(period);
  const back = periodHref("/", period);
  const hasAccounts = data.accounts.length > 0;
  const quick = [
    { kind: "expense", label: "Expense", Icon: IconArrowDown },
    { kind: "income", label: "Income", Icon: IconArrowUp },
    { kind: "transfer", label: "Transfer", Icon: IconTransfer },
  ] as const;

  return (
    <>
      <div className="flex flex-col gap-4">
        <p className="text-ink-2">{greeting(displayName)} 👋</p>
        <PeriodPicker
          period={period}
          basePath="/"
          currentMonth={currentMonth}
        />
        {hasAccounts && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {quick.map(({ kind, label, Icon }) => (
              <Link
                key={kind}
                href={href("/add", { kind, back })}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold shadow-sm hover:bg-surface-2"
              >
                <Icon className="size-4" /> {label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Cifra principal: una sola por pantalla. Saldos = HOY, no del período. */}
          <Card className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-ink-2">
                Available balance · today
              </p>
              <p className="figures text-5xl font-semibold tracking-tight break-words">
                {money(data.balance, currency)}
              </p>
              {data.netWorth !== null && data.debt !== "0.00" && (
                <p className="text-sm text-muted">
                  Net worth{" "}
                  <span className="figures font-medium text-ink-2">
                    {money(data.netWorth, currency)}
                  </span>{" "}
                  after {money(data.debt, currency)} of debt
                </p>
              )}
            </div>
            {hasAccounts ? (
              <ul className="flex flex-col divide-y divide-line">
                {data.accounts.slice(0, 4).map((a) => {
                  const Icon = ACCOUNT_ICON[a.type];
                  return (
                    <li key={a.id}>
                      <Link
                        href={`/accounts/${a.id}`}
                        className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-surface-2"
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
                          <Icon />
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {a.name}
                        </span>
                        <span className="figures font-semibold">
                          {money(a.balance, currency)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                <li className="pt-2">
                  <Link
                    href="/accounts"
                    className="text-sm font-medium text-accent"
                  >
                    {data.accounts.length > 4
                      ? `All ${data.accounts.length} accounts`
                      : "Manage accounts"}
                  </Link>
                </li>
              </ul>
            ) : (
              <EmptyState
                icon={<IconWallet className="size-6" />}
                title="No accounts yet"
                action={
                  <LinkButton href="/accounts/new">
                    <IconPlus /> Add your first account
                  </LinkButton>
                }
              >
                Accounts are where your money lives — cash, a bank, a digital
                wallet. Add one to start tracking.
              </EmptyState>
            )}
          </Card>

          {/* Lo del PERÍODO elegido. */}
          <Card className="flex flex-col gap-5">
            <CardTitle
              href={periodHref("/activity", period)}
              linkLabel="Details"
            >
              Money in & out
            </CardTitle>
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
              <Stat
                label="Income"
                tone="income"
                value={money(data.totals.income, currency)}
                hint={<Change value={data.changes.income} label={vs} />}
              />
              <Stat
                label="Expenses"
                tone="expense"
                value={money(data.totals.expenses, currency)}
                hint={<Change value={data.changes.expenses} label={vs} />}
              />
              <Stat
                label="Cash flow"
                value={
                  data.totals.net === "0.00"
                    ? money("0", currency)
                    : data.totals.net.startsWith("-")
                      ? `−${money(data.totals.net.slice(1), currency)}`
                      : `+${money(data.totals.net, currency)}`
                }
                hint={
                  data.savingsRate !== null
                    ? `You kept ${percent(Math.max(0, data.savingsRate))} of income`
                    : "Income − expenses"
                }
              />
            </div>
            {data.trend.some(
              (t) => t.income !== "0.00" || t.expenses !== "0.00",
            ) && (
              <TrendChart
                data={data.trend}
                currency={currency}
                selected={period.kind === "month" ? period.month : undefined}
              />
            )}
          </Card>

          <Card className="flex flex-col gap-4">
            <CardTitle
              href={periodHref("/reports", period)}
              linkLabel="Reports"
            >
              Where your money went
            </CardTitle>
            {data.spending.length > 0 ? (
              <SpendingBars slices={data.spending} currency={currency} />
            ) : (
              <p className="text-sm text-muted">
                No expenses in this period yet.
              </p>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle href={periodHref("/activity", period)}>
              Recent activity
            </CardTitle>
            {data.recent.length > 0 ? (
              <TransactionList
                items={data.recent}
                currency={currency}
                today={today}
                back={back}
                grouped={false}
              />
            ) : (
              <EmptyState
                icon={<IconList className="size-6" />}
                title="Nothing here yet"
                action={
                  hasAccounts ? (
                    <LinkButton href={href("/add", { back })}>
                      <IconPlus /> Add a transaction
                    </LinkButton>
                  ) : undefined
                }
              >
                {hasAccounts
                  ? `Log what you spend and earn — it takes a few seconds.${hasCategories ? "" : " Categories help you see where it goes."}`
                  : "Add an account first, then log your income and expenses."}
              </EmptyState>
            )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <CardTitle
              href={data.budget ? `/budgets/${data.budget.id}` : "/budgets"}
              linkLabel={data.budget ? "Details" : "Budgets"}
            >
              {data.budget ? data.budget.name : "Budget"}
            </CardTitle>
            {data.budget ? (
              <>
                <UsageRow
                  label={
                    data.budget.usage.overall.basis === "total"
                      ? "All spending"
                      : "Budgeted categories"
                  }
                  usage={data.budget.usage.overall}
                  currency={currency}
                  big
                />
                {data.budget.usage.lines.slice(0, 4).map((l) => (
                  <UsageRow
                    key={l.categoryId}
                    label={l.name}
                    icon={l.icon}
                    usage={l}
                    currency={currency}
                  />
                ))}
              </>
            ) : period.kind === "month" ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-2">
                  Set a limit for the month — overall, by category, or both —
                  and see how you&apos;re doing as you go.
                </p>
                <LinkButton
                  href="/budgets/new"
                  variant="secondary"
                  className="self-start"
                >
                  <IconPlus /> Set a budget
                </LinkButton>
              </div>
            ) : (
              <p className="text-sm text-muted">
                Budgets are shown month by month. Pick a month to see yours.
              </p>
            )}
          </Card>

          {data.upcoming.length > 0 && (
            <Card className="flex flex-col gap-3">
              <CardTitle href="/recurring" hint="Recurring items to record">
                Coming up
              </CardTitle>
              <ul className="flex flex-col">
                {data.upcoming.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/recurring/${r.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-surface-2"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2">
                        <IconRepeat />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">
                          {r.description}
                        </span>
                        <span
                          className={`text-sm ${r.status === "overdue" ? "font-medium text-expense" : "text-muted"}`}
                        >
                          {relativeDue(r.nextDueOn, today)}
                        </span>
                      </span>
                      <span
                        className={`figures font-semibold ${r.kind === "income" ? "text-income" : ""}`}
                      >
                        {signedMoney(r.amount, currency, r.kind)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="flex flex-col gap-3">
            <CardTitle
              href="/goals"
              hint={
                data.goals.length
                  ? `${money(data.saved, currency)} saved in total`
                  : undefined
              }
            >
              Savings goals
            </CardTitle>
            {data.goals.length > 0 ? (
              data.goals.map((g) => (
                <GoalRow
                  key={g.id}
                  goal={g}
                  currency={currency}
                  today={today}
                />
              ))
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-2">
                  Saving for something? Set a goal and watch it fill up.
                </p>
                <LinkButton
                  href="/goals/new"
                  variant="secondary"
                  className="self-start"
                >
                  <IconTarget /> Create a goal
                </LinkButton>
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle
              href="/debts"
              hint={
                data.debts.length
                  ? `${money(data.debt, currency)} left to pay`
                  : undefined
              }
            >
              Debts
            </CardTitle>
            {data.debts.length > 0 ? (
              data.debts.map((d) => (
                <DebtRow
                  key={d.id}
                  debt={d}
                  currency={currency}
                  today={today}
                />
              ))
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-2">
                  Track a loan or a card and see the balance go down with every
                  payment.
                </p>
                <LinkButton
                  href="/debts/new"
                  variant="secondary"
                  className="self-start"
                >
                  <IconCard /> Add a debt
                </LinkButton>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
