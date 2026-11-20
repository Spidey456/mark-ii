// El panel (inicio) y los reportes: arman la "foto" de un período con los demás servicios.
// Las consultas independientes van en paralelo (Promise.all): la pantalla espera a la más
// lenta, no a la suma de todas.
//
// Se distinguen siempre (spec §5):
//   • Saldos de cuentas → HOY (no dependen del período).
//   • Ingresos y gastos → DEL PERÍODO elegido.
//   • Ahorrado → lo apartado en metas; deuda → saldo pendiente hoy.
//   • Patrimonio neto → saldos − deuda, solo si hay cuentas registradas.

import { addMonths, monthsInRange } from "@/domain/dates";
import { Decimal, sum } from "@/domain/money";
import {
  periodBounds,
  periodMonths,
  previousPeriod,
  type Period,
} from "@/domain/period";
import {
  change,
  compareSlices,
  savingsRate,
  topWithOther,
} from "@/domain/reports";
import type { IsoDate, Month } from "@/domain/types";
import { money } from "../dto";
import type { Db } from "../prisma";
import { listAccounts, type AccountDTO } from "./accounts";
import {
  listBudgets,
  measureBudget,
  monthlyBudgetFor,
  type BudgetUsageDTO,
} from "./budgets";
import { listDebts, outstandingTotal, type DebtDTO } from "./debts";
import { listGoals, type GoalDTO } from "./goals";
import { dueSoon, listRecurring, type RecurringDTO } from "./recurring";
import {
  categoryTotals,
  debtEvolution,
  monthlySavings,
  monthlyTotals,
  periodTotals,
  savedBetween,
} from "./reports";
import { listTransactions, type TransactionDTO } from "./transactions";

export interface Totals {
  income: string;
  expenses: string;
  /** Flujo de caja: ingresos − gastos. */
  net: string;
}

export interface TrendPoint {
  month: Month;
  income: string;
  expenses: string;
}

export interface SpendingSlice {
  key: string;
  name: string;
  icon: string | null;
  total: string;
  /** Parte del gasto total (0 a 1). */
  share: number;
}

export interface DashboardData {
  hasTransactions: boolean;
  hasPlan: boolean;
  from: IsoDate;
  to: IsoDate;
  totals: Totals;
  previous: Totals;
  changes: { income: number | null; expenses: number | null };
  savingsRate: number | null;
  balance: string;
  accounts: AccountDTO[];
  saved: string;
  savedInPeriod: string;
  debt: string;
  netWorth: string | null;
  budget: { id: string; name: string; usage: BudgetUsageDTO } | null;
  trend: TrendPoint[];
  spending: SpendingSlice[];
  goals: GoalDTO[];
  debts: DebtDTO[];
  recent: TransactionDTO[];
  upcoming: RecurringDTO[];
}

function totalsDTO(t: { income: Decimal; expenses: Decimal }): Totals {
  return {
    income: money(t.income),
    expenses: money(t.expenses),
    net: money(t.income.minus(t.expenses)),
  };
}

/** Los meses del gráfico de tendencia: 6 hasta el mes mirado; el año; o el rango (máx. 24). */
function trendMonths(period: Period): Month[] {
  if (period.kind === "month") {
    return monthsInRange(addMonths(period.month, -5), period.month);
  }
  const { from, to } = periodMonths(period);
  const months = monthsInRange(from, to);
  return months.slice(-24);
}

export async function getDashboard(
  db: Db,
  userId: string,
  period: Period,
  today: IsoDate,
): Promise<DashboardData> {
  const { from, to } = periodBounds(period);
  const prev = periodBounds(previousPeriod(period));
  const months = trendMonths(period);

  const [
    current,
    before,
    accounts,
    goals,
    debts,
    budgets,
    trend,
    spending,
    savedInPeriod,
    recent,
    recurring,
    anyTransaction,
  ] = await Promise.all([
    periodTotals(db, userId, from, to),
    periodTotals(db, userId, prev.from, prev.to),
    listAccounts(db, userId),
    listGoals(db, userId, today),
    listDebts(db, userId, today),
    listBudgets(db, userId),
    monthlyTotals(db, userId, months[0], months[months.length - 1]),
    categoryTotals(db, userId, "expense", from, to),
    savedBetween(db, userId, from, to),
    listTransactions(db, userId, { from, to, limit: 6 }),
    listRecurring(db, userId, today),
    db.transaction.findFirst({ where: { userId }, select: { id: true } }),
  ]);

  const balance = sum(accounts.map((a) => new Decimal(a.balance)));
  const activeGoals = goals.filter((g) => !g.archived);
  const saved = sum(activeGoals.map((g) => new Decimal(g.saved)));
  const openDebts = debts.filter((d) => !d.closed);
  const debt = outstandingTotal(debts);

  // Presupuesto: el mensual que rige en el mes mirado (solo en la vista mensual).
  let budget: DashboardData["budget"] = null;
  if (period.kind === "month") {
    const monthly = monthlyBudgetFor(budgets, period.month);
    if (monthly) {
      budget = {
        id: monthly.id,
        name: monthly.name,
        usage: await measureBudget(db, userId, monthly, period.month),
      };
    }
  }

  const spent = sum(spending.map((s) => s.total));
  return {
    hasTransactions: anyTransaction !== null,
    hasPlan: budgets.length > 0 || goals.length > 0,
    from,
    to,
    totals: totalsDTO(current),
    previous: totalsDTO(before),
    changes: {
      income: change(current.income, before.income),
      expenses: change(current.expenses, before.expenses),
    },
    savingsRate: savingsRate(current.income, current.expenses),
    balance: money(balance),
    accounts,
    saved: money(saved),
    savedInPeriod: money(savedInPeriod),
    debt: money(debt),
    netWorth: accounts.length > 0 ? money(balance.minus(debt)) : null,
    budget,
    trend: trend.map((t) => ({
      month: t.month,
      income: money(t.income),
      expenses: money(t.expenses),
    })),
    spending: topWithOther(spending, 6).map((s) => ({
      key: s.key,
      name: s.name,
      icon: spending.find((x) => x.key === s.key)?.icon ?? null,
      total: money(s.total),
      share: spent.isZero() ? 0 : s.total.div(spent).toNumber(),
    })),
    goals: activeGoals
      .filter((g) => !g.reached)
      .concat(activeGoals.filter((g) => g.reached))
      .slice(0, 3),
    debts: openDebts.slice(0, 3),
    recent: recent.items,
    upcoming: dueSoon(recurring).slice(0, 5),
  };
}

