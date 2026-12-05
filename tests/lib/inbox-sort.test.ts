import { describe, expect, it } from "vitest";
import { dateValue, sortValue } from "@/app/inbox-sort";

const row = { name: "Ines Okafor", level: "High" as const, collected: "5 Dec 2026", signed: false };

describe("dateValue", () => {
  it("orders report dates by year, month and day", () => {
    expect(dateValue("5 Dec 2026")).toBeLessThan(dateValue("6 Dec 2026"));
    expect(dateValue("31 Dec 2025")).toBeLessThan(dateValue("1 Jan 2026"));
  });
});

describe("sortValue", () => {
  it("returns a name, a rank, a date and a signed flag", () => {
    expect(sortValue("Patient", row)).toBe("Ines Okafor");
    expect(sortValue("Urgency", { ...row, level: "Critical" })).toBeGreaterThan(sortValue("Urgency", row) as number);
    expect(sortValue("Urgency", { ...row, level: "Done" })).toBeLessThan(sortValue("Urgency", { ...row, level: "Low" }) as number);
    expect(sortValue("Collected", row)).toBe(dateValue("5 Dec 2026"));
    expect(sortValue("Status", row)).toBe(0);
    expect(sortValue("Status", { ...row, signed: true })).toBe(1);
  });
});
