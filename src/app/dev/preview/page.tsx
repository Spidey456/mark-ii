// Vista previa de pantallas con datos de EJEMPLO. Solo en desarrollo; en producción, 404.
// Sirve para revisar el diseño (capturas) sin sesión ni base de datos.
// Uso: /dev/preview?screen=home|home-empty|reports|add|welcome-1|welcome-2|welcome-3|settings
// |sign-in|sign-up, y las de ./screens.tsx (activity, budgets, goals, debts, accounts…).

import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AppHeader,
  AppSidebarFallback,
  BottomNavFallback,
} from "@/components/app-nav";
import { AppShell } from "@/components/app-shell";
import { HomeScreen, type HomeData } from "@/components/screens/home";
import { ReportsScreen, type ReportView } from "@/components/screens/reports";
import { ProfileSettingsForm } from "@/components/settings-form";
import { TransactionForm } from "@/components/transaction-form";
import { Card, PageHeader } from "@/components/ui";
import {
  AccountForm,
  CategoriesStep,
  ProfileStep,
  Steps,
} from "@/components/welcome-steps";
import { CATEGORY_SUGGESTIONS, currencyOptions } from "@/lib/suggestions";
import AuthLayout from "../../(auth)/layout";
import SignInPage from "../../(auth)/sign-in/page";
import SignUpPage from "../../(auth)/sign-up/page";
import WelcomeLayout from "../../welcome/layout";
import { EXTRA_SCREENS } from "./screens";
import { updateProfileAction } from "../../(app)/actions";
import { createTransactionAction } from "../../(app)/transactions/actions";
import {
  createAccountStep,
  saveCategoriesStep,
  saveProfileStep,
} from "../../welcome/actions";

const TODAY = "2026-11-19";
const MONTH = "2026-11";

const ACCOUNTS = [
  { id: "a1", name: "Main bank", type: "bank" as const, balance: "2480.35" },
  { id: "a2", name: "Wallet cash", type: "cash" as const, balance: "64.00" },
  {
    id: "a3",
    name: "Emergency savings",
    type: "savings" as const,
    balance: "1200.00",
  },
];
const CATEGORIES = [
  { id: "c1", kind: "expense" as const, name: "Groceries", icon: "🛒" },
  { id: "c2", kind: "expense" as const, name: "Eating out", icon: "🍔" },
  { id: "c3", kind: "expense" as const, name: "Transportation", icon: "🚌" },
  { id: "c4", kind: "expense" as const, name: "Subscriptions", icon: "🔁" },
  { id: "c5", kind: "income" as const, name: "Salary", icon: "💼" },
  { id: "c6", kind: "income" as const, name: "Freelance", icon: "💻" },
];
const tx = (
  id: string,
  kind: "income" | "expense" | "transfer",
  amount: string,
  occurredOn: string,
  description: string | null,
  category: { name: string; icon: string | null } | null,
  extra = {},
) => ({
  id,
  kind,
  amount,
  occurredOn,
  account: { name: "Main bank" },
  toAccount: kind === "transfer" ? { name: "Emergency savings" } : null,
  category,
  debt: null,
  fromRecurring: false,
  description,
  ...extra,
});

