// Suite de aislamiento, reglas de la base y cálculos. Uso: npm run test:isolation
//
// Crea dos usuarios SINTÉTICOS (A y B) dentro de transacciones que se deshacen al final:
// no queda ningún rastro en la base. Comprueba:
//   1. La BASE rechaza datos imposibles y referencias cruzadas entre usuarios.
//   2. Los SERVICIOS nunca devuelven ni tocan datos de otro usuario.
//   3. Los CÁLCULOS: saldos SQL = dominio, deudas, metas, recurrentes, presupuestos, reportes.

import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { accountBalance } from "../src/domain/ledger";
import { Decimal } from "../src/domain/money";
import type { Transaction } from "../src/domain/types";
import {
  accountInput,
  budgetInput,
  contributionInput,
  debtInput,
  goalInput,
  recordOccurrenceInput,
  recurringInput,
  transactionInput,
} from "../src/lib/validation";
import { isoDateToDb } from "../src/server/dto";
import { NotFoundError, ValidationError } from "../src/server/errors";
import { createPrismaClient, type Db } from "../src/server/prisma";
import {
  createAccount,
  deleteAccount,
  getAccount,
  listAccounts,
} from "../src/server/services/accounts";
import {
  createBudget,
  listBudgets,
  measureBudget,
  updateBudget,
} from "../src/server/services/budgets";
import {
  createCategories,
  listCategories,
} from "../src/server/services/categories";
import {
  addDebtCharge,
  createDebt,
  deleteDebt,
  getDebt,
  listDebts,
} from "../src/server/services/debts";
import {
  addContribution,
  createGoal,
  getGoal,
  listGoals,
} from "../src/server/services/goals";
import { getDashboard, getReport } from "../src/server/services/insights";
import { getProfile, saveProfile } from "../src/server/services/profile";
import {
  createRecurring,
  getRecurring,
  listRecurring,
  recordOccurrence,
  skipOccurrence,
} from "../src/server/services/recurring";
import { periodTotals } from "../src/server/services/reports";
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from "../src/server/services/transactions";

loadEnvConfig(process.cwd(), false, { info() {}, error() {} });

const ROLLBACK = "ROLLBACK";
const TODAY = "2026-11-19";
let failures = 0;
const ok = (text: string) => console.log(`  ✓ ${text}`);
const fail = (text: string) => {
  failures += 1;
  console.log(`  ✗ ${text}`);
};
const check = (condition: boolean, text: string, detail = "") =>
  condition ? ok(text) : fail(detail ? `${text} — ${detail}` : text);

/** ¿La llamada falla con este tipo de error? */
async function rejects(
  fn: () => Promise<unknown>,
  type: typeof NotFoundError | typeof ValidationError,
): Promise<boolean> {
  try {
    await fn();
    return false;
  } catch (error) {
    return error instanceof type;
  }
}

/** Dos usuarios con perfil, dos/una cuentas, categorías, una deuda y una meta (de A). */
async function setup(db: Db) {
  const users = { a: randomUUID(), b: randomUUID() };
  for (const userId of Object.values(users)) {
    await saveProfile(db, userId, {
      displayName: null,
      currency: "USD",
      timezone: "America/Managua",
    });
  }
  const account = (userId: string, name: string) =>
    createAccount(
      db,
      userId,
      accountInput.parse({ name, type: "bank", openedOn: "2026-11-01" }),
    );
  const accounts = {
    a1: await account(users.a, "A Bank"),
    a2: await account(users.a, "A Cash"),
    b1: await account(users.b, "B Bank"),
  };
  await createCategories(db, users.a, [
    { kind: "expense", name: "Food", icon: null, color: null },
    { kind: "income", name: "Salary", icon: null, color: null },
  ]);
  await createCategories(db, users.b, [
    { kind: "expense", name: "B Food", icon: null, color: null },
  ]);
  const cats = await listCategories(db, users.a);
  const catA = cats.find((c) => c.kind === "expense")!;
  const salaryA = cats.find((c) => c.kind === "income")!;
  const [catB] = await listCategories(db, users.b);
  const debtA = await createDebt(
    db,
    users.a,
    debtInput.parse({
      name: "A Visa",
      type: "credit_card",
      originalAmount: "1000",
      openedOn: "2026-10-01",
    }),
  );
  const goalA = await createGoal(
    db,
    users.a,
    goalInput.parse({ name: "A Trip", targetAmount: "1200" }),
  );
  return { users, accounts, catA, salaryA, catB, debtA, goalA };
}
type Setup = Awaited<ReturnType<typeof setup>>;

