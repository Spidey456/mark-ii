import { describe, expect, it } from "vitest";
import {
  addMonths,
  daysInMonth,
  endOfMonth,
  isIsoDate,
  isMonth,
  isTimeZone,
  localDate,
  localHour,
  monthsBetween,
} from "./dates";

describe("validation", () => {
  it("accepts ISO months and real dates only", () => {
    expect(isMonth("2026-11")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("2026-11-31")).toBe(false);
  });

  it("knows real IANA time zones", () => {
    expect(isTimeZone("America/Managua")).toBe(true);
    expect(isTimeZone("Europe/Madrid")).toBe(true);
    expect(isTimeZone("Mars/Olympus")).toBe(false);
    expect(isTimeZone("")).toBe(false);
  });
});

describe("month arithmetic", () => {
  it("handles leap years and century rules", () => {
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("2100-02")).toBe(28);
    expect(daysInMonth("2000-02")).toBe(29);
    expect(endOfMonth("2027-02")).toBe("2027-02-28");
  });

  it("crosses year boundaries both ways", () => {
    expect(addMonths("2026-11", 2)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(monthsBetween("2026-11", "2028-12")).toBe(25);
  });
});

describe("localDate", () => {
  const instant = new Date("2026-12-01T01:00:00Z");

  it("the same instant is a different day in different places", () => {
    expect(localDate(instant, "UTC")).toBe("2026-12-01");
    expect(localDate(instant, "America/Managua")).toBe("2026-11-30"); // UTC−6
    expect(localDate(instant, "Asia/Tokyo")).toBe("2026-12-01"); // UTC+9
    expect(localDate(new Date("2026-11-30T16:00:00Z"), "Asia/Tokyo")).toBe(
      "2026-12-01",
    );
  });
});

describe("local hour", () => {
  it("reads the hour in the user's time zone, not the server's", () => {
    const instant = new Date("2026-11-20T01:30:00Z"); // 19:30 del 19 en Managua (UTC−6)
    expect(localHour(instant, "America/Managua")).toBe(19);
    expect(localHour(instant, "Asia/Tokyo")).toBe(10);
    expect(localHour(new Date("2026-11-19T06:00:00Z"), "UTC")).toBe(6);
  });
});
