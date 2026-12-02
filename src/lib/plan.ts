/**
 * The 8-week beginner strength plan: schedule, progress and encouragement.
 * Pure, so it is unit-tested directly.
 *
 * Ticking a session saves an ordinary log entry (no extra table): "Strength plan"
 * or "Easy walk", 12 minutes. Progress is read back from the person's own entries.
 */
import { z } from "zod";
import { activityKind, parseUKDate, shiftDate } from "@/lib/workouts";

export const PLAN_WEEKS = 8;
export const PLAN_SESSIONS_PER_WEEK = 5;
export const PLAN_SESSION_MIN = 12;
export const PLAN_STRENGTH_ACTIVITY = "Strength plan";
export const PLAN_WALK_ACTIVITY = "Easy walk";

export type PlanKind = "strength" | "walk";
type DayKind = PlanKind | "rest";

/** Index is the weekday: 0 = Sunday. */
const SCHEDULE: { kind: DayKind; label: string }[] = [
  { kind: "rest", label: "Rest" },
  { kind: "strength", label: "Strength workout A" },
  { kind: "walk", label: "Easy walk" },
  { kind: "strength", label: "Strength workout B" },
  { kind: "rest", label: "Rest or gentle mobility" },
  { kind: "strength", label: "Strength workout A" },
  { kind: "walk", label: "Easy walk" },
];

export const PLAN_EXERCISES = [
  { name: "Chair sit-to-stand", how: "8–10 reps", tip: "Lean forward, stand up, sit down slowly." },
  { name: "Wall push-up", how: "8–10 reps", tip: "Hands on the wall at chest height." },
  { name: "Resistance-band row", how: "10–12 reps", tip: "Anchor the band securely. Elbows back." },
  { name: "Glute bridge", how: "10–12 reps", tip: "Lift hips, pause, lower slowly." },
  { name: "Light dumbbell curl", how: "8–10 reps", tip: "1.5 kg only if comfortable." },
  { name: "Bird dog", how: "6 reps each side", tip: "Only as far as you stay steady." },
];

const PHASES = [
  "One easy round of the six exercises. Do four if six feels like a lot.",
  "One round. Add reps only if it feels comfortable.",
  "Add a second round to 2–3 exercises.",
  "Add a second round to more exercises, or a slightly stronger band.",
];

export function phaseFor(week: number): string {
  return PHASES[Math.min(PHASES.length - 1, Math.max(0, Math.floor((week - 1) / 2)))] as string;
}

function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function mondayOf(date: string): string {
  return shiftDate(date, -((weekday(date) + 6) % 7));
}

