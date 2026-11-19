import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const create = vi.fn(() => ({
  name: "client",
  query(this: { name: string }) {
    return this.name; // falla si el método pierde su `this`
  },
}));
vi.mock("./prisma", () => ({ createPrismaClient: create }));

describe("lazy db", () => {
  beforeEach(() => {
    create.mockClear();
    delete (globalThis as { prisma?: unknown }).prisma;
    vi.resetModules();
  });

  it("importing does NOT connect (the build needs no secrets)", async () => {
    await import("./db");
    expect(create).not.toHaveBeenCalled();
  });

  it("the first use creates it once and methods keep their `this`", async () => {
    const { db } = await import("./db");
    const real = db as unknown as { query(): string; name: string };
    expect(real.query()).toBe("client");
    expect(real.name).toBe("client");
    expect(create).toHaveBeenCalledTimes(1);
  });
});
