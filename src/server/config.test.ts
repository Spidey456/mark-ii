import { afterEach, describe, expect, it } from "vitest";
import { projectOrigin, siteUrl } from "./config";

describe("projectOrigin", () => {
  it("keeps only the origin (dashboards often show URLs with paths)", () => {
    expect(projectOrigin("https://abc.supabase.co/rest/v1/")).toBe(
      "https://abc.supabase.co",
    );
    expect(projectOrigin("  ")).toBeNull();
    expect(projectOrigin("not a url")).toBeNull();
  });
});

describe("siteUrl", () => {
  const original = process.env.SITE_URL;
  afterEach(() => {
    process.env.SITE_URL = original;
  });

  it("comes from configuration, never from the request", () => {
    process.env.SITE_URL = "https://my-app.vercel.app/some/path";
    expect(siteUrl()).toBe("https://my-app.vercel.app");
  });

  it("falls back to localhost in development", () => {
    delete process.env.SITE_URL;
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