/** Corre `fn` en una transacción y SIEMPRE la deshace. */
async function inRollback<T>(
  prisma: ReturnType<typeof createPrismaClient>,
  fn: (db: Db) => Promise<T>,
): Promise<T> {
  let result: T | undefined;
  try {
    await prisma.$transaction(
      async (tx) => {
        result = await fn(tx);
        throw new Error(ROLLBACK);
      },
      { timeout: 120_000, maxWait: 10_000 },
    );
  } catch (error) {
    if (!(error instanceof Error && error.message === ROLLBACK)) throw error;
  }
  return result as T;
}

const tx = (s: Setup, user: "a" | "b", data: Record<string, unknown>) => ({
  userId: s.users[user],
  occurredOn: isoDateToDb("2026-11-10"),
  amount: "5",
  ...data,
});

async function main() {
  const prisma = createPrismaClient(process.env.DIRECT_URL);
  try {
    // ── 1 ─────────────────────────────────────────────────────────────────
    console.log("\n1. The database rejects impossible or cross-user data");
    const attempts: [string, RegExp, (db: Db, s: Setup) => Promise<unknown>][] =
      [
        [
          "B records a transaction on A's account",
          /transactions_user_id_account_id_fkey/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "b", {
                kind: "expense",
                accountId: s.accounts.a1.id,
              }) as never,
            }),
        ],
        [
          "B transfers into A's account (mirror column pointing at A)",
          /transactions_to_account_same_user/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "b", {
                kind: "transfer",
                accountId: s.accounts.b1.id,
                toAccountUserId: s.users.a,
                toAccountId: s.accounts.a1.id,
              }) as never,
            }),
        ],
        [
          "B transfers into A's account (mirror column honest)",
          /transactions_to_account_user_id_to_account_id_fkey/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "b", {
                kind: "transfer",
                accountId: s.accounts.b1.id,
                toAccountUserId: s.users.b,
                toAccountId: s.accounts.a1.id,
              }) as never,
            }),
        ],
        [
          "B uses A's category",
          /transactions_category_user_id_category_id_fkey/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "b", {
                kind: "expense",
                accountId: s.accounts.b1.id,
                categoryUserId: s.users.b,
                categoryId: s.catA.id,
              }) as never,
            }),
        ],
        [
          "B links a payment to A's debt",
          /transactions_debt_user_id_debt_id_fkey/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "b", {
                kind: "expense",
                accountId: s.accounts.b1.id,
                debtUserId: s.users.b,
                debtId: s.debtA.id,
              }) as never,
            }),
        ],
        [
          "an income marked as a debt payment",
          /transactions_debt_only_on_expenses/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "a", {
                kind: "income",
                accountId: s.accounts.a1.id,
                debtUserId: s.users.a,
                debtId: s.debtA.id,
              }) as never,
            }),
        ],
        [
          "B adds a charge to A's debt",
          /debt_adjustments_user_id_debt_id_fkey/,
          (db, s) =>
            db.debtAdjustment.create({
              data: {
                userId: s.users.b,
                debtId: s.debtA.id,
                amount: "10",
                occurredOn: isoDateToDb("2026-11-10"),
              },
            }),
        ],
        [
          "B contributes to A's goal",
          /goal_contributions_user_id_goal_id_fkey/,
          (db, s) =>
            db.goalContribution.create({
              data: {
                userId: s.users.b,
                goalId: s.goalA.id,
                amount: "10",
                occurredOn: isoDateToDb("2026-11-10"),
              },
            }),
        ],
        [
          "B links a goal to A's account",
          /savings_goals_account_user_id_account_id_fkey/,
          (db, s) =>
            db.savingsGoal.create({
              data: {
                userId: s.users.b,
                name: "X",
                targetAmount: "10",
                accountUserId: s.users.b,
                accountId: s.accounts.a1.id,
              },
            }),
        ],
        [
          "B budgets with A's category",
          /budget_lines_user_id_category_id_fkey/,
          async (db, s) => {
            const budget = await db.budget.create({
              data: {
                userId: s.users.b,
                name: "B",
                period: "monthly",
                startsOn: isoDateToDb("2026-11-01"),
              },
            });
            await db.budgetLine.create({
              data: {
                userId: s.users.b,
                budgetId: budget.id,
                categoryId: s.catA.id,
                amount: "50",
              },
            });
          },
        ],
        [
          "B's recurring item on A's account",
          /recurring_templates_user_id_account_id_fkey/,
          (db, s) =>
            db.recurringTemplate.create({
              data: {
                userId: s.users.b,
                kind: "expense",
                description: "X",
                amount: "5",
                accountId: s.accounts.a1.id,
                frequency: "monthly",
                startOn: isoDateToDb("2026-11-01"),
                nextDueOn: isoDateToDb("2026-11-01"),
              },
            }),
        ],
        [
          "the same recurring occurrence recorded twice",
          /recurring_id_occurrence_on|Unique constraint/i,
          async (db, s) => {
            const r = await createRecurring(
              db,
              s.users.a,
              recurringInput.parse({
                kind: "expense",
                description: "Rent",
                amount: "500",
                accountId: s.accounts.a1.id,
                frequency: "monthly",
                startOn: "2026-11-01",
              }),
            );
            const row = tx(s, "a", {
              kind: "expense",
              accountId: s.accounts.a1.id,
              recurringUserId: s.users.a,
              recurringId: r.id,
              occurrenceOn: isoDateToDb("2026-11-01"),
            });
            await db.transaction.create({ data: row as never });
            await db.transaction.create({ data: row as never });
          },
        ],
        [
          "a transfer to the same account",
          /transactions_transfer_not_to_itself/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "a", {
                kind: "transfer",
                accountId: s.accounts.a1.id,
                toAccountUserId: s.users.a,
                toAccountId: s.accounts.a1.id,
              }) as never,
            }),
        ],
        [
          "a monthly budget that doesn't start on day 1",
          /budgets_monthly_whole_months/,
          (db, s) =>
            db.budget.create({
              data: {
                userId: s.users.a,
                name: "Bad",
                period: "monthly",
                startsOn: isoDateToDb("2026-11-15"),
              },
            }),
        ],
        [
          "a goal contribution of zero",
          /goal_contributions_amount_not_zero/,
          (db, s) =>
            db.goalContribution.create({
              data: {
                userId: s.users.a,
                goalId: s.goalA.id,
                amount: "0",
                occurredOn: isoDateToDb("2026-11-10"),
              },
            }),
        ],
        [
          "an amount of zero",
          /transactions_amount_positive/,
          (db, s) =>
            db.transaction.create({
              data: tx(s, "a", {
                kind: "income",
                accountId: s.accounts.a1.id,
                amount: "0",
              }) as never,
            }),
        ],
        [
          "a made-up currency code",
          /profiles_currency_iso/,
          (db) =>
            db.profile.create({
              data: { userId: randomUUID(), currency: "usd", timezone: "UTC" },
            }),
        ],
      ];

    for (const [name, expected, attempt] of attempts) {
      try {
        await inRollback(prisma, async (db) => {
          await attempt(db, await setup(db));
          throw new Error("ACCEPTED");
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message === "ACCEPTED") fail(`${name}: the database ACCEPTED it`);
        else if (expected.test(message))
          ok(`${name}: rejected (${message.match(expected)?.[0]})`);
        else
          fail(`${name}: failed for another reason: ${message.split("\n")[0]}`);
      }
    }

    // ── 2 ─────────────────────────────────────────────────────────────────
    console.log("\n2. Services never cross users");
    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const { a, b } = s.users;
      const mine = await createTransaction(
        db,
        a,
        transactionInput.parse({
          kind: "expense",
          amount: "20",
          occurredOn: "2026-11-10",
          accountId: s.accounts.a1.id,
          categoryId: s.catA.id,
        }),
      );
      const recurring = await createRecurring(
        db,
        a,
        recurringInput.parse({
          kind: "income",
          description: "Pay",
          amount: "900",
          accountId: s.accounts.a1.id,
          frequency: "monthly",
          startOn: "2026-11-15",
        }),
      );

      const bAccounts = await listAccounts(db, b);
      check(
        bAccounts.length === 1 &&
          !bAccounts.some((x) => x.name.startsWith("A ")),
        "B's account list has only B's account",
      );
      check(
        (await listCategories(db, b)).every((c) => c.name.startsWith("B ")),
        "B doesn't see A's categories",
      );
      check(
        (await listTransactions(db, b, { limit: 50 })).items.length === 0,
        "B's history has none of A's transactions",
      );
      check(
        (await listDebts(db, b, TODAY)).length === 0 &&
          (await listGoals(db, b, TODAY)).length === 0 &&
          (await listRecurring(db, b, TODAY)).length === 0,
        "B sees none of A's debts, goals or recurring items",
      );
      check(
        await rejects(() => getTransaction(db, b, mine.id), NotFoundError),
        "B opening A's transaction → not found",
      );
      check(
        await rejects(
          () =>
            updateTransaction(
              db,
              b,
              mine.id,
              transactionInput.parse({
                kind: "expense",
                amount: "1",
                occurredOn: "2026-11-10",
                accountId: s.accounts.b1.id,
              }),
            ),
          NotFoundError,
        ),
        "B editing A's transaction → not found",
      );
      check(
        await rejects(() => deleteTransaction(db, b, mine.id), NotFoundError),
        "B deleting A's transaction → not found (and it still exists)",
      );
      check(
        await rejects(
          () =>
            createTransaction(
              db,
              b,
              transactionInput.parse({
                kind: "expense",
                amount: "1",
                occurredOn: "2026-11-10",
                accountId: s.accounts.a1.id,
              }),
            ),
          ValidationError,
        ),
        "B spending from A's account → rejected",
      );
      check(
        await rejects(
          () =>
            createTransaction(
              db,
              b,
              transactionInput.parse({
                kind: "expense",
                amount: "1",
                occurredOn: "2026-11-10",
                accountId: s.accounts.b1.id,
                debtId: s.debtA.id,
              }),
            ),
          ValidationError,
        ),
        "B paying A's debt → rejected",
      );
      check(
        (await rejects(
          () => getAccount(db, b, s.accounts.a1.id),
          NotFoundError,
        )) &&
          (await rejects(
            () => getDebt(db, b, s.debtA.id, TODAY),
            NotFoundError,
          )) &&
          (await rejects(
            () => getGoal(db, b, s.goalA.id, TODAY),
            NotFoundError,
          )) &&
          (await rejects(
            () => getRecurring(db, b, recurring.id, TODAY),
            NotFoundError,
          )),
        "B opening A's account, debt, goal or recurring item → not found",
      );
      check(
        await rejects(
          () =>
            addContribution(
              db,
              b,
              s.goalA.id,
              contributionInput.parse({
                direction: "add",
                amount: "5",
                occurredOn: "2026-11-10",
              }),
            ),
          NotFoundError,
        ),
        "B contributing to A's goal → not found",
      );
      check(
        await rejects(
          () =>
            recordOccurrence(
              db,
              b,
              recurring.id,
              recordOccurrenceInput.parse({
                occurrenceOn: "2026-11-15",
                amount: "900",
                occurredOn: "2026-11-15",
                accountId: s.accounts.b1.id,
              }),
            ),
          NotFoundError,
        ),
        "B recording A's recurring item → not found",
      );
      check(
        await rejects(
          () =>
            createBudget(
              db,
              b,
              budgetInput.parse({
                name: "B",
                period: "monthly",
                lines: [{ categoryId: s.catA.id, amount: "50" }],
              }),
              "2026-11",
            ),
          ValidationError,
        ),
        "B budgeting with A's category → rejected",
      );
      check(
        (await rejects(() => deleteDebt(db, b, s.debtA.id), NotFoundError)) &&
          (await listDebts(db, a, TODAY)).length === 1,
        "B deleting A's debt → not found (A still has it)",
      );
      check(
        (await getProfile(db, randomUUID())) === null,
        "a user without profile gets none (not someone else's)",
      );
      check(
        await rejects(() => getTransaction(db, a, "not-a-uuid"), NotFoundError),
        "a malformed id → not found (not a server error)",
      );
    });

    // ── 3 ─────────────────────────────────────────────────────────────────
    console.log("\n3. Calculations are exact");

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      let seed = 7;
      const random = () => {
        seed = (seed * 1103515245 + 12345) % 2 ** 31;
        return seed / 2 ** 31;
      };
      const mine = [s.accounts.a1.id, s.accounts.a2.id];
      const domainTxs: Transaction[] = [];
      for (let i = 0; i < 60; i++) {
        const kinds = ["income", "expense", "transfer"] as const;
        const kind = kinds[Math.floor(random() * 3)];
        const from = mine[Math.floor(random() * 2)];
        const to = mine.find((id) => id !== from)!;
        const amount = (random() * 300 + 0.01).toFixed(2);
        const row = await db.transaction.create({
          data: {
            userId: s.users.a,
            kind,
            occurredOn: isoDateToDb("2026-11-15"),
            amount,
            accountId: from,
            ...(kind === "transfer"
              ? { toAccountUserId: s.users.a, toAccountId: to }
              : {}),
          },
        });
        domainTxs.push({
          id: row.id,
          kind,
          amount: new Decimal(amount),
          accountId: from,
          toAccountId: kind === "transfer" ? to : null,
          occurredOn: "2026-11-15",
          categoryId: null,
        });
      }
      await db.transaction.create({
        data: tx(s, "b", {
          kind: "income",
          accountId: s.accounts.b1.id,
          amount: "999",
        }) as never,
      });
      for (const account of await listAccounts(db, s.users.a)) {
        const expected = accountBalance(
          { id: account.id, initialBalance: new Decimal(0) },
          domainTxs,
        ).toFixed(2);
        check(
          account.balance === expected,
          `${account.name}: SQL balance ${account.balance} = domain ${expected}`,
        );
      }
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const base = { occurredOn: "2026-11-10", accountId: s.accounts.a1.id };
      await createTransaction(
        db,
        a,
        transactionInput.parse({ ...base, kind: "income", amount: "1000" }),
      );
      await createTransaction(
        db,
        a,
        transactionInput.parse({ ...base, kind: "expense", amount: "250" }),
      );
      const before = await periodTotals(db, a, "2026-11-01", "2026-11-30");
      await createTransaction(
        db,
        a,
        transactionInput.parse({
          ...base,
          kind: "transfer",
          amount: "400",
          toAccountId: s.accounts.a2.id,
        }),
      );
      const after = await periodTotals(db, a, "2026-11-01", "2026-11-30");
      check(
        before.income.eq(after.income) && before.expenses.eq(after.expenses),
        "a transfer changes neither income nor expenses",
        `${before.income}/${before.expenses} → ${after.income}/${after.expenses}`,
      );
      const total = (await listAccounts(db, a)).reduce(
        (t, x) => t.plus(x.balance),
        new Decimal(0),
      );
      check(
        total.toFixed(2) === "750.00",
        "…and the total balance stays 750.00",
        total.toFixed(2),
      );

      const ref = randomUUID();
      const input = transactionInput.parse({
        ...base,
        kind: "expense",
        amount: "9.99",
        clientRef: ref,
      });
      const first = await createTransaction(db, a, input);
      const second = await createTransaction(db, a, input);
      check(first.id === second.id, "a double-submitted form saves once");

      check(
        await rejects(
          () =>
            createTransaction(
              db,
              a,
              transactionInput.parse({
                ...base,
                kind: "income",
                amount: "5",
                categoryId: s.catA.id,
              }),
            ),
          ValidationError,
        ),
        "an income can't use an expense category",
      );
      check(
        await rejects(
          () => deleteAccount(db, a, s.accounts.a1.id),
          ValidationError,
        ),
        "an account with history can't be deleted (archive instead)",
      );
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const pay = (amount: string) =>
        createTransaction(
          db,
          a,
          transactionInput.parse({
            kind: "expense",
            amount,
            occurredOn: "2026-11-05",
            accountId: s.accounts.a1.id,
            debtId: s.debtA.id,
          }),
        );
      await pay("300");
      await addDebtCharge(db, a, s.debtA.id, {
        amount: new Decimal("25.50"),
        occurredOn: "2026-11-06",
        note: "Interest",
        clientRef: null,
      });
      const { debt, events } = await getDebt(db, a, s.debtA.id, TODAY);
      check(
        debt.balance === "725.50" && events.length === 2,
        "debt: 1000 − 300 paid + 25.50 interest = 725.50",
        debt.balance,
      );
      check(
        await rejects(() => pay("800"), ValidationError),
        "paying more than you owe is rejected",
      );
      const payment = (
        await listTransactions(db, a, { debtId: s.debtA.id, limit: 5 })
      ).items[0];
      check(
        payment.description === "A Visa payment",
        "a payment gets a readable description",
      );
      await deleteDebt(db, a, s.debtA.id);
      const kept = await getTransaction(db, a, payment.id);
      check(
        kept.debt === null && kept.amount === "300.00",
        "deleting a debt keeps its payments as expenses",
      );
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const move = (direction: "add" | "withdraw", amount: string) =>
        addContribution(
          db,
          a,
          s.goalA.id,
          contributionInput.parse({
            direction,
            amount,
            occurredOn: "2026-11-10",
          }),
        );
      await move("add", "500");
      await move("withdraw", "120");
      const { goal } = await getGoal(db, a, s.goalA.id, TODAY);
      check(
        goal.saved === "380.00" && goal.remaining === "820.00",
        "goal: 500 saved − 120 withdrawn = 380, 820 to go",
        `${goal.saved} / ${goal.remaining}`,
      );
      check(
        await rejects(() => move("withdraw", "400"), ValidationError),
        "withdrawing more than saved is rejected",
      );
      const balance = (await getAccount(db, a, s.accounts.a1.id)).balance;
      check(balance === "0.00", "saving for a goal doesn't move account money");
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const r = await createRecurring(
        db,
        a,
        recurringInput.parse({
          kind: "expense",
          description: "Rent",
          amount: "500",
          accountId: s.accounts.a1.id,
          categoryId: s.catA.id,
          frequency: "monthly",
          startOn: "2026-10-31",
        }),
      );
      const record = (occurrenceOn: string, amount: string) =>
        recordOccurrence(
          db,
          a,
          r.id,
          recordOccurrenceInput.parse({
            occurrenceOn,
            amount,
            occurredOn: occurrenceOn,
            accountId: s.accounts.a1.id,
          }),
        );
      await record("2026-10-31", "500");
      let item = await getRecurring(db, a, r.id, TODAY);
      check(
        item.nextDueOn === "2026-11-30",
        "recording Oct 31 moves the next one to Nov 30",
        item.nextDueOn,
      );
      check(
        await rejects(() => record("2026-10-31", "500"), ValidationError),
        "the same occurrence can't be recorded twice",
      );
      await skipOccurrence(db, a, r.id, "2026-11-30");
      item = await getRecurring(db, a, r.id, TODAY);
      check(
        item.nextDueOn === "2026-12-31",
        "skipping Nov 30 → Dec 31 (back to the 31st)",
        item.nextDueOn,
      );
      const recorded = await listTransactions(db, a, { limit: 10 });
      check(
        recorded.items.length === 1 && recorded.items[0].fromRecurring,
        "only the recorded occurrence became a transaction",
      );
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const spend = (
        amount: string,
        occurredOn: string,
        categoryId: string | null,
      ) =>
        createTransaction(
          db,
          a,
          transactionInput.parse({
            kind: "expense",
            amount,
            occurredOn,
            accountId: s.accounts.a1.id,
            categoryId,
          }),
        );
      await spend("320", "2026-10-12", s.catA.id);
      await spend("90", "2026-11-03", s.catA.id);
      await spend("40", "2026-11-04", null);
      const created = await createBudget(
        db,
        a,
        budgetInput.parse({
          name: "Monthly",
          period: "monthly",
          totalLimit: "500",
          lines: [{ categoryId: s.catA.id, amount: "300" }],
        }),
        "2026-10",
      );
      const [october] = await listBudgets(db, a);
      const octUsage = await measureBudget(db, a, october, "2026-10");
      check(
        octUsage.lines[0].spent === "320.00" &&
          octUsage.lines[0].status === "over",
        "October: Food 320 of 300 → over",
      );
      // En noviembre cambian los límites: octubre conserva los suyos.
      const v2 = await updateBudget(
        db,
        a,
        created.id,
        budgetInput.parse({
          name: "Monthly",
          period: "monthly",
          totalLimit: "600",
          lines: [{ categoryId: s.catA.id, amount: "350" }],
        }),
        "2026-11",
      );
      const versions = await listBudgets(db, a);
      const old = versions.find((x) => x.id === created.id)!;
      const current = versions.find((x) => x.id === v2.id)!;
      check(
        v2.id !== created.id &&
          old.endsOn === "2026-10-31" &&
          old.totalLimit === "500.00",
        "editing in November closes the October version (history keeps its limits)",
      );
      const novUsage = await measureBudget(db, a, current, "2026-11");
      check(
        novUsage.overall.spent === "130.00" &&
          novUsage.overall.limit === "600.00" &&
          novUsage.unbudgeted === "40.00",
        "November: 130 of 600 overall, 40 outside any category limit",
      );
      check(
        await rejects(
          () =>
            createBudget(
              db,
              a,
              budgetInput.parse({
                name: "Second",
                period: "monthly",
                totalLimit: "100",
                lines: [],
              }),
              "2026-11",
            ),
          ValidationError,
        ),
        "only one monthly budget at a time",
      );
    });

    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const a = s.users.a;
      const add = (
        kind: "income" | "expense",
        amount: string,
        occurredOn: string,
      ) =>
        createTransaction(
          db,
          a,
          transactionInput.parse({
            kind,
            amount,
            occurredOn,
            accountId: s.accounts.a1.id,
          }),
        );
      await add("income", "2000", "2026-10-01");
      await add("expense", "800", "2026-10-15");
      await add("income", "2100", "2026-11-01");
      await add("expense", "950.25", "2026-11-20");
      await createTransaction(
        db,
        a,
        transactionInput.parse({
          kind: "expense",
          amount: "100",
          occurredOn: "2026-11-05",
          accountId: s.accounts.a1.id,
          debtId: s.debtA.id,
        }),
      );
      const dash = await getDashboard(
        db,
        a,
        { kind: "month", month: "2026-11" },
        TODAY,
      );
      check(
        dash.totals.income === "2100.00" &&
          dash.totals.expenses === "1050.25" &&
          dash.totals.net === "1049.75",
        "dashboard November: in 2100, out 1050.25, cash flow 1049.75",
        JSON.stringify(dash.totals),
      );
      check(
        dash.balance === "2249.75" &&
          dash.debt === "900.00" &&
          dash.netWorth === "1349.75",
        "balance 2249.75 − debt 900 = net worth 1349.75",
        `${dash.balance} ${dash.debt} ${dash.netWorth}`,
      );
      check(
        dash.trend.length === 6 && dash.trend[4].expenses === "800.00",
        "trend shows the last 6 months, October included",
      );
      const report = await getReport(
        db,
        a,
        { kind: "year", year: 2026 },
        TODAY,
      );
      check(
        report.months.length === 12 &&
          report.totals.income === "4100.00" &&
          report.months[10].debt === "900.00" &&
          report.months[8].debt === "0.00",
        "year report: 12 months, income 4100, debt 900 in Nov and 0 before it existed",
      );
    });
  } finally {
    await prisma.$disconnect();
  }

  console.log(failures === 0 ? "\nAll good.\n" : `\n${failures} problem(s).\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
