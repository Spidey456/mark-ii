import { describe, expect, it } from "vitest";
import {
  parsePeriod,
  periodBounds,
  periodParams,
  previousPeriod,
  shiftPeriod,
} from "./period";

describe("periods", () => {
  it("knows the dates each kind covers", () => {
    expect(periodBounds({ kind: "month", month: "2028-02" })).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
    });
    expect(periodBounds({ kind: "year", year: 2026 })).toEqual({
      from: "2026-01-01",
      to: "2026-12-31",
    });
  });

  it("moves months and years with the arrows", () => {
    expect(shiftPeriod({ kind: "month", month: "2026-01" }, -1)).toEqual({
      kind: "month",
      month: "2025-12",
    });
    expect(previousPeriod({ kind: "year", year: 2026 })).toEqual({
      kind: "year",
      year: 2025,
    });
  });

  it("a custom range moves by its own length", () => {
    // 1–15 nov (15 días) → el anterior son los 15 días justo antes.
    expect(
      previousPeriod({ kind: "range", from: "2026-11-01", to: "2026-11-15" }),
    ).toEqual({ kind: "range", from: "2026-10-17", to: "2026-10-31" });
  });

  it("reads the URL and falls back safely", () => {
    expect(parsePeriod({ m: "2026-10" }, "2026-11")).toEqual({
      kind: "month",
      month: "2026-10",
    });
    expect(parsePeriod({ y: "2025" }, "2026-11")).toEqual({
      kind: "year",
      year: 2025,
    });
    expect(
      parsePeriod({ from: "2026-11-01", to: "2026-11-10" }, "2026-11"),
    ).toEqual({ kind: "range", from: "2026-11-01", to: "2026-11-10" });
    // Al revés, inventado o enorme → el mes por defecto.
    for (const bad of [
      { from: "2026-11-10", to: "2026-11-01" },
      { m: "2026-13" },
      { y: "abc" },
      { from: "2000-01-01", to: "2026-01-01" },
    ]) {
      expect(parsePeriod(bad, "2026-11")).toEqual({
        kind: "month",
        month: "2026-11",
      });
    }
  });

  it("round-trips through the URL", () => {
    const period = { kind: "range", from: "2026-01-05", to: "2026-02-04" };
    expect(parsePeriod(periodParams(period as never), "2026-11")).toEqual(
      period,
    );
  });
});
