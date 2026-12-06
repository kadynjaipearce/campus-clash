import { describe, expect, it } from "vitest";
import { waitingLabel, urgencyOf } from "@/app/urgency";

describe("urgencyOf", () => {
  it.each([
    [0, 0, "Low"],
    [0, 2, "Low"],
    [3, 0, "Medium"],
    [1, 2, "Medium"],
    [6, 0, "High"],
    [3, 3, "High"],
    [10, 0, "Critical"],
    [4, 6, "Critical"],
    [20, 40, "Critical"],
  ])("%i open results and %i days waiting is %s", (open, waiting, level) => {
    expect(urgencyOf(open, waiting)).toBe(level);
  });
});

describe("waitingLabel", () => {
  it("reads naturally for today, one day and more", () => {
    expect(waitingLabel(0)).toBe("Today");
    expect(waitingLabel(1)).toBe("1 day");
    expect(waitingLabel(6)).toBe("6 days");
  });
});
