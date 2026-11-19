import { describe, expect, it } from "vitest";
import { accountBalance, periodTotals } from "./ledger";
import { Decimal, sum } from "./money";
import type { Transaction, TransactionKind } from "./types";

const d = (v: string) => new Decimal(v);
let n = 0;
function tx(
  kind: TransactionKind,
  amount: string,
  accountId: string,
  occurredOn = "2026-11-10",
  toAccountId: string | null = null,
): Transaction {
  n += 1;
  return {
    id: `tx-${n}`,
    kind,
    amount: d(amount),
    accountId,
    toAccountId,
    occurredOn,
    categoryId: null,
  };
}

const cash = { id: "cash", initialBalance: d("100") };
const bank = { id: "bank", initialBalance: d("1000") };

describe("accountBalance", () => {
  const txs = [
    tx("income", "500", "bank", "2026-11-01"),
    tx("expense", "45.50", "cash", "2026-11-03"),
    tx("transfer", "200", "bank", "2026-11-05", "cash"),
    tx("expense", "20", "cash", "2026-12-02"),
  ];

  it("starts from the initial balance and applies each movement", () => {
    expect(accountBalance(bank, txs).toFixed(2)).toBe("1300.00"); // 1000 + 500 − 200
    expect(accountBalance(cash, txs).toFixed(2)).toBe("234.50"); // 100 − 45.50 + 200 − 20
  });

  it("can stop at a date (balance at the close of a day)", () => {
    expect(accountBalance(cash, txs, "2026-11-30").toFixed(2)).toBe("254.50");
  });

  it("an account with no movements keeps its initial balance", () => {
    expect(
      accountBalance({ id: "x", initialBalance: d("7") }, txs).toString(),
    ).toBe("7");
  });
});

describe("periodTotals", () => {
  it("counts income and expenses in range, and ignores transfers", () => {
    const t = periodTotals(
      [
        tx("income", "500", "bank", "2026-11-01"),
        tx("expense", "45.50", "cash", "2026-11-03"),
        tx("transfer", "200", "bank", "2026-11-05", "cash"),
        tx("expense", "20", "cash", "2026-12-02"), // fuera del rango
      ],
      "2026-11-01",
      "2026-11-30",
    );
    expect(t.income.toFixed(2)).toBe("500.00");
    expect(t.expenses.toFixed(2)).toBe("45.50");
    expect(t.net.toFixed(2)).toBe("454.50");
  });
});

describe("ledger invariant (500 random scenarios)", () => {
  // Generador pseudoaleatorio con semilla: los mismos 500 casos en cada ejecución.
  let seed = 42;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed / 2 ** 31;
  };

  it("transfers never change the user's total; only income and expenses do", () => {
    const accounts = ["a", "b", "c", "d"].map((id) => ({
      id,
      initialBalance: d((random() * 1000).toFixed(2)),
    }));
    for (let scenario = 0; scenario < 500; scenario++) {
      const txs: Transaction[] = [];
      for (let i = 0; i < 20; i++) {
        const kinds: TransactionKind[] = ["income", "expense", "transfer"];
        const kind = kinds[Math.floor(random() * 3)];
        const from = accounts[Math.floor(random() * 4)].id;
        const others = accounts.filter((a) => a.id !== from);
        const to = others[Math.floor(random() * 3)].id;
        const amount = (random() * 500 + 0.01).toFixed(2);
        txs.push(
          tx(kind, amount, from, "2026-11-15", kind === "transfer" ? to : null),
        );
      }
      const total = sum(accounts.map((a) => accountBalance(a, txs)));
      const totals = periodTotals(txs, "2026-11-01", "2026-11-30");
      const expected = sum(accounts.map((a) => a.initialBalance)).plus(
        totals.net,
      );
      expect(total.equals(expected), `scenario ${scenario}`).toBe(true);
    }
  });
});
