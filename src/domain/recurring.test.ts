import { describe, expect, it } from "vitest";
import { addDays, addMonthsToDate, daysBetween, monthsInRange } from "./dates";
import {
  dueStatus,
  nextOccurrence,
  occurrenceAt,
  occurrenceOnOrAfter,
  occurrencesBetween,
} from "./recurring";

describe("date arithmetic", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29"); // bisiesto
    expect(daysBetween("2026-11-01", "2026-11-15")).toBe(14);
  });

  it("adds months without overflowing the last day", () => {
    expect(addMonthsToDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToDate("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsToDate("2026-11-15", -12)).toBe("2025-11-15");
  });

  it("lists the months in a range", () => {
    expect(monthsInRange("2026-11", "2027-01")).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
    expect(monthsInRange("2026-11", "2026-10")).toEqual([]);
  });
});

describe("recurring calendar", () => {
  it("monthly on the 31st doesn't drift (always computed from the anchor)", () => {
    const dates = [0, 1, 2, 3].map((n) =>
      occurrenceAt("2026-01-31", "monthly", n),
    );
    expect(dates).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
    ]);
  });

  it("finds the next occurrence strictly after a date", () => {
    expect(nextOccurrence("2026-01-31", "monthly", "2026-02-28")).toBe(
      "2026-03-31",
    );
    expect(nextOccurrence("2026-11-05", "weekly", "2026-11-05")).toBe(
      "2026-11-12",
    );
    expect(nextOccurrence("2026-11-05", "biweekly", "2026-11-18")).toBe(
      "2026-11-19",
    );
    expect(nextOccurrence("2024-02-29", "yearly", "2024-02-29")).toBe(
      "2025-02-28",
    );
    // Antes del ancla, la siguiente es el ancla misma.
    expect(nextOccurrence("2026-12-01", "monthly", "2026-11-01")).toBe(
      "2026-12-01",
    );
  });

  it("stays fast and exact years after the anchor", () => {
    expect(nextOccurrence("2016-01-15", "weekly", "2026-11-19")).toBe(
      occurrenceOnOrAfter("2016-01-15", "weekly", "2026-11-20"),
    );
    expect(occurrenceOnOrAfter("2016-03-31", "monthly", "2026-11-19")).toBe(
      "2026-11-30",
    );
  });

  it("lists the occurrences inside a window", () => {
    expect(
      occurrencesBetween("2026-11-03", "weekly", "2026-11-01", "2026-11-30"),
    ).toEqual(["2026-11-03", "2026-11-10", "2026-11-17", "2026-11-24"]);
  });

  it("labels how close something is", () => {
    expect(dueStatus("2026-11-18", "2026-11-19")).toBe("overdue");
    expect(dueStatus("2026-11-19", "2026-11-19")).toBe("today");
    expect(dueStatus("2026-11-26", "2026-11-19")).toBe("soon");
    expect(dueStatus("2026-11-27", "2026-11-19")).toBe("later");
  });
});