function daysBetween(a: string, b: string): number {
  const t = (s: string) => {
    const [y, m, d] = s.split("-").map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((t(b) - t(a)) / 86_400_000);
}

/** What the plan asks for on this date. */
export function planKindFor(date: string): DayKind {
  return (SCHEDULE[weekday(date)] as { kind: DayKind }).kind;
}

/** The log entry saved when a session is ticked. */
export function planEntry(kind: PlanKind) {
  return {
    activity: kind === "strength" ? PLAN_STRENGTH_ACTIVITY : PLAN_WALK_ACTIVITY,
    amount: PLAN_SESSION_MIN,
    unit: "min" as const,
  };
}

export const planSessionSchema = z.object({
  kind: z.enum(["strength", "walk"]),
  date: z.string().refine((v) => parseUKDate(v) !== null),
});

/** A session can be ticked for today or the last 13 days, never the future. */
export function isTickable(date: string, today: string): boolean {
  return date <= today && date >= shiftDate(today, -13);
}

export type PlanRow = { activity: string; occurredOn: string };

export type DayStatus = "done" | "today" | "missed" | "upcoming" | "rest" | "before";
export type PlanDay = {
  date: string;
  weekday: number;
  kind: DayKind;
  label: string;
  status: DayStatus;
};

export type Plan = {
  started: boolean;
  weekNumber: number;
  finished: boolean;
  phase: string;
  days: PlanDay[];
  today: PlanDay;
  weekDone: number;
  strengthDone: number;
  walkDone: number;
  sessionsDone: number;
  sessionsTarget: number;
};

/** Build the plan view from one person's own entries. */
export function buildPlan(rows: PlanRow[], today: string): Plan {
  const strengthDates = new Set<string>();
  const walkDates = new Set<string>();
  const anchors: string[] = [];
  for (const r of rows) {
    const a = r.activity.trim().toLowerCase();
    if (a === "strength plan" || a === "easy walk") anchors.push(r.occurredOn);
    if (a === "strength plan" || a === "strength training") strengthDates.add(r.occurredOn);
    else if (activityKind(r.activity) === "walk") walkDates.add(r.occurredOn);
  }

  const started = anchors.length > 0;
  const firstTick = started ? anchors.reduce((a, b) => (a < b ? a : b)) : null;
  const startMonday = mondayOf(firstTick ?? today);
  const thisMonday = mondayOf(today);
  const weekNumber = Math.floor(daysBetween(startMonday, thisMonday) / 7) + 1;

  const isDone = (kind: DayKind, date: string) =>
    kind === "strength" ? strengthDates.has(date) : kind === "walk" ? walkDates.has(date) : false;

  const days: PlanDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = shiftDate(thisMonday, i);
    const wd = weekday(date);
    const { kind, label } = SCHEDULE[wd] as { kind: DayKind; label: string };
    let status: DayStatus;
    if (kind === "rest") status = "rest";
    else if (isDone(kind, date)) status = "done";
    else if (date > today) status = "upcoming";
    else if (date === today) status = "today";
    else status = firstTick !== null && date >= firstTick ? "missed" : "before";
    days.push({ date, weekday: wd, kind, label, status });
  }

  let strengthDone = 0;
  let walkDone = 0;
  for (let i = 0; i < PLAN_WEEKS * 7; i++) {
    const date = shiftDate(startMonday, i);
    if (date > today) break;
    const kind = planKindFor(date);
    if (kind === "strength" && strengthDates.has(date)) strengthDone++;
    if (kind === "walk" && walkDates.has(date)) walkDone++;
  }

  return {
    started,
    weekNumber,
    finished: weekNumber > PLAN_WEEKS,
    phase: phaseFor(weekNumber),
    days,
    today: days.find((d) => d.date === today) as PlanDay,
    weekDone: days.filter((d) => d.status === "done").length,
    strengthDone,
    walkDone,
    sessionsDone: strengthDone + walkDone,
    sessionsTarget: PLAN_WEEKS * PLAN_SESSIONS_PER_WEEK,
  };
}

/** A warm message for where the person is right now. Never scolds about missed days. */
export function encouragement(plan: Plan): { title: string; body: string } {
  const n = plan.sessionsDone;
  const sessions = `${n} ${n === 1 ? "session" : "sessions"}`;

  if (plan.finished) {
    return {
      title: "You finished the 8 weeks!",
      body: `${sessions} of strength and walking, built one short visit at a time. Be proud, then pick your next step.`,
    };
  }
  if (!plan.started) {
    return {
      title: "Start with one small session",
      body: "Just 12 minutes. When you finish, tap the big button. That tick is the whole job.",
    };
  }
  if (plan.weekDone >= PLAN_SESSIONS_PER_WEEK) {
    return {
      title: "A full week. Wow.",
      body: `All ${PLAN_SESSIONS_PER_WEEK} sessions done this week. Your body is getting stronger because you keep showing up.`,
    };
  }
  switch (plan.today.status) {
    case "done":
      return {
        title: "Done for today",
        body: `You showed up, and that is the win. ${sessions} so far, each one making everyday life a little easier.`,
      };
    case "rest":
      return {
        title: "Rest is part of the plan",
        body: `Your muscles grow while you rest. ${sessions} done so far. Enjoy the break.`,
      };
    default:
      return {
        title: `Today: ${plan.today.label}`,
        body:
          n === 0
            ? "About 12 minutes, gently. Rest whenever you need to."
            : `${sessions} done so far. About 12 minutes today, gently, and you add one more.`,
      };
  }
}
