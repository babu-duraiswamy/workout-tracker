import { Check, Footprints, HeartHandshake, Moon, Sparkles, Trophy } from "lucide-react";
import { completePlanSession } from "@/app/actions";
import { PlanTickButton } from "@/components/plan-tick-button";
import {
  encouragement,
  PLAN_EXERCISES,
  PLAN_SESSION_MIN,
  PLAN_SESSIONS_PER_WEEK,
  PLAN_WEEKS,
  type Plan,
  type PlanDay,
} from "@/lib/plan";

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CARD =
  "rounded-3xl border border-white/60 bg-white/70 p-5 shadow-lg shadow-orange-900/5 backdrop-blur dark:border-white/10 dark:bg-slate-900/60";

function DayCell({ day }: { day: PlanDay }) {
  const name = NAMES[day.weekday] as string;
  const base = "grid size-11 place-items-center rounded-full border-2 text-sm font-bold transition";
  const letter = (
    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
      {LETTERS[day.weekday]}
    </span>
  );

  let circle: React.ReactNode;
  switch (day.status) {
    case "done":
      circle = (
        <span className={`${base} border-emerald-500 bg-emerald-500 text-white`}>
          <Check aria-hidden="true" className="size-5" strokeWidth={3} />
        </span>
      );
      break;
    case "rest":
      circle = (
        <span
          className={`${base} border-transparent bg-slate-100 text-slate-400 dark:bg-slate-800`}
        >
          <Moon aria-hidden="true" className="size-4" />
        </span>
      );
      break;
    case "upcoming":
      circle = (
        <span className={`${base} border-slate-200 text-slate-300 dark:border-slate-700`}>
          {day.kind === "walk" ? (
            <Footprints aria-hidden="true" className="size-4" />
          ) : (
            <Sparkles aria-hidden="true" className="size-4" />
          )}
        </span>
      );
      break;
    default: {
      // today, missed, before: tappable. Missed days are soft and inviting, not red.
      const isToday = day.status === "today";
      circle = (
        <form action={completePlanSession.bind(null, day.kind, day.date)}>
          <PlanTickButton
            label={`Mark ${name} done: ${day.label}`}
            className={`${base} active:scale-90 ${
              isToday
                ? "border-orange-500 bg-orange-50 text-orange-600 ring-4 ring-orange-500/20 dark:bg-orange-950"
                : "border-dashed border-slate-300 text-slate-400 hover:border-orange-400 hover:text-orange-500 dark:border-slate-600"
            }`}
          >
            <Check aria-hidden="true" className="size-5" strokeWidth={3} />
          </PlanTickButton>
        </form>
      );
    }
  }

  return (
    <li className="grid justify-items-center gap-1">
      {letter}
      {circle}
    </li>
  );
}

export function PlanCard({
  plan,
  partner,
}: {
  plan: Plan;
  partner: { name: string; weekDone: number } | null;
}) {
  const note = encouragement(plan);
  const today = plan.today;
  const todayPending = today.status === "today" && !plan.finished;
  const pct = Math.round((plan.sessionsDone / plan.sessionsTarget) * 100);

  return (
    <section aria-labelledby="plan-h" className={`${CARD} grid gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="plan-h" className="text-xl font-bold tracking-tight">
            My 8-week strength plan
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {plan.finished
              ? "All 8 weeks complete"
              : `Week ${plan.weekNumber} of ${PLAN_WEEKS} · ${PLAN_SESSIONS_PER_WEEK} sessions a week`}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
          {plan.weekDone}/{PLAN_SESSIONS_PER_WEEK} this week
        </span>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-rose-50 p-4 dark:from-orange-950/40 dark:to-rose-950/40">
        <p className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
          {plan.finished || today.status === "done" ? (
            <Trophy aria-hidden="true" className="size-5 shrink-0 text-amber-500" />
          ) : null}
          {note.title}
        </p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{note.body}</p>
        {todayPending && (
          <form action={completePlanSession.bind(null, today.kind, today.date)} className="mt-3">
            <PlanTickButton
              label={`Mark today done: ${today.label}`}
              className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 active:scale-[0.98] disabled:opacity-60"
            >
              <span className="inline-flex items-center justify-center gap-2">
                <Check aria-hidden="true" className="size-6" strokeWidth={3} />I did it
              </span>
            </PlanTickButton>
          </form>
        )}
      </div>

      <ol className="grid grid-cols-7 gap-1" aria-label="This week">
        {plan.days.map((d) => (
          <DayCell key={d.date} day={d} />
        ))}
      </ol>

      <div>
        <div className="mb-1 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
          <span>
            {plan.sessionsDone} of {plan.sessionsTarget} sessions
          </span>
          <span>{pct}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Plan progress"
          aria-valuemin={0}
          aria-valuemax={plan.sessionsTarget}
          aria-valuenow={plan.sessionsDone}
          className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {partner && (
        <p className="flex items-center gap-2 text-sm text-indigo-900 dark:text-indigo-100">
          <HeartHandshake aria-hidden="true" className="size-4 shrink-0 text-indigo-500" />
          <span>
            <strong>{partner.name}</strong> has done {partner.weekDone} of {PLAN_SESSIONS_PER_WEEK}{" "}
            this week.
          </span>
        </p>
      )}

      <details className="group rounded-2xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-700">
        <summary className="cursor-pointer font-semibold">
          The 6 exercises · about {PLAN_SESSION_MIN} min
        </summary>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Warm up for 2 minutes first. {plan.phase}
        </p>
        <ol className="mt-2 grid gap-1.5">
          {PLAN_EXERCISES.map((e, i) => (
            <li key={e.name}>
              <strong>
                {i + 1}. {e.name}
              </strong>{" "}
              · {e.how}
              <span className="block text-xs text-slate-500 dark:text-slate-400">{e.tip}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Move slowly and rest whenever needed. Stop for sharp pain, dizziness or unusual
          breathlessness.
        </p>
      </details>
    </section>
  );
}
