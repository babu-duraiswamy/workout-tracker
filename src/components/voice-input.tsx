"use client";

import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { parseVoiceWorkout, type VoiceWorkout } from "@/lib/voice";

// The Web Speech API is not in TypeScript's DOM lib, so declare the small part we use.
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { results: ArrayLike<SpeechResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};

/** Fills the form from speech. It never submits: the person still taps Log. */
export function VoiceInput({ onResult }: { onResult: (w: VoiceWorkout) => void }) {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => getCtor() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [message, setMessage] = useState("");
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.continuous = false;
    rec.interimResults = true;
    let last = "";
    let parsed: VoiceWorkout | null = null;

    rec.onresult = (e) => {
      last = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(" ")
        .trim();
      setHeard(last);
      // Select as soon as it makes sense, not only when the browser decides you have stopped.
      const p = parseVoiceWorkout(last);
      if (p) {
        parsed = p;
        onResult(p);
      }
    };
    rec.onerror = (e) => {
      setMessage(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone is blocked. Allow it in the browser to use voice."
          : e.error === "no-speech"
            ? "Didn't hear anything. Try again."
            : "Voice input failed. Try again.",
      );
    };
    rec.onend = () => {
      setListening(false);
      if (last && !parsed) {
        setMessage(`Heard "${last}". Say it like "Push ups 10" or "Walking 15 minutes".`);
      }
    };

    setHeard("");
    setMessage("");
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setMessage("Voice input could not start. Try again.");
    }
  }

  return (
    <div className="grid gap-1.5">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={listening}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 active:scale-[0.98] ${
          listening
            ? "animate-pulse border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200"
            : "border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200"
        }`}
      >
        {listening ? (
          <MicOff aria-hidden="true" className="size-5" />
        ) : (
          <Mic aria-hidden="true" className="size-5" />
        )}
        {listening ? "Listening… tap to stop" : "Speak your workout"}
      </button>
      <p
        role="status"
        aria-live="polite"
        className="min-h-4 text-xs text-slate-600 dark:text-slate-400"
      >
        {message ||
          (heard ? `Heard: “${heard}”` : 'Say e.g. "Push ups 10" or "Stretching 5 minutes".')}
      </p>
    </div>
  );
}