const HOME: HomeData = {
  hasTransactions: true,
  hasPlan: true,
  totals: { income: "2850.00", expenses: "1634.72", net: "1215.28" },
  changes: { income: 0.04, expenses: -0.11 },
  savingsRate: 0.426,
  balance: "3744.35",
  accounts: ACCOUNTS,
  saved: "1580.00",
  savedInPeriod: "250.00",
  debt: "1840.00",
  netWorth: "1904.35",
  budget: {
    id: "b1",
    name: "Monthly budget",
    usage: {
      overall: {
        limit: "2000.00",
        spent: "1634.72",
        remaining: "365.28",
        ratio: 0.817,
        status: "warning",
        basis: "total",
      },
      lines: [
        {
          categoryId: "c1",
          name: "Groceries",
          icon: "🛒",
          limit: "450.00",
          spent: "312.40",
          remaining: "137.60",
          ratio: 0.694,
          status: "ok",
        },
        {
          categoryId: "c2",
          name: "Eating out",
          icon: "🍔",
          limit: "150.00",
          spent: "171.25",
          remaining: "-21.25",
          ratio: 1.14,
          status: "over",
        },
      ],
    },
  },
  trend: [
    { month: "2026-06", income: "2600.00", expenses: "1980.10" },
    { month: "2026-07", income: "2600.00", expenses: "2210.55" },
    { month: "2026-08", income: "3120.00", expenses: "1875.00" },
    { month: "2026-09", income: "2700.00", expenses: "1702.30" },
    { month: "2026-10", income: "2740.00", expenses: "1836.90" },
    { month: "2026-11", income: "2850.00", expenses: "1634.72" },
  ],
  spending: [
    { key: "rent", name: "Housing", icon: "🏠", total: "800.00", share: 0.489 },
    { key: "c1", name: "Groceries", icon: "🛒", total: "312.40", share: 0.191 },
    {
      key: "c2",
      name: "Eating out",
      icon: "🍔",
      total: "171.25",
      share: 0.105,
    },
    {
      key: "c3",
      name: "Transportation",
      icon: "🚌",
      total: "96.00",
      share: 0.059,
    },
    {
      key: "c4",
      name: "Subscriptions",
      icon: "🔁",
      total: "42.97",
      share: 0.026,
    },
    { key: "other", name: "Other", icon: null, total: "212.10", share: 0.13 },
  ],
  goals: [
    {
      id: "g1",
      name: "Emergency fund",
      icon: "🛟",
      saved: "1200.00",
      targetAmount: "3000.00",
      ratio: 0.4,
      reached: false,
      targetOn: "2027-06-30",
      monthlyNeeded: "225.00",
    },
    {
      id: "g2",
      name: "Trip to Japan",
      icon: "✈️",
      saved: "380.00",
      targetAmount: "2400.00",
      ratio: 0.158,
      reached: false,
      targetOn: null,
      monthlyNeeded: null,
    },
  ],
  debts: [
    {
      id: "d1",
      name: "Visa card",
      balance: "640.00",
      originalAmount: "1200.00",
      paidRatio: 0.467,
      nextDueOn: "2026-11-25",
      minimumPayment: "45.00",
      closed: false,
    },
    {
      id: "d2",
      name: "Laptop installments",
      balance: "1200.00",
      originalAmount: "1800.00",
      paidRatio: 0.333,
      nextDueOn: "2026-12-01",
      minimumPayment: "150.00",
      closed: false,
    },
  ],
  recent: [
    tx("t1", "expense", "18.50", "2026-11-19", "Lunch with Sam", {
      name: "Eating out",
      icon: "🍔",
    }),
    tx("t2", "expense", "64.30", "2026-11-18", null, {
      name: "Groceries",
      icon: "🛒",
    }),
    tx("t3", "transfer", "250.00", "2026-11-15", "To savings", null),
    tx("t4", "income", "1425.00", "2026-11-15", "Paycheck", {
      name: "Salary",
      icon: "💼",
    }),
    tx(
      "t5",
      "expense",
      "15.99",
      "2026-11-12",
      "Netflix",
      { name: "Subscriptions", icon: "🔁" },
      { fromRecurring: true },
    ),
  ],
  upcoming: [
    {
      id: "r1",
      kind: "expense",
      description: "Rent",
      amount: "800.00",
      nextDueOn: "2026-11-30",
      status: "soon",
    },
    {
      id: "r2",
      kind: "income",
      description: "Paycheck",
      amount: "1425.00",
      nextDueOn: "2026-11-20",
      status: "soon",
    },
  ],
};

const EMPTY_HOME: HomeData = {
  ...HOME,
  hasTransactions: false,
  hasPlan: false,
  totals: { income: "0.00", expenses: "0.00", net: "0.00" },
  changes: { income: null, expenses: null },
  savingsRate: null,
  balance: "0.00",
  accounts: [],
  saved: "0.00",
  debt: "0.00",
  netWorth: null,
  budget: null,
  trend: HOME.trend.map((t) => ({ ...t, income: "0.00", expenses: "0.00" })),
  spending: [],
  goals: [],
  debts: [],
  recent: [],
  upcoming: [],
};

