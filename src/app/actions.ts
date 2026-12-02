"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db, schema } from "@/db";
import { isTickable, planEntry, planKindFor, planSessionSchema } from "@/lib/plan";
import { todayIST, workoutInputSchema } from "@/lib/workouts";

export type AddState = { error?: string; ok?: boolean };

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function addWorkout(_prev: AddState, formData: FormData): Promise<AddState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your session has expired. Please sign in again." };

  const parsed = workoutInputSchema.safeParse({
    activity: formData.get("activity"),
    amount: formData.get("amount"),
    unit: formData.get("unit"),
    occurredOn: formData.get("occurredOn"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  await db.insert(schema.workouts).values({ ...parsed.data, userId });
  revalidatePath("/");
  return { ok: true };
}

/** Change an entry you logged: activity, amount, unit or date. Other people's entries are never touched. */
export async function updateWorkout(id: string, input: unknown): Promise<AddState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your session has expired. Please sign in again." };
  if (!z.uuid().safeParse(id).success) return { error: "That entry could not be found." };

  const parsed = workoutInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const updated = await db
    .update(schema.workouts)
    .set(parsed.data)
    .where(and(eq(schema.workouts.id, id), eq(schema.workouts.userId, userId)))
    .returning({ id: schema.workouts.id });
  if (updated.length === 0) return { error: "You can only change your own entries." };

  revalidatePath("/");
  return { ok: true };
}

/**
 * Tick a session of the 8-week plan. Saves a normal log entry, so the other person sees it too.
 * Ignores repeat taps, future dates, old dates and a kind that doesn't match that day's plan.
 */
export async function completePlanSession(kind: string, date: string): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return;
  const parsed = planSessionSchema.safeParse({ kind, date });
  if (!parsed.success) return;
  if (!isTickable(parsed.data.date, todayIST())) return;
  if (planKindFor(parsed.data.date) !== parsed.data.kind) return;

  const entry = planEntry(parsed.data.kind);
  const [existing] = await db
    .select({ id: schema.workouts.id })
    .from(schema.workouts)
    .where(
      and(
        eq(schema.workouts.userId, userId),
        eq(schema.workouts.occurredOn, parsed.data.date),
        eq(schema.workouts.activity, entry.activity),
      ),
    )
    .limit(1);
  if (!existing) {
    await db.insert(schema.workouts).values({ ...entry, occurredOn: parsed.data.date, userId });
  }
  revalidatePath("/");
}

/** Anyone signed in can see the shared log, but only the person who logged an entry can remove it. */
export async function deleteWorkout(id: string): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return;
  if (!z.uuid().safeParse(id).success) return;

  await db
    .delete(schema.workouts)
    .where(and(eq(schema.workouts.id, id), eq(schema.workouts.userId, userId)));
  revalidatePath("/");
}

const idsSchema = z.array(z.uuid()).min(1).max(500);

/** Remove several of your own entries at once. Anything not yours is ignored by the query. */
export async function deleteSelected(formData: FormData): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return;
  const ids = idsSchema.safeParse(formData.getAll("ids"));
  if (!ids.success) return;

  await db
    .delete(schema.workouts)
    .where(and(inArray(schema.workouts.id, ids.data), eq(schema.workouts.userId, userId)));
  revalidatePath("/");
}

/** Remove every entry you have logged. The other person's entries are never touched. */
export async function clearMyWorkouts(): Promise<void> {
  const userId = await currentUserId();
  if (!userId) return;

  await db.delete(schema.workouts).where(eq(schema.workouts.userId, userId));
  revalidatePath("/");
}
