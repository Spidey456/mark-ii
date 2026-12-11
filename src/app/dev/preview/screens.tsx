// Vistas previas de las pantallas cuyo contenido vive en su página (piden datos a la base).
// Arman lo mismo con las piezas reales y datos de EJEMPLO, para revisar el diseño.

import type { ReactNode } from "react";
import { ActivityFilters } from "@/components/activity-filters";
import { AreaTrend } from "@/components/charts";
import { ActionButton, ConfirmButton } from "@/components/confirm-button";
import {
  IconArchive,
  IconPlus,
  IconRepeat,
  IconTarget,
  IconTrash,
  IconWallet,
} from "@/components/icons";
import {
  CategoryRow,
  NewCategoryForm,
  RecordForm,
} from "@/components/manage-forms";
import { PeriodPicker } from "@/components/period-picker";
import { DebtRow, GoalRow, UsageRow } from "@/components/plan-cards";
import {
  BudgetForm,
  ContributionForm,
  DebtForm,
  GoalForm,
  PaymentForm,
} from "@/components/plan-forms";
import { PlanTabs } from "@/components/plan-tabs";
import { TransactionList } from "@/components/transaction-list";
import {
  Badge,
  Card,
  CardTitle,
  Disclosure,
  EmptyState,
  LinkButton,
  Notice,
  PageHeader,
  ProgressBar,
  RowIcon,
} from "@/components/ui";
import type { FormState } from "@/lib/forms";
import { money } from "@/lib/format";

const TODAY = "2026-11-19";

/** Nada se guarda desde la vista previa. */
async function noop(): Promise<FormState> {
  "use server";
  return { error: null, fields: {} };
}

const accounts = [
  { id: "a1", name: "Main bank", type: "bank" as const, balance: "2480.35" },
  { id: "a2", name: "Wallet cash", type: "cash" as const, balance: "64.00" },
];
const categories = [
  { id: "c1", kind: "expense" as const, name: "Groceries", icon: "🛒" },
  { id: "c2", kind: "expense" as const, name: "Eating out", icon: "🍔" },
  { id: "c5", kind: "income" as const, name: "Salary", icon: "💼" },
];
const tx = (
  id: string,
  kind: "income" | "expense",
  amount: string,
  occurredOn: string,
  description: string,
  icon: string,
) => ({
  id,
  kind,
  amount,
  occurredOn,
  account: { name: "Main bank" },
  toAccount: null,
  category: { name: "Groceries", icon },
  debt: null,
  fromRecurring: id === "t3",
  description,
});
const transactions = [
  tx("t1", "expense", "18.50", "2026-11-19", "Lunch with Sam", "🍔"),
  tx("t2", "expense", "64.30", "2026-11-18", "Weekly shop", "🛒"),
  tx("t3", "income", "1425.00", "2026-11-15", "Paycheck", "💼"),
  tx("t4", "expense", "15.99", "2026-11-12", "Netflix", "🔁"),
];
const usage = (
  spent: string,
  limit: string,
  remaining: string,
  ratio: number,
  status: "ok" | "warning" | "over",
) => ({ spent, limit, remaining, ratio, status });
const goal = {
  id: "g1",
  name: "Emergency fund",
  icon: "🛟",
  saved: "1200.00",
  targetAmount: "3000.00",
  ratio: 0.4,
  reached: false,
  targetOn: "2027-06-30",
  monthlyNeeded: "225.00",
};
const debt = {
  id: "d1",
  name: "Visa card",
  balance: "640.00",
  originalAmount: "1200.00",
  paidRatio: 0.467,
  nextDueOn: "2026-11-10",
  minimumPayment: "45.00",
  closed: false,
};

const GRID =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-4";
const page = (children: ReactNode, width = "max-w-3xl") => (
  <div className={`mx-auto flex w-full ${width} flex-col gap-6`}>
    {children}
  </div>
);
const plan = (
  tab: "/budgets" | "/goals" | "/debts",
  action: string,
  children: ReactNode,
) =>
  page(
    <>
      <PageHeader
        title="Plan"
        action={
          <LinkButton href={`${tab}/new`} className="min-h-10 px-4 text-sm">
            <IconPlus className="size-4" /> {action}
          </LinkButton>
        }
      />
      <PlanTabs active={tab} />
      {children}
    </>,
    "max-w-5xl",
  );

