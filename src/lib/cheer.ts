/**
 * Words for the shareable cheer card. Pure, so it is unit-tested directly.
 * The message grows with the effort, but never talks down a small session.
 */
import type { Unit } from "@/lib/workouts";

export type CheerEntry = { activity: string; unit: Unit; amount: number };
export type Cheer = { headline: string; detail: string; message?: string };
export type CheerKind = "cheer" | "welcome-back";

// Smallest amount for each tier, biggest first: [big, significant, solid].
const TIERS: Record<Unit, [number, number, number]> = {
  min: [45, 30, 15],
  reps: [50, 25, 10],
};

export function cheerFor(entry: CheerEntry, kind: CheerKind = "cheer"): Cheer {
  if (kind === "welcome-back") {
    return {
      headline: "Welcome back!",
      message:
        "Keeping going is tough when life throws other challenges at you. We are so glad you are back.",
      detail: describe(entry),
    };
  }
  const [big, significant, solid] = TIERS[entry.unit];
  const headline =
    entry.amount >= big
      ? "Wow! That is a seriously big workout!"
      : entry.amount >= significant
        ? "Yay! That is a significant workout!"
        : entry.amount >= solid
          ? "Great job! That is a solid workout!"
          : "Nice! Every bit counts. You showed up!";
  return { headline, detail: describe(entry) };
}

function describe(entry: CheerEntry): string {
  return `${entry.activity} · ${entry.amount} ${entry.unit === "reps" ? "reps" : "min"}`;
}