const LONG = "Suscripciones y membresías profesionales compartidas";
const WORST_HOME: HomeData = {
  ...HOME,
  totals: { income: "1234567.89", expenses: "9876543.21", net: "-8641975.32" },
  changes: { income: null, expenses: 12.48 },
  savingsRate: -7,
  balance: "-12345678.90",
  netWorth: "-22345678.90",
  debt: "10000000.00",
  accounts: ACCOUNTS.map((a) => ({
    ...a,
    name: LONG.slice(0, 40),
    balance: "-1234567.89",
  })),
  budget: HOME.budget && {
    ...HOME.budget,
    name: LONG,
    usage: {
      ...HOME.budget.usage,
      lines: HOME.budget.usage.lines.map((l) => ({
        ...l,
        name: LONG,
        spent: "1234567.89",
        limit: "999999.99",
        remaining: "-234567.90",
      })),
    },
  },
  spending: HOME.spending.map((x, i) => ({
    ...x,
    name: i ? x.name : LONG,
    total: "1234567.89",
  })),
  goals: HOME.goals.map((x) => ({
    ...x,
    name: LONG,
    saved: "1234567.89",
    targetAmount: "9999999.99",
    reached: true,
  })),
  debts: HOME.debts.map((x) => ({ ...x, name: LONG, balance: "1234567.89" })),
  recent: HOME.recent.map((x) => ({
    ...x,
    description: LONG,
    amount: "1234567.89",
    account: { name: LONG },
  })),
  upcoming: HOME.upcoming.map((x) => ({
    ...x,
    description: LONG,
    amount: "1234567.89",
  })),
};

const REPORT: ReportView = {
  totals: { income: "29340.00", expenses: "20110.45", net: "9229.55" },
  previous: { income: "26100.00", expenses: "19870.00", net: "6230.00" },
  changes: { income: 0.124, expenses: 0.012, net: 0.481 },
  savingsRate: 0.315,
  months: [
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
    "11",
    "12",
  ].map((m, i) => ({
    month: `2026-${m}`,
    income: i < 11 ? (2500 + ((i * 137) % 600)).toFixed(2) : "0.00",
    expenses: i < 11 ? (1600 + ((i * 211) % 700)).toFixed(2) : "0.00",
    net: i < 11 ? (900 - ((i * 74) % 300)).toFixed(2) : "0.00",
    saved: i < 11 ? "150.00" : "0.00",
    debt: (2600 - Math.min(i, 10) * 76).toFixed(2),
  })),
  expenses: [
    {
      key: "rent",
      name: "Housing",
      current: "8800.00",
      previous: "8400.00",
      change: 0.048,
    },
    {
      key: "c1",
      name: "Groceries",
      current: "3420.10",
      previous: "3610.00",
      change: -0.053,
    },
    {
      key: "c2",
      name: "Eating out",
      current: "1880.35",
      previous: "1302.00",
      change: 0.444,
    },
    { key: "c5", name: "Gym", current: "0.00", previous: "360.00", change: -1 },
  ],
  income: [
    {
      key: "c5",
      name: "Salary",
      current: "26400.00",
      previous: "25200.00",
      change: 0.048,
    },
    {
      key: "c6",
      name: "Freelance",
      current: "2940.00",
      previous: "0.00",
      change: null,
    },
  ],
  savedInPeriod: "1650.00",
  debtNow: "1840.00",
  debtChange: "-760.00",
  hasDebts: true,
  hasGoals: true,
};