export const EXTRA_SCREENS: Record<string, () => ReactNode> = {
  activity: () => (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Activity"
        action={
          <LinkButton
            href="/recurring"
            variant="secondary"
            className="min-h-10 px-4 text-sm"
          >
            <IconRepeat className="size-4" /> Recurring
          </LinkButton>
        }
      />
      <PeriodPicker
        period={{ kind: "month", month: "2026-11" }}
        basePath="/activity"
        currentMonth="2026-11"
      />
      <ActivityFilters
        params={{ screen: "activity" }}
        accounts={accounts}
        categories={categories}
      />
      <Card className="flex flex-col gap-4">
        <dl className="figures grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-muted">In</dt>
            <dd className="text-lg font-semibold text-income">+$1,425.00</dd>
          </div>
          <div>
            <dt className="text-muted">Out</dt>
            <dd className="text-lg font-semibold">−$98.79</dd>
          </div>
          <div>
            <dt className="text-muted">4 items</dt>
            <dd className="text-lg font-semibold text-ink-2">—</dd>
          </div>
        </dl>
        <TransactionList
          items={transactions}
          currency="USD"
          today={TODAY}
          back="/activity"
        />
      </Card>
    </div>
  ),

  budgets: () =>
    plan(
      "/budgets",
      "New budget",
      <div className={GRID}>
        <Card className="flex flex-col gap-4">
          <CardTitle href="/budgets" linkLabel="Details" hint="This month">
            Monthly budget
          </CardTitle>
          <UsageRow
            label="All spending"
            usage={usage("1634.72", "2000.00", "365.28", 0.817, "warning")}
            currency="USD"
            big
          />
          <UsageRow
            label="Eating out"
            icon="🍔"
            usage={usage("171.25", "150.00", "-21.25", 1.14, "over")}
            currency="USD"
          />
        </Card>
        <Card className="flex flex-col gap-3">
          <CardTitle hint="How each month went against its budget">
            Last 6 months
          </CardTitle>
          <div className="flex gap-2">
            <Badge>Ended</Badge>
            <Badge tone="warning">82%</Badge>
            <Badge tone="expense">114%</Badge>
            <Badge tone="income">70%</Badge>
          </div>
        </Card>
        <Disclosure summary="Edit budget" open>
          <BudgetForm
            action={noop}
            symbol="$"
            categories={categories.filter((c) => c.kind === "expense")}
            submitLabel="Save changes"
            lockPeriod
            initial={{
              name: "Monthly budget",
              period: "monthly",
              startsOn: "2026-06-01",
              endsOn: "",
              totalLimit: "2000.00",
              lines: [{ categoryId: "c1", amount: "450.00" }],
            }}
          />
        </Disclosure>
      </div>,
    ),

  "budgets-empty": () =>
    plan(
      "/budgets",
      "New budget",
      <EmptyState
        icon={<IconTarget className="size-6" />}
        title="No budgets yet"
        action={
          <LinkButton href="/budgets/new">
            <IconPlus /> Create a budget
          </LinkButton>
        }
      >
        Budgets are optional. Set a monthly limit — for everything, for a few
        categories, or both — or one for a trip or the holidays.
      </EmptyState>,
    ),

  goals: () =>
    plan(
      "/goals",
      "New goal",
      <div className={GRID}>
        <Card className="flex flex-col gap-1">
          <p className="text-sm font-medium text-ink-2">
            Saved toward your goals
          </p>
          <p className="figures text-4xl font-semibold tracking-tight">
            {money("1200.00", "USD")}
          </p>
          <p className="text-sm text-muted">
            of $3,000.00 across 1 goal · money set aside, still in your accounts
          </p>
        </Card>
        <Card>
          <GoalRow goal={goal} currency="USD" today={TODAY} />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardTitle>Update your savings</CardTitle>
          <ContributionForm
            action={noop}
            symbol="$"
            today={TODAY}
            clientRef="preview"
            canWithdraw
          />
        </Card>
      </div>,
    ),

  "goal-new": () =>
    page(
      <Card>
        <GoalForm
          action={noop}
          symbol="$"
          accounts={accounts}
          submitLabel="Create goal"
          initial={{
            name: "",
            icon: "🎯",
            targetAmount: "",
            targetOn: "",
            accountId: "",
            description: "",
          }}
        />
      </Card>,
    ),

  debts: () =>
    plan(
      "/debts",
      "Add debt",
      <div className={GRID}>
        <Card>
          <DebtRow debt={debt} currency="USD" today={TODAY} />
        </Card>
        <Card className="flex flex-col gap-3">
          <CardTitle>Balance over time</CardTitle>
          <AreaTrend
            data={[
              { month: "2026-08", value: "980.00" },
              { month: "2026-09", value: "860.00" },
              { month: "2026-10", value: "740.00" },
              { month: "2026-11", value: "640.00" },
            ]}
            currency="USD"
            label="Balance"
          />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardTitle hint="It's recorded as an expense from your account, and lowers this balance.">
            Record a payment
          </CardTitle>
          <PaymentForm
            action={noop}
            symbol="$"
            currency="USD"
            debtId="d1"
            accounts={accounts}
            today={TODAY}
            clientRef="preview"
            back="/debts"
            suggested="45.00"
          />
        </Card>
        <Disclosure summary="Edit details" open>
          <DebtForm
            action={noop}
            symbol="$"
            submitLabel="Save changes"
            editing
            initial={{
              name: "Visa card",
              type: "credit_card",
              originalAmount: "1200.00",
              openingBalance: "1200.00",
              openedOn: "2026-05-01",
              interestRate: "24",
              paymentFrequency: "",
              dueOn: "2026-11-10",
              minimumPayment: "45.00",
              notes: "",
            }}
          />
        </Disclosure>
      </div>,
    ),

  accounts: () =>
    page(
      <>
        <PageHeader
          title="Main bank"
          subtitle="Checking"
          back={{ href: "/accounts", label: "Accounts" }}
          action={<Badge>Archived</Badge>}
        />
        <Card className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-ink-2">
              Total balance · today
            </p>
            <p className="figures text-4xl font-semibold tracking-tight text-expense">
              −$2,544.35
            </p>
          </div>
          <div className="flex items-center gap-3">
            <RowIcon>
              <IconWallet />
            </RowIcon>
            <span className="flex-1 font-medium">Main bank</span>
            <span className="figures font-semibold">$2,480.35</span>
          </div>
          <ProgressBar ratio={0.4} label="Example" />
        </Card>
        <Notice>This was recorded from a recurring item.</Notice>
        <Notice tone="error">That email and password don&apos;t match.</Notice>
        <Notice tone="success">New link sent.</Notice>
        <div className="flex flex-wrap gap-3">
          <ActionButton action={noop}>
            <IconArchive /> Archive account
          </ActionButton>
          <ConfirmButton action={noop}>
            <IconTrash /> Delete
          </ConfirmButton>
        </div>
        <p className="-mt-3 text-sm text-muted">
          Archiving hides it from forms and your total balance. Its history
          stays.
        </p>
      </>,
    ),

  categories: () =>
    page(
      <>
        <PageHeader
          title="Categories"
          subtitle="Yours to name and organize."
          back={{ href: "/settings", label: "Settings" }}
        />
        <Card className="flex flex-col gap-4">
          <h2 className="font-semibold">New category</h2>
          <NewCategoryForm action={noop} />
        </Card>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
          {(["expense", "income"] as const).map((kind) => (
            <Card key={kind} className="flex flex-col gap-1">
              <h2 className="font-semibold">
                {kind === "expense" ? "Money out" : "Money in"}
              </h2>
              <ul className="flex flex-col divide-y divide-line">
                {categories
                  .filter((c) => c.kind === kind)
                  .map((c) => (
                    <CategoryRow
                      key={c.id}
                      category={{ ...c, archived: false }}
                      update={noop}
                      archive={noop}
                      remove={noop}
                    />
                  ))}
              </ul>
            </Card>
          ))}
        </div>
      </>,
    ),

  recurring: () =>
    page(
      <>
        <PageHeader
          title="Recurring"
          subtitle="Things that repeat — record each one with a tap."
          back={{ href: "/activity", label: "Activity" }}
        />
        <Card className="flex flex-col gap-4">
          <h2 className="font-semibold">To record</h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
            <div>
              <p className="font-medium">Rent</p>
              <p className="text-sm font-medium text-expense">
                2 days late · Main bank
              </p>
            </div>
            <RecordForm
              action={noop}
              symbol="$"
              currency="USD"
              accounts={accounts}
              occurrenceOn={TODAY}
              amount="800.00"
              accountId="a1"
              today={TODAY}
              clientRef="preview"
              back="/recurring"
              compact
            />
          </div>
        </Card>
      </>,
    ),
};
