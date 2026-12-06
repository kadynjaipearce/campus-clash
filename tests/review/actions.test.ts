import { beforeAll, describe, expect, it, vi } from "vitest";

let suggestFor: typeof import("@/app/review/actions").suggestFor;

beforeAll(async () => {
  // No key: the action must not call the network and the review keeps the fixture text.
  vi.stubEnv("OPENROUTER_API_KEY", "");
  ({ suggestFor } = await import("@/app/review/actions"));
});

describe("suggestFor", () => {
  it("returns no model suggestions without a key", async () => {
    await expect(suggestFor({ reportId: "annual" })).resolves.toEqual({});
  });

  it("returns nothing for a report that does not exist", async () => {
    await expect(suggestFor({ reportId: "nope" })).resolves.toEqual({});
  });

  it("rejects invalid input", async () => {
    await expect(suggestFor(null)).rejects.toThrow();
    await expect(suggestFor({ reportId: "" })).rejects.toThrow();
    await expect(suggestFor({ reportId: "annual", itemId: "egfr" })).rejects.toThrow();
  });
});
