// Suite de aislamiento y reglas de la base. Uso: npm run test:isolation
//
// Crea dos usuarios SINTÉTICOS (A y B) dentro de transacciones que se deshacen al final:
// no queda ningún rastro en la base. Comprueba tres cosas:
//   1. La BASE rechaza datos imposibles y referencias cruzadas entre usuarios.
//   2. Los SERVICIOS nunca devuelven ni tocan datos de otro usuario.
//   3. El saldo calculado en SQL coincide con el del dominio (datos aleatorios).

import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { accountBalance } from "../src/domain/ledger";
import { Decimal } from "../src/domain/money";
import type { Transaction } from "../src/domain/types";
import { accountInput } from "../src/lib/validation";
import { isoDateToDb } from "../src/server/dto";
import { NotFoundError } from "../src/server/errors";
import { createPrismaClient, type Db } from "../src/server/prisma";
import { createAccount, listAccounts } from "../src/server/services/accounts";
import {
  createCategories,
  listCategories,
} from "../src/server/services/categories";
import { getProfile, saveProfile } from "../src/server/services/profile";

loadEnvConfig(process.cwd(), false, { info() {}, error() {} });

const ROLLBACK = "ROLLBACK";
let failures = 0;
const ok = (text: string) => console.log(`  ✓ ${text}`);
const fail = (text: string) => {
  failures += 1;
  console.log(`  ✗ ${text}`);
};

/** Dos usuarios con perfil, una cuenta y una categoría cada uno. */
async function setup(db: Db) {
  const users = { a: randomUUID(), b: randomUUID() };
  for (const userId of Object.values(users)) {
    await saveProfile(db, userId, {
      displayName: null,
      currency: "USD",
      timezone: "America/Managua",
    });
  }
  const account = async (userId: string, name: string) =>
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
  ]);
  const [catA] = await listCategories(db, users.a);
  return { users, accounts, catA };
}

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
      { timeout: 60_000, maxWait: 10_000 },
    );
  } catch (error) {
    if (!(error instanceof Error && error.message === ROLLBACK)) throw error;
  }
  return result as T;
}

async function main() {
  const prisma = createPrismaClient(process.env.DIRECT_URL);
  try {
    console.log("\n1. The database rejects impossible or cross-user data");
    const attempts: [
      string,
      RegExp,
      (db: Db, s: Awaited<ReturnType<typeof setup>>) => Promise<unknown>,
    ][] = [
      [
        "B records a transaction on A's account",
        /transactions_user_id_account_id_fkey/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.b,
              kind: "expense",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "B transfers into A's account (mirror column pointing at A)",
        /transactions_to_account_same_user/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.b,
              kind: "transfer",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.b1.id,
              toAccountUserId: s.users.a,
              toAccountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "B transfers into A's account (mirror column honest)",
        /transactions_to_account_user_id_to_account_id_fkey/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.b,
              kind: "transfer",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.b1.id,
              toAccountUserId: s.users.b,
              toAccountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "B uses A's category",
        /transactions_category_user_id_category_id_fkey/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.b,
              kind: "expense",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.b1.id,
              categoryUserId: s.users.b,
              categoryId: s.catA.id,
            },
          }),
      ],
      [
        "a transfer without destination",
        /transactions_transfer_has_destination/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.a,
              kind: "transfer",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "a transfer to the same account",
        /transactions_transfer_not_to_itself/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.a,
              kind: "transfer",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.a1.id,
              toAccountUserId: s.users.a,
              toAccountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "an expense with a destination account",
        /transactions_transfer_has_destination/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.a,
              kind: "expense",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "5",
              accountId: s.accounts.a1.id,
              toAccountUserId: s.users.a,
              toAccountId: s.accounts.a2.id,
            },
          }),
      ],
      [
        "an amount of zero",
        /transactions_amount_positive/,
        (db, s) =>
          db.transaction.create({
            data: {
              userId: s.users.a,
              kind: "income",
              occurredOn: isoDateToDb("2026-11-10"),
              amount: "0",
              accountId: s.accounts.a1.id,
            },
          }),
      ],
      [
        "the same form submitted twice (client_ref)",
        /client_ref|Unique constraint/i,
        async (db, s) => {
          const ref = randomUUID();
          const data = {
            userId: s.users.a,
            kind: "income" as const,
            occurredOn: isoDateToDb("2026-11-10"),
            amount: "5",
            accountId: s.accounts.a1.id,
            clientRef: ref,
          };
          await db.transaction.create({ data });
          await db.transaction.create({ data });
        },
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
          const s = await setup(db);
          await attempt(db, s);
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

    console.log("\n2. Services never cross users");
    await inRollback(prisma, async (db) => {
      const s = await setup(db);
      const bAccounts = await listAccounts(db, s.users.b);
      const leaked = bAccounts.filter((a) => a.name.startsWith("A "));
      if (bAccounts.length === 1 && leaked.length === 0)
        ok("B's account list has only B's account");
      else
        fail(`B sees ${bAccounts.length} accounts (${leaked.length} from A)`);

      const bCategories = await listCategories(db, s.users.b);
      if (bCategories.length === 0) ok("B doesn't see A's categories");
      else fail(`B sees ${bCategories.length} categories from A`);

      const stranger = randomUUID();
      if ((await getProfile(db, stranger)) === null)
        ok("a user without profile gets none (not someone else's)");
      else fail("a stranger got a profile");

      try {
        await createAccount(
          db,
          stranger,
          accountInput.parse({
            name: "X",
            type: "cash",
            openedOn: "2026-11-01",
          }),
        );
        fail("a user without profile created an account");
      } catch (error) {
        if (error instanceof NotFoundError)
          ok("no profile → can't create accounts");
        else throw error;
      }
    });

    console.log("\n3. SQL balances match the domain ledger (random data)");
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
      // B también tiene movimientos: no deben afectar los saldos de A.
      await db.transaction.create({
        data: {
          userId: s.users.b,
          kind: "income",
          occurredOn: isoDateToDb("2026-11-15"),
          amount: "999",
          accountId: s.accounts.b1.id,
        },
      });

      const sql = await listAccounts(db, s.users.a);
      for (const account of sql) {
        const expected = accountBalance(
          { id: account.id, initialBalance: new Decimal(0) },
          domainTxs,
        ).toFixed(2);
        if (account.balance === expected)
          ok(`${account.name}: SQL ${account.balance} = domain ${expected}`);
        else
          fail(`${account.name}: SQL ${account.balance} ≠ domain ${expected}`);
      }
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
