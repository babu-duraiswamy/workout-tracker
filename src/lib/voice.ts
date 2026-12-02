/**
 * Turns what a person says ("push ups 10", "work out 5 minutes", "1.5 kg 10")
 * into a workout selection. Pure, so it is unit-tested directly.
 */
import { ACTIVITIES, type Unit } from "@/lib/workouts";

export type VoiceWorkout = { activity: string; unit: Unit; amount: number };

const ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

/** "one point five" -> "1.5", "twenty five" -> "25". Digits pass through. */
function numberWordsToDigits(text: string): string {
  const tokens = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] as string;
    let n: number | undefined;
    if (t in TENS) {
      n = TENS[t] as number;
      const next = tokens[i + 1];
      if (next !== undefined && next in ONES && (ONES[next] as number) < 10) {
        n += ONES[next] as number;
        i++;
      }
    } else if (t in ONES) {
      n = ONES[t] as number;
    }
    if (n === undefined) {
      out.push(t);
      continue;
    }
    let value = String(n);
    if (tokens[i + 1] === "point") {
      let decimals = "";
      let j = i + 2;
      while (j < tokens.length) {
        const d = tokens[j] as string;
        if (d in ONES && (ONES[d] as number) < 10) decimals += ONES[d];
        else if (/^\d$/.test(d)) decimals += d;
        else break;
        j++;
      }
      if (decimals) {
        value += `.${decimals}`;
        i = j - 1;
      }
    }
    out.push(value);
  }
  return out.join(" ");
}

/** Spoken names that no longer have a tile but still map to a stable activity name. */
const VOICE_ONLY = [{ label: "Workout", activity: "Workout", unit: "min" as Unit }];

const MIN_WORDS = /^(minutes?|mins?|min)$/;
const REP_WORDS = /^(reps?|repetitions?|times)$/;
const KG_WORDS = /^(kgs?|kilos?|kilograms?)$/;

/** Lowercase letters only, so "Push-ups", "push ups" and "pushups" all compare equal. */
function squash(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Parse a spoken phrase, or return null when it has no activity or no usable amount. */
export function parseVoiceWorkout(transcript: string): VoiceWorkout | null {
  const text = numberWordsToDigits(
    transcript
      .toLowerCase()
      .replace(/[-,;!?]/g, " ")
      .replace(/\.(?!\d)/g, " ")
      .replace(/(\d)\s*(kg|kgs)\b/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim(),
  );
  if (!text) return null;

  const words = text.split(" ");

  // Weights lifted: "1.5 kg 10" -> activity "1.5 kg", 10 reps.
  const weight = words[0]?.match(/^\d+(?:\.\d+)?$/) ? words[0] : null;
  if (weight && KG_WORDS.test(words[1] ?? "")) {
    const reps = words.slice(2).find((w) => /^\d+$/.test(w));
    if (!reps) return null;
    const amount = Number(reps);
    if (amount < 1 || amount > 999) return null;
    return { activity: `${Number(weight)} kg`, unit: "reps", amount };
  }

  // Everything else: "<activity> <amount> [minutes|reps]".
  const last = words[words.length - 1] as string;
  const hasUnitWord = MIN_WORDS.test(last) || REP_WORDS.test(last);
  const amountIndex = hasUnitWord ? words.length - 2 : words.length - 1;
  const amountWord = words[amountIndex];
  if (amountWord === undefined || !/^\d+$/.test(amountWord)) return null;
  const amount = Number(amountWord);
  if (amount < 1 || amount > 999) return null;

  const name = words.slice(0, amountIndex).join(" ");
  if (!name) return null;

  const key = squash(name);
  const known = [...ACTIVITIES, ...VOICE_ONLY].find(
    (a) => squash(a.label) === key || squash(a.activity) === key,
  );
  const unit: Unit = MIN_WORDS.test(last)
    ? "min"
    : REP_WORDS.test(last)
      ? "reps"
      : (known?.unit ?? "min");

  return { activity: known ? known.activity : capitalise(name), unit, amount };
}
