"use client";

import { Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { updateWorkout } from "@/app/actions";
import { autoSlash } from "@/components/add-workout-form";
import { formatUK, parseUKDate, type Unit } from "@/lib/workouts";

export type EditableEntry = {
  id: string;
  activity: string;
  amount: number;
  unit: Unit;
  occurredOn: string;
};

const FIELD =
  "min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

function EditDialog({ entry, onClose }: { entry: EditableEntry; onClose: () => void }) {
  const [activity, setActivity] = useState(entry.activity);
  const [unit, setUnit] = useState<Unit>(entry.unit);
  const [amount, setAmount] = useState(String(entry.amount));
  const [dateText, setDateText] = useState(formatUK(entry.occurredOn));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const dateOk = parseUKDate(dateText) !== null;

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await updateWorkout(entry.id, { activity, amount, unit, occurredOn: dateText });
      if (res.ok) onClose();
      else setError(res.error ?? "Could not save. Try again.");
    });
  }

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label="Edit entry"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-slate-900 dark:text-slate-100"
    >
      <form onSubmit={save} className="grid gap-4 p-5">
        <h2 className="text-lg font-bold">Edit entry</h2>

        <label className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          Activity
          <input
            type="text"
            maxLength={80}
            autoComplete="off"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            className={FIELD}
          />
        </label>

        <div className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          Unit
          <div
            className="grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Unit"
          >
            {(["min", "reps"] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => setUnit(u)}
                className={`rounded-full py-1.5 text-sm font-semibold transition ${
                  unit === u
                    ? "bg-white text-orange-700 shadow dark:bg-slate-700 dark:text-orange-300"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {u === "min" ? "Minutes" : "Reps"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            {unit === "min" ? "Minutes" : "Reps"}
            <input
              type="number"
              min={1}
              max={999}
              step={1}
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            Date
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="DD/MM/YYYY"
              value={dateText}
              onChange={(e) => setDateText(autoSlash(e.target.value))}
              className={`${FIELD} ${dateOk ? "" : "border-rose-400"}`}
            />
          </label>
        </div>

        <p
          role="status"
          aria-live="polite"
          className="min-h-5 text-sm text-rose-700 dark:text-rose-400"
        >
          {error}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-slate-100 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending || !activity.trim() || !dateOk || !(Number(amount) >= 1)}
            className="rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-3 font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/**
 * Pencil button that opens an editor. The dialog is portaled to <body> because the log
 * sits inside a form, and pressing Enter there must never trigger a delete button.
 */
export function EditEntry({ entry, className = "" }: { entry: EditableEntry; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Edit ${entry.activity}`}
        title="Edit"
        className={`grid size-9 place-items-center rounded-full text-slate-400 transition hover:bg-orange-100 hover:text-orange-600 focus-visible:outline-2 focus-visible:outline-orange-500 dark:hover:bg-orange-950 ${className}`}
      >
        <Pencil aria-hidden="true" className="size-5" />
      </button>
      {open &&
        createPortal(<EditDialog entry={entry} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
