import { describe, expect, it } from "vitest";
import { destinationFor } from "./email-link-routing";

describe("email link destinations", () => {
  it("a confirmed sign-up goes to the welcome steps", () => {
    expect(destinationFor("signup", { ok: true, recovery: false })).toBe(
      "/welcome",
    );
  });

  it("a recovery link opens the new-password screen", () => {
    expect(destinationFor("recovery", { ok: true, recovery: true })).toBe(
      "/reset-password",
    );
  });

  it("a recovery code is detected even if it arrives at /auth/confirm", () => {
    expect(destinationFor("signup", { ok: true, recovery: true })).toBe(
      "/reset-password",
    );
  });

  it("sign-up opened in another browser: email is confirmed, just sign in here", () => {
    expect(
      destinationFor("signup", { ok: false, reason: "other-browser" }),
    ).toBe("/sign-in?notice=confirmed");
  });

  it("recovery opened in another browser: must be finished where it was requested", () => {
    expect(
      destinationFor("recovery", { ok: false, reason: "other-browser" }),
    ).toBe("/forgot-password?error=other-browser");
  });

  it("expired, reused or fake links never open a session", () => {
    expect(destinationFor("signup", { ok: false, reason: "invalid" })).toBe(
      "/sign-in?error=link",
    );
    expect(destinationFor("recovery", { ok: false, reason: "invalid" })).toBe(
      "/forgot-password?error=expired",
    );
  });
});
