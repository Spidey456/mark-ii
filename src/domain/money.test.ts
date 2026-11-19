import { describe, expect, it } from "vitest";
import { Decimal, formatMoney, isCurrencyCode, sum, toCents } from "./money";

const d = (v: string) => new Decimal(v);

describe("Decimal vs number", () => {
  it("number gets simple decimals wrong; Decimal doesn't", () => {
    expect(0.1 + 0.2).toBe(0.30000000000000004);
    expect(sum([d("0.1"), d("0.2")]).toString()).toBe("0.3");
  });
});

describe("toCents", () => {
  it("rounds half up", () => {
    expect(toCents(d("2.345")).toFixed(2)).toBe("2.35");
    expect(toCents(d("2.344")).toFixed(2)).toBe("2.34");
  });
});

describe("isCurrencyCode", () => {
  it("accepts real ISO 4217 codes", () => {
    for (const c of ["USD", "NIO", "EUR", "MXN", "JPY"]) {
      expect(isCurrencyCode(c), c).toBe(true);
    }
  });

  it("rejects malformed or unknown codes", () => {
    for (const c of ["usd", "US", "DOLLAR", "", "XYZ"]) {
      expect(isCurrencyCode(c), c).toBe(false);
    }
  });
});

describe("formatMoney", () => {
  it("uses each currency's symbol and minor units", () => {
    expect(formatMoney(d("1234.5"), "USD")).toBe("$1,234.50");
    expect(formatMoney(d("1234.5"), "EUR")).toBe("€1,234.50");
    expect(formatMoney(d("1234"), "JPY")).toBe("¥1,234");
  });

  it("keeps exact cents in very large amounts", () => {
    expect(formatMoney(d("123456789012.34"), "USD")).toBe(
      "$123,456,789,012.34",
    );
  });

  it("never shows -$0.00", () => {
    expect(formatMoney(d("-0.001"), "USD")).toBe("$0.00");
  });
});
