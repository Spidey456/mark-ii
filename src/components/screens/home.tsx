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
  monthLabel,
  percent,
  previousLabel,
  relativeDue,
  signedMoney,
} from "@/lib/format";
import { href, periodHref } from "@/lib/view";
import { TrendChart, type TrendPoint } from "../charts";
import { InfoTip } from "../info-tip";
import {
  IconArrowDown,
  IconArrowUp,
  IconBank,
  IconCard,
  IconCash,
  IconCheck,
  IconChevronRight,
  IconDots,
  IconList,
  IconPiggy,
  IconPlus,
  IconRepeat,
  IconSparkles,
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
import {
  Card,
  CardTitle,
  EmptyState,
  LinkButton,
  ProgressBar,
  Stat,
} from "../ui";

export interface HomeData {
  /** ¿Ya registró algún movimiento? ¿Tiene presupuesto o meta? (guía de primeros pasos) */
  hasTransactions: boolean;
  hasPlan: boolean;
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

/** Una frase que resume el período en lenguaje simple. */
function summarize({
  data,
  period,
  currentMonth,
  currency,
  hasAccounts,
}: {
  data: HomeData;
  period: Period;
  currentMonth: Month;
  currency: string;
  hasAccounts: boolean;
}): string {
  if (!hasAccounts) {
    return "Let's get your money organized — it only takes a minute.";
  }
  const when =
    period.kind === "month"
      ? period.month === currentMonth
        ? "this month"
        : `in ${monthLabel(period.month)}`
      : period.kind === "year"
        ? `in ${period.year}`
        : "in this period";
  if (data.totals.income === "0.00" && data.totals.expenses === "0.00") {
    return `Nothing logged ${when} yet — add your first one with the + button.`;
  }
  let text = `You've earned ${money(data.totals.income, currency)} and spent ${money(data.totals.expenses, currency)} ${when}.`;
  const budget = data.budget?.usage.overall;
  if (budget) {
    text +=
      budget.status === "over"
        ? ` You're ${money(budget.remaining.replace("-", ""), currency)} over budget.`
        : ` ${money(budget.remaining, currency)} left in your budget.`;
  }
  return text;
}

/** Primeros pasos: visible hasta completar lo esencial (lo opcional no obliga). */
function GettingStarted({
  steps,
}: {
  steps: { label: string; href: string; done: boolean; optional?: boolean }[];
}) {
  if (steps.filter((s) => !s.optional).every((s) => s.done)) return null;
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <IconSparkles />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Let&apos;s set you up</h2>
          <p className="text-sm text-muted">
            {done} of {steps.length} done · about 2 minutes
          </p>
        </div>
      </div>
      <ProgressBar ratio={done / steps.length} label="Setup progress" />
      <ol className="flex flex-col">
        {steps.map((s) => (
          <li key={s.label}>
            {s.done ? (
              <div className="flex items-center gap-3 py-2 text-muted">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-income text-surface">
                  <IconCheck className="size-4" />
                </span>
                <span className="line-through">{s.label}</span>
              </div>
            ) : (
              <Link
                href={s.href}
                className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-surface-2"
              >
                <span
                  className={`size-6 shrink-0 rounded-full border-2 ${s === next ? "border-accent" : "border-line"}`}
                />
                <span
                  className={`min-w-0 flex-1 font-medium ${s === next ? "text-accent" : ""}`}
                >
                  {s.label}
                </span>
                {s.optional && (
                  <span className="text-xs text-muted">Optional</span>
                )}
                <IconChevronRight className="size-5 text-muted" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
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
  hour,
  data,
  hasCategories,
}: {
  displayName: string | null;
  currency: string;
  period: Period;
  currentMonth: Month;
  today: string;
  /** Hora local del usuario (0–23), para el saludo. */
  hour: number;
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
  const chip =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-hero-chip px-2 text-sm font-semibold text-accent-ink transition hover:brightness-110 active:scale-[0.97]";

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting(displayName, hour)}{" "}
            {hour < 12 ? "☀️" : hour < 18 ? "👋" : "🌙"}
          </h1>
          <p className="text-ink-2">
            {summarize({ data, period, currentMonth, currency, hasAccounts })}
          </p>
        </div>
        <PeriodPicker
          period={period}
          basePath="/"
          currentMonth={currentMonth}
        />
      </div>

      <GettingStarted
        steps={[
          { label: "Add an account", href: "/accounts/new", done: hasAccounts },
          {
            label: "Pick your categories",
            href: "/categories/new",
            done: hasCategories,
          },
          {
            label: "Log your first transaction",
            href: href("/add", { back }),
            done: data.hasTransactions,
          },
          {
            label: "Set a budget or a savings goal",
            href: "/budgets/new",
            done: data.hasPlan,
            optional: true,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Cifra principal: una sola por pantalla, en la tarjeta de color de la marca.
              Saldos = HOY, no del período. */}
          <section
            aria-label="Available balance"
            className="flex flex-col gap-5 overflow-hidden rounded-card bg-accent p-5 text-accent-ink shadow-card sm:p-6"
          >
            <div className="flex flex-col gap-1">
              <p className="flex items-center gap-1 text-sm font-medium text-accent-ink-2">
                Available balance · today
                <InfoTip title="Available balance" onAccent>
                  The money in all your active accounts right now — cash, bank,
                  wallets. It doesn&apos;t change when you look at another
                  month.
                </InfoTip>
              </p>
              <p className="figures text-5xl font-semibold tracking-tight break-words">
                {money(data.balance, currency)}
              </p>
              {data.netWorth !== null && data.debt !== "0.00" && (
                <p className="flex flex-wrap items-center gap-x-1 text-sm text-accent-ink-2">
                  Net worth
                  <span className="figures font-semibold text-accent-ink">
                    {money(data.netWorth, currency)}
                  </span>
                  after {money(data.debt, currency)} of debt
                  <InfoTip title="Net worth" onAccent>
                    What you have minus what you owe: your account balances
                    minus the debts you still have to pay.
                  </InfoTip>
                </p>
              )}
            </div>
            {hasAccounts ? (
              <>
                <div
                  className={`grid gap-2 ${data.accounts.length < 2 ? "grid-cols-2" : "grid-cols-3"}`}
                >
                  {quick.map(({ kind, label, Icon }) =>
                    kind === "transfer" && data.accounts.length < 2 ? null : (
                      <Link
                        key={kind}
                        href={href("/add", { kind, back })}
                        className={chip}
                      >
                        <Icon className="size-4" /> {label}
                      </Link>
                    ),
                  )}
                </div>
                <div className="-mx-5 flex gap-2 overflow-x-auto border-t border-hero-chip px-5 pt-4 sm:-mx-6 sm:px-6">
                  {data.accounts.map((a) => {
                    const Icon = ACCOUNT_ICON[a.type];
                    return (
                      <Link
                        key={a.id}
                        href={`/accounts/${a.id}`}
                        className="flex shrink-0 items-center gap-2.5 rounded-2xl bg-hero-chip py-2 pr-4 pl-2.5 transition hover:brightness-110"
                      >
                        <Icon className="size-5" />
                        <span className="flex flex-col leading-tight">
                          <span className="text-xs text-accent-ink-2">
                            {a.name}
                          </span>
                          <span className="figures text-sm font-semibold">
                            {money(a.balance, currency)}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                  <Link
                    href="/accounts"
                    className="flex shrink-0 items-center rounded-2xl px-3 text-sm font-semibold text-accent-ink-2 hover:text-accent-ink"
                  >
                    Manage →
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm text-accent-ink-2">
                  Accounts are where your money lives — cash, a bank, a digital
                  wallet. Add one and your balance shows up here.
                </p>
                <Link
                  href="/accounts/new"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-ink px-5 text-[15px] font-semibold text-accent transition active:scale-[0.98]"
                >
                  <IconPlus /> Add your first account
                </Link>
              </div>
            )}
          </section>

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
                info={
                  <InfoTip title="Cash flow">
                    What came in minus what went out in this period. Positive
                    means you spent less than you earned. Transfers between your
                    own accounts don&apos;t count.
                  </InfoTip>
                }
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