export default function PreviewPage({
  searchParams,
}: PageProps<"/dev/preview">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { screen } = await searchParams;
  // Destino que se resalta en la navegación.
  const path =
    typeof screen === "string" && !screen.startsWith("home")
      ? `/${screen}`
      : "/";

  const shell = (children: React.ReactNode) => (
    <AppShell
      sidebar={<AppSidebarFallback path={path} />}
      header={<AppHeader />}
      bottomNav={<BottomNavFallback path={path} />}
    >
      {children}
    </AppShell>
  );
  const welcome = (step: number, title: string, children: React.ReactNode) => (
    <WelcomeLayout params={Promise.resolve({})}>
      <Steps current={step} />
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <Card>{children}</Card>
    </WelcomeLayout>
  );

  const extra = typeof screen === "string" ? EXTRA_SCREENS[screen] : undefined;
  if (extra) return shell(extra());
  switch (screen) {
    case "sign-in":
    case "sign-up":
      return (
        <AuthLayout params={Promise.resolve({})}>
          {screen === "sign-in" ? (
            <SignInPage
              params={Promise.resolve({})}
              searchParams={Promise.resolve({})}
            />
          ) : (
            <SignUpPage />
          )}
        </AuthLayout>
      );
    case "home-empty":
      return shell(
        <HomeScreen
          displayName={null}
          currency="USD"
          period={{ kind: "month", month: MONTH }}
          currentMonth={MONTH}
          today={TODAY}
          hour={9}
          data={EMPTY_HOME}
          hasCategories={false}
        />,
      );
    // Peor caso realista: montos grandes y nombres largos.
    case "home-worst":
      return shell(
        <HomeScreen
          displayName="Aleksandra Wiśniewska-Kowalczyk"
          currency="USD"
          period={{ kind: "month", month: MONTH }}
          currentMonth={MONTH}
          today={TODAY}
          hour={20}
          data={WORST_HOME}
          hasCategories
        />,
      );
    case "reports":
      return shell(
        <>
          <PageHeader
            title="Reports"
            subtitle="How your money moves over time."
          />
          <ReportsScreen
            period={{ kind: "year", year: 2026 }}
            currentMonth={MONTH}
            currency="USD"
            data={REPORT}
          />
        </>,
      );
    case "add":
      return shell(
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
          <PageHeader
            title="New transaction"
            back={{ href: "/", label: "Back" }}
          />
          <Card>
            <TransactionForm
              action={createTransactionAction}
              currency="USD"
              symbol="$"
              today={TODAY}
              accounts={ACCOUNTS}
              categories={CATEGORIES}
              debts={[{ id: "d1", name: "Visa card", balance: "640.00" }]}
              back="/"
              initial={{
                kind: "expense",
                amount: "",
                occurredOn: TODAY,
                accountId: "a1",
                toAccountId: "a3",
                categoryId: "",
                debtId: "",
                description: "",
                note: "",
              }}
            />
          </Card>
        </div>,
      );
    case "welcome-1":
      return welcome(
        1,
        "Let's set up your space",
        <ProfileStep
          action={saveProfileStep}
          currencies={currencyOptions()}
          initial={{ displayName: "", currency: null, timezone: "UTC" }}
        />,
      );
    case "welcome-2":
      return welcome(
        2,
        "Where do you keep your money?",
        <AccountForm action={createAccountStep} currencySymbol="$" />,
      );
    case "welcome-3":
      return welcome(
        3,
        "How does your money move?",
        <CategoriesStep
          action={saveCategoriesStep}
          suggestions={CATEGORY_SUGGESTIONS}
        />,
      );
    case "settings":
      return shell(
        <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <Card>
            <ProfileSettingsForm
              action={updateProfileAction}
              initial={{
                displayName: "Alex",
                currency: "USD",
                timezone: "America/Managua",
              }}
              currencies={currencyOptions()}
              timeZones={Intl.supportedValuesOf("timeZone")}
              currencyLocked
            />
          </Card>
        </div>,
      );
    default:
      return shell(
        <HomeScreen
          displayName="Alex"
          currency="USD"
          period={{ kind: "month", month: MONTH }}
          currentMonth={MONTH}
          today={TODAY}
          hour={9}
          data={HOME}
          hasCategories
        />,
      );
  }
}
