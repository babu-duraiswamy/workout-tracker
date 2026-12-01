import { db, schema } from "@/db";
import { fixName } from "@/lib/names";

/** Create the user row on first sign-in, or refresh the name on later sign-ins. */
export async function ensureUser(email: string, name?: string | null) {
  const fixed = name ? fixName(name) : null;
  const [row] = await db
    .insert(schema.users)
    .values({ email: email.toLowerCase(), name: fixed })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { name: fixed },
    })
    .returning();
  if (!row) throw new Error("Could not create the user record.");
  return row;
}
