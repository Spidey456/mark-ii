import { describe, expect, it } from "vitest";
import {
  accountInput,
  categoriesInput,
  currencyCode,
  positiveAmount,
  profileInput,
  signUpInput,
} from "./validation";

const fieldsWithErrors = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[] }[] };
}) => r.error?.issues.map((i) => i.path.join(".")) ?? [];

describe("money inputs", () => {
  it("accepts text or numbers, with thousands separators, and returns exact Decimals", () => {
    expect(positiveAmount.parse("1,250.50").toFixed(2)).toBe("1250.50");
    expect(positiveAmount.parse(40).toFixed(2)).toBe("40.00");
  });

  it("rejects zero, negatives, 3 decimals, text and overflow", () => {
    for (const bad of [
      "0",
      "-5",
      "10.555",
      "ten",
      "",
      "1e5",
      "1234567890123",
    ]) {
      expect(positiveAmount.safeParse(bad).success, bad).toBe(false);
    }
  });

  it("an account's starting balance can be negative (overdraft)", () => {
    const r = accountInput.parse({
      name: "Checking",
      type: "bank",
      initialBalance: "-35.20",
      openedOn: "2026-11-18",
    });
    expect(r.initialBalance.toFixed(2)).toBe("-35.20");
  });
});

describe("profile", () => {
  it("normalizes the currency code and drops an empty name", () => {
    const r = profileInput.parse({
      displayName: "   ",
      currency: " nio ",
      timezone: "America/Managua",
    });
    expect(r).toEqual({
      displayName: null,
      currency: "NIO",
      timezone: "America/Managua",
    });
  });

  it("rejects unknown currencies and time zones", () => {
    const r = profileInput.safeParse({
      currency: "XXX1",
      timezone: "Mars/Base",
    });
    expect(fieldsWithErrors(r).sort()).toEqual(["currency", "timezone"]);
    expect(currencyCode.safeParse("ABC").success).toBe(false);
  });
});

describe("accounts and categories", () => {
  it("requires a real name", () => {
    const r = accountInput.safeParse({
      name: "   ",
      type: "cash",
      openedOn: "2026-11-18",
    });
    expect(fieldsWithErrors(r)).toEqual(["name"]);
  });

  it("only known account types", () => {
    const r = accountInput.safeParse({
      name: "Crypto",
      type: "crypto",
      openedOn: "2026-11-18",
    });
    expect(fieldsWithErrors(r)).toEqual(["type"]);
  });

  it("categories need a kind and a name", () => {
    expect(
      categoriesInput.safeParse([{ kind: "expense", name: "Gym" }]).success,
    ).toBe(true);
    expect(
      categoriesInput.safeParse([{ kind: "transfer", name: "X" }]).success,
    ).toBe(false);
  });
});

describe("sign up", () => {
  it("lowercases the email and requires 8+ characters", () => {
    expect(
      signUpInput.parse({ email: " Alex@Mail.com ", password: "12345678" })
        .email,
    ).toBe("alex@mail.com");
    expect(
      fieldsWithErrors(
        signUpInput.safeParse({ email: "a@b.co", password: "short" }),
      ),
    ).toEqual(["password"]);
  });
});
