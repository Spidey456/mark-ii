// Deudas, metas y presupuestos.
import { describe, expect, it } from "vitest";
import { budgetUsage, coversMonth, measuredRange, usage } from "./budgets";
import {
  debtBalance,
  debtBalanceAt,
  nextDueDate,
  paidRatio,
  type DebtEvent,
} from "./debts";
import { goalProgress, monthlyToReach } from "./goals";
import { Decimal } from "./money";

const d = (v: string | number) => new Decimal(v);

describe("debts", () => {
  const events: DebtEvent[] = [
    { on: "2026-10-05", amount: d("150.00"), kind: "payment" },
    { on: "2026-10-31", amount: d("12.40"), kind: "charge" }, // intereses
    { on: "2026-11-05", amount: d("150.00"), kind: "payment" },
  ];

  it("outstanding = opening balance + charges − payments, to the cent", () => {
    expect(debtBalance(d("1000"), events).toFixed(2)).toBe("712.40");
    expect(debtBalance(d("1000"), events, "2026-10-31").toFixed(2)).toBe(
      "862.40",
    );
  });

  it("before it was registered, a debt counts as zero in reports", () => {
    const debt = { openingBalance: d("1000"), openedOn: "2026-10-01" };
    expect(debtBalanceAt(debt, events, "2026-09-30").toFixed(2)).toBe("0.00");
    expect(debtBalanceAt(debt, events, "2026-10-05").toFixed(2)).toBe("850.00");
  });

  it("progress is the share of the original amount already paid", () => {
    expect(paidRatio(d("2000"), d("500"))).toBe(0.75);
    // Con intereses el saldo puede superar lo prestado: el progreso no se vuelve negativo.
    expect(paidRatio(d("2000"), d("2100"))).toBe(0);
  });

  it("next due date follows the payment frequency", () => {
    expect(nextDueDate("2026-09-15", "monthly", "2026-11-19")).toBe(
      "2026-12-15",
    );
    expect(nextDueDate("2026-11-19", "monthly", "2026-11-19")).toBe(
      "2026-11-19",
    );
    expect(nextDueDate("2026-10-01", null, "2026-11-19")).toBe("2026-10-01"); // vencida
    expect(nextDueDate(null, "monthly", "2026-11-19")).toBeNull();
  });
});

describe("savings goals", () => {
  it("tracks progress and what's left", () => {
    const p = goalProgress(d("1500"), d("375"));
    expect(p.ratio).toBe(0.25);
    expect(p.remaining.toFixed(2)).toBe("1125.00");
    expect(p.reached).toBe(false);
    expect(goalProgress(d("100"), d("130"))).toMatchObject({
      ratio: 1,
      reached: true,
    });
    expect(goalProgress(d("100"), d("130")).remaining.toFixed(2)).toBe("0.00");
  });

  it("says how much to set aside each month, rounding up", () => {
    // Faltan 1000 y hay 3 meses (nov, dic, ene) → 333.34, nunca 333.33 (quedaría corto).
    expect(
      monthlyToReach(d("1000"), d("0"), "2026-11-19", "2027-01-31")?.toFixed(2),
    ).toBe("333.34");
    expect(
      monthlyToReach(d("1000"), d("0"), "2026-11-19", "2026-11-30")?.toFixed(2),
    ).toBe("1000.00");
    expect(monthlyToReach(d("1000"), d("0"), "2026-11-19", null)).toBeNull();
    expect(
      monthlyToReach(d("1000"), d("0"), "2026-11-19", "2026-10-01"),
    ).toBeNull();
  });
});

describe("budgets", () => {
  it("labels usage: ok, warning from 80 %, over past 100 %", () => {
    expect(usage(d("100"), d("79.99")).status).toBe("ok");
    expect(usage(d("100"), d("80")).status).toBe("warning");
    expect(usage(d("100"), d("100")).status).toBe("warning");
    expect(usage(d("100"), d("100.01")).status).toBe("over");
    expect(usage(d("100"), d("130")).remaining.toFixed(2)).toBe("-30.00");
  });

  const spent = new Map([
    ["food", d("320")],
    ["fun", d("90")],
    ["rent", d("700")],
  ]);

  it("with a total limit, ALL spending counts against it", () => {
    const u = budgetUsage(
      {
        totalLimit: d("1000"),
        lines: [{ categoryId: "food", amount: d("300") }],
      },
      spent,
      d("1110"),
    );
    expect(u.overall.basis).toBe("total");
    expect(u.overall.spent.toFixed(2)).toBe("1110.00");
    expect(u.overall.status).toBe("over");
    expect(u.lines[0].status).toBe("over");
    expect(u.unbudgeted.toFixed(2)).toBe("790.00");
  });

  it("without a total, the overall is the sum of the category limits", () => {
    const u = budgetUsage(
      {
        totalLimit: null,
        lines: [
          { categoryId: "food", amount: d("400") },
          { categoryId: "fun", amount: d("100") },
          { categoryId: "gym", amount: d("50") }, // sin gasto este mes
        ],
      },
      spent,
      d("1110"),
    );
    expect(u.overall.basis).toBe("categories");
    expect(u.overall.limit.toFixed(2)).toBe("550.00");
    expect(u.overall.spent.toFixed(2)).toBe("410.00");
    expect(u.lines.find((l) => l.categoryId === "gym")?.spent.toFixed(2)).toBe(
      "0.00",
    );
  });

  it("monthly versions cover whole months; custom budgets measure their range", () => {
    const v1 = {
      period: "monthly",
      startsOn: "2026-09-01",
      endsOn: "2026-10-31",
    } as const;
    const v2 = {
      period: "monthly",
      startsOn: "2026-11-01",
      endsOn: null,
    } as const;
    expect(coversMonth(v1, "2026-10")).toBe(true);
    expect(coversMonth(v1, "2026-11")).toBe(false);
    expect(coversMonth(v2, "2027-03")).toBe(true);
    expect(measuredRange(v2, "2026-11")).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const trip = {
      period: "custom",
      startsOn: "2026-12-20",
      endsOn: "2027-01-03",
    } as const;
    expect(coversMonth(trip, "2026-12")).toBe(false);
    expect(measuredRange(trip, "2026-11")).toEqual({
      from: "2026-12-20",
      to: "2027-01-03",
    });
  });
});
