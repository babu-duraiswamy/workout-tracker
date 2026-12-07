import { describe, expect, it } from "vitest";
import { cheerFor } from "./cheer";

describe("cheerFor", () => {
  it("scales the headline with minutes", () => {
    expect(cheerFor({ activity: "Walking", unit: "min", amount: 45 }).headline).toMatch(
      /seriously big/,
    );
    expect(cheerFor({ activity: "Walking", unit: "min", amount: 30 }).headline).toMatch(
      /significant/,
    );
    expect(cheerFor({ activity: "Walking", unit: "min", amount: 15 }).headline).toMatch(/solid/);
    expect(cheerFor({ activity: "Walking", unit: "min", amount: 5 }).headline).toMatch(
      /Every bit counts/,
    );
  });

  it("uses its own thresholds for reps", () => {
    expect(cheerFor({ activity: "Push-ups", unit: "reps", amount: 25 }).headline).toMatch(
      /significant/,
    );
    expect(cheerFor({ activity: "Push-ups", unit: "reps", amount: 9 }).headline).toMatch(
      /Every bit counts/,
    );
  });

  it("has a welcome-back card that ignores the size of the effort", () => {
    const c = cheerFor({ activity: "Walking", unit: "min", amount: 5 }, "welcome-back");
    expect(c.headline).toBe("Welcome back!");
    expect(c.message).toMatch(/glad you are back/);
    expect(c.detail).toBe("Walking · 5 min");
  });

  it("describes the entry", () => {
    expect(cheerFor({ activity: "1.5 kg", unit: "reps", amount: 10 }).detail).toBe(
      "1.5 kg · 10 reps",
    );
    expect(cheerFor({ activity: "Yoga", unit: "min", amount: 20 }).detail).toBe("Yoga · 20 min");
  });
});