// ── Reportes ────────────────────────────────────────────────────────────────

export interface ReportMonth {
  month: Month;
  income: string;
  expenses: string;
  net: string;
  saved: string;
  debt: string;
}

export interface CategoryComparisonDTO {
  key: string;
  name: string;
  current: string;
  previous: string;
  change: number | null;
}

export interface ReportData {
  from: IsoDate;
  to: IsoDate;
  totals: Totals;
  previous: Totals;
  changes: {
    income: number | null;
    expenses: number | null;
    net: number | null;
  };
  savingsRate: number | null;
  months: ReportMonth[];
  expenses: CategoryComparisonDTO[];
  income: CategoryComparisonDTO[];
  savedInPeriod: string;
  debtNow: string;
  debtChange: string;
  hasDebts: boolean;
  hasGoals: boolean;
}

export async function getReport(
  db: Db,
  userId: string,
  period: Period,
  today: IsoDate,
): Promise<ReportData> {
  const { from, to } = periodBounds(period);
  const prevPeriod = previousPeriod(period);
  const prev = periodBounds(prevPeriod);
  const range = periodMonths(period);
  const months = monthsInRange(range.from, range.to).slice(-60);

  const [
    current,
    before,
    perMonth,
    expenseNow,
    expenseBefore,
    incomeNow,
    incomeBefore,
    savings,
    savedInPeriod,
    debtSeries,
    debts,
    goalCount,
  ] = await Promise.all([
    periodTotals(db, userId, from, to),
    periodTotals(db, userId, prev.from, prev.to),
    monthlyTotals(db, userId, months[0], months[months.length - 1]),
    categoryTotals(db, userId, "expense", from, to),
    categoryTotals(db, userId, "expense", prev.from, prev.to),
    categoryTotals(db, userId, "income", from, to),
    categoryTotals(db, userId, "income", prev.from, prev.to),
    monthlySavings(db, userId, months[0], months[months.length - 1]),
    savedBetween(db, userId, from, to),
    // Saldo al cierre del mes ANTERIOR al período + cada mes del período.
    debtEvolution(db, userId, [addMonths(months[0], -1), ...months]),
    listDebts(db, userId, today),
    db.savingsGoal.count({ where: { userId } }),
  ]);

  const net = (t: { income: Decimal; expenses: Decimal }) =>
    t.income.minus(t.expenses);
  const comparison = (rows: ReturnType<typeof compareSlices>) =>
    rows.map((r) => ({
      key: r.key,
      name: r.name,
      current: money(r.current),
      previous: money(r.previous),
      change: r.change,
    }));
  const [debtBefore, ...debtByMonth] = debtSeries;

  return {
    from,
    to,
    totals: totalsDTO(current),
    previous: totalsDTO(before),
    changes: {
      income: change(current.income, before.income),
      expenses: change(current.expenses, before.expenses),
      net: change(net(current), net(before)),
    },
    savingsRate: savingsRate(current.income, current.expenses),
    months: perMonth.map((m, i) => ({
      month: m.month,
      income: money(m.income),
      expenses: money(m.expenses),
      net: money(m.income.minus(m.expenses)),
      saved: money(savings[i]?.saved ?? new Decimal(0)),
      debt: money(debtByMonth[i]?.outstanding ?? new Decimal(0)),
    })),
    expenses: comparison(compareSlices(expenseNow, expenseBefore)),
    income: comparison(compareSlices(incomeNow, incomeBefore)),
    savedInPeriod: money(savedInPeriod),
    debtNow: money(outstandingTotal(debts)),
    debtChange: money(
      (
        debtByMonth[debtByMonth.length - 1]?.outstanding ?? new Decimal(0)
      ).minus(debtBefore?.outstanding ?? new Decimal(0)),
    ),
    hasDebts: debts.length > 0,
    hasGoals: goalCount > 0,
  };
}
