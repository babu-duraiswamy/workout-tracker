/**
 * Display-name fixes. Google profiles give "Abhay Krishna"; the app shows
 * "Abhay Krishna (Mridula)". Idempotent, so applying it twice changes nothing.
 */
const OVERRIDES: { from: RegExp; to: string }[] = [
  { from: /\bAbhay Krishna\b(?!\s*\(Mridula\))/gi, to: "Abhay Krishna (Mridula)" },
];

export function fixName(name: string): string {
  return OVERRIDES.reduce((n, o) => n.replace(o.from, o.to), name);
}

/** Name shown for a person: their (fixed) profile name, else the part of their email before "@". */
export function displayName(name: string | null | undefined, email: string): string {
  const fixed = name?.trim() ? fixName(name.trim()) : "";
  return fixed || email.split("@")[0] || "Someone";
}

/** First word for greetings, but keep a name that carries a bracketed note whole. */
export function greetingName(name: string): string {
  return name.includes("(") ? name : (name.split(" ")[0] ?? name);
}
