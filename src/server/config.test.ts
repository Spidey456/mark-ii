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
  const original = {
    site: process.env.SITE_URL,
    vercel: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  };
  const restore = (name: string, value: string | undefined) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };
  afterEach(() => {
    restore("SITE_URL", original.site);
    restore("VERCEL_PROJECT_PRODUCTION_URL", original.vercel);
  });

  it("comes from configuration, never from the request", () => {
    process.env.SITE_URL = "https://my-app.vercel.app/some/path";
    expect(siteUrl()).toBe("https://my-app.vercel.app");
  });

  it("an explicit SITE_URL wins over the Vercel production address", () => {
    process.env.SITE_URL = "https://finance.example.com";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "mark-ii.vercel.app";
    expect(siteUrl()).toBe("https://finance.example.com");
  });

  it("on Vercel without SITE_URL, uses the production address the platform sets", () => {
    delete process.env.SITE_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "mark-ii.vercel.app";
    expect(siteUrl()).toBe("https://mark-ii.vercel.app");
  });

  it("falls back to localhost in development", () => {
    delete process.env.SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
