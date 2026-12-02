import { describe, expect, it } from "vitest";
import {
  buildPlan,
  encouragement,
  isTickable,
  planEntry,
  planKindFor,
  planSessionSchema,
  type PlanRow,
} from "./plan";

// 2026-12-02 is a Wednesday; its Monday is 2026-11-30.
const WED = "2026-12-02";
const row = (activity: string, occurredOn: string): PlanRow => ({ activity, occurredOn });

describe("schedule", () => {
  it("follows the plan's week", () => {
    expect(planKindFor("2026-11-30")).toBe("strength"); // Mon
    expect(planKindFor("2026-12-01")).toBe("walk"); // Tue
    expect(planKindFor("2026-12-02")).toBe("strength"); // Wed
    expect(planKindFor("2026-12-03")).toBe("rest"); // Thu
    expect(planKindFor("2026-12-04")).toBe("strength"); // Fri
    expect(planKindFor("2026-12-05")).toBe("walk"); // Sat
    expect(planKindFor("2026-12-06")).toBe("rest"); // Sun
  });

  it("saves 12 minutes under a plan-only name", () => {
    expect(planEntry("strength")).toEqual({ activity: "Strength plan", amount: 12, unit: "min" });
    expect(planEntry("walk")).toEqual({ activity: "Easy walk", amount: 12, unit: "min" });
  });
});

describe("buildPlan", () => {
  it("starts neutral: nothing is marked missed before the first tick", () => {
    const p = buildPlan([], WED);
    expect(p.started).toBe(false);
    expect(p.weekNumber).toBe(1);
    expect(p.days.map((d) => d.status)).toEqual([
      "before",
      "before",
      "today",
      "rest",
      "upcoming",
      "upcoming",
      "rest",
    ]);
  });

  it("marks done sessions and gently flags missed ones after the first tick", () => {
    const p = buildPlan([row("Strength plan", "2026-11-30")], WED);
    expect(p.started).toBe(true);
    expect(p.days[0]?.status).toBe("done");
    expect(p.days[1]?.status).toBe("missed"); // Tue walk, after the first tick
    expect(p.today.status).toBe("today");
    expect(p.weekDone).toBe(1);
    expect(p.sessionsDone).toBe(1);
  });

  it("counts a normal Walking entry and Strength training as done", () => {
    const p = buildPlan(
      [
        row("Strength plan", "2026-11-30"),
        row("Walking", "2026-12-01"),
        row("Strength training", WED),
      ],
      WED,
    );
    expect(p.days.map((d) => d.status).slice(0, 3)).toEqual(["done", "done", "done"]);
    expect(p.strengthDone).toBe(2);
    expect(p.walkDone).toBe(1);
  });

  it("does not let an old regular walk start the plan", () => {
    const p = buildPlan([row("Walking", "2026-09-01")], WED);
    expect(p.started).toBe(false);
    expect(p.weekNumber).toBe(1);
  });

  it("advances the week number and phase, and finishes after 8 weeks", () => {
    const p3 = buildPlan([row("Strength plan", "2026-11-16")], WED); // two weeks earlier
    expect(p3.weekNumber).toBe(3);
    expect(p3.phase).toMatch(/Add reps only if/);
    const p5 = buildPlan([row("Strength plan", "2026-11-02")], WED); // four weeks earlier
    expect(p5.weekNumber).toBe(5);
    expect(p5.phase).toMatch(/second round to 2–3/);
    const p9 = buildPlan([row("Strength plan", "2026-10-05")], WED);
    expect(p9.finished).toBe(true);
  });

  it("only counts sessions on their scheduled day toward the totals", () => {
    const p = buildPlan([row("Strength plan", "2026-12-01")], WED); // a Tuesday (walk day)
    expect(p.strengthDone).toBe(0);
  });
});

describe("isTickable and the input schema", () => {
  it("allows today and the last 13 days only", () => {
    expect(isTickable(WED, WED)).toBe(true);
    expect(isTickable("2026-11-19", WED)).toBe(true);
    expect(isTickable("2026-11-18", WED)).toBe(false);
    expect(isTickable("2026-12-03", WED)).toBe(false);
  });

  it("rejects bad kinds and dates", () => {
    expect(planSessionSchema.safeParse({ kind: "strength", date: WED }).success).toBe(true);
    expect(planSessionSchema.safeParse({ kind: "rest", date: WED }).success).toBe(false);
    expect(planSessionSchema.safeParse({ kind: "walk", date: "2026-13-40" }).success).toBe(false);
  });
});

describe("encouragement", () => {
  it("welcomes a first-timer without pressure", () => {
    expect(encouragement(buildPlan([], WED)).title).toMatch(/one small session/i);
  });

  it("celebrates a finished day and a full week", () => {
    const done = buildPlan([row("Strength plan", WED)], WED);
    expect(encouragement(done).title).toBe("Done for today");
    const full = buildPlan(
      [
        row("Strength plan", "2026-11-30"),
        row("Easy walk", "2026-12-01"),
        row("Strength plan", "2026-12-02"),
        row("Strength plan", "2026-12-04"),
        row("Easy walk", "2026-12-05"),
      ],
      "2026-12-05",
    );
    expect(encouragement(full).title).toMatch(/full week/i);
  });
});
