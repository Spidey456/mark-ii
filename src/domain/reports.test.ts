import { describe, expect, it } from "vitest";
import { Decimal, ZERO } from "./money";
import {
  change,
  compareSlices,
  fillMonths,
  savingsRate,
  topWithOther,
} from "./reports";

const d = (v: string | number) => new Decimal(v);

describe("reports", () => {
  it("fills months without activity with zeros", () => {
    const rows = fillMonths(
      [{ month: "2026-10", income: d(500), expenses: d(200) }],
      "2026-09",
      "2026-11",
    );
    expect(rows.map((r) => [r.month, r.income.toFixed(2)])).toEqual([
      ["2026-09", "0.00"],
      ["2026-10", "500.00"],
      ["2026-11", "0.00"],
    ]);
  });

  it("compares periods without dividing by zero", () => {
    expect(change(d(120), d(100))).toBeCloseTo(0.2);
    expect(change(d(80), d(100))).toBeCloseTo(-0.2);
    expect(change(d(50), ZERO)).toBeNull();
    expect(savingsRate(d(1000), d(750))).toBeCloseTo(0.25);
    expect(savingsRate(ZERO, d(10))).toBeNull();
  });

  it("folds small slices into Other, keeping the total exact", () => {
    const slices = ["a", "b", "c", "d", "e", "f", "g", "h"].map((k, i) => ({
      key: k,
      name: k,
      total: d((i + 1) * 10),
    }));
    const top = topWithOther(slices, 4);
    expect(top.map((s) => s.key)).toEqual(["h", "g", "f", "other"]);
    expect(top[3].total.toFixed(2)).toBe("150.00"); // 10+20+30+40+50
  });

  it("compares categories, including ones that dropped to zero", () => {
    const rows = compareSlices(
      [{ key: "food", name: "Food", total: d(300) }],
      [
        { key: "food", name: "Food", total: d(250) },
        { key: "fun", name: "Fun", total: d(80) },
      ],
    );
    expect(rows).toHaveLength(2);
    expect(rows[0].change).toBeCloseTo(0.2);
    expect(rows[1]).toMatchObject({ key: "fun", change: -1 });
    expect(rows[1].current.toFixed(2)).toBe("0.00");
  });
});
