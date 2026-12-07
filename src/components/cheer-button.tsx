"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { cheerFor, type CheerEntry, type CheerKind } from "@/lib/cheer";

const SIZE = 1080;

/** Small seeded random generator, so a card's confetti is stable for the same entry. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function drawCard(
  entry: CheerEntry,
  name: string,
  when: string,
  kind: CheerKind,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  const { headline, detail, message } = cheerFor(entry, kind);

  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, "#fb923c");
  bg.addColorStop(0.5, "#f43f5e");
  bg.addColorStop(1, "#4f46e5");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Confetti.
  const rand = seeded(entry.amount * 7919 + entry.activity.length * 104729);
  const colors = ["#ffffff", "#fde68a", "#a7f3d0", "#bae6fd", "#fecdd3"];
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.globalAlpha = 0.35 + rand() * 0.5;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)] as string;
    ctx.translate(rand() * SIZE, rand() * SIZE);
    ctx.rotate(rand() * Math.PI);
    const s = 14 + rand() * 26;
    if (rand() > 0.5) {
      ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, s / 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  ctx.font = `160px ${sans}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("🎉", SIZE / 2, 230);

  ctx.font = `800 88px ${sans}`;
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 18;
  const lines = wrap(ctx, headline, 880);
  lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, 440 + i * 104));
  ctx.shadowBlur = 0;

  let bottom = 440 + lines.length * 104;
  if (message) {
    ctx.font = `600 48px ${sans}`;
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    const body = wrap(ctx, message, 800);
    body.forEach((l, i) => ctx.fillText(l, SIZE / 2, bottom - 10 + i * 64));
    bottom += body.length * 64;
  }

  // The entry, on a white pill.
  const pillY = bottom + 50;
  ctx.font = `700 54px ${sans}`;
  const pillW = Math.min(960, ctx.measureText(detail).width + 120);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect((SIZE - pillW) / 2, pillY, pillW, 110, 55);
  ctx.fill();
  ctx.fillStyle = "#c2410c";
  ctx.fillText(detail, SIZE / 2, pillY + 56);

  ctx.font = `500 40px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText([name, when].filter(Boolean).join(" · "), SIZE / 2, SIZE - 120);
  ctx.font = `800 44px ${sans}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Tandem", SIZE / 2, SIZE - 60);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not make the image."))),
      "image/png",
    ),
  );
}

/** One tap: draw a cheer card, then open the share sheet (phones) or download it. */
export function CheerButton({
  entry,
  name,
  when,
  kind = "cheer",
}: {
  entry: CheerEntry;
  name: string;
  when: string;
  kind?: CheerKind;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function make() {
    setBusy(true);
    setError("");
    try {
      const blob = await drawCard(entry, name, when, kind);
      const file = new File([blob], `tandem-${kind}-${entry.activity.replace(/\W+/g, "-")}.png`, {
        type: "image/png",
      });
      const c = cheerFor(entry, kind);
      const text = [c.headline, c.message, c.detail].filter(Boolean).join(" ");
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      // Closing the share sheet is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setError("Could not make the card. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid justify-items-center gap-1">
      <button
        type="button"
        onClick={make}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-600/30 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 active:scale-95 disabled:opacity-60"
      >
        <Sparkles aria-hidden="true" className="size-4" />
        {busy
          ? "Making your card…"
          : kind === "welcome-back"
            ? "Make a welcome-back card"
            : "Make a cheer card"}
      </button>
      {error && <p className="text-xs text-rose-700 dark:text-rose-400">{error}</p>}
    </div>
  );
}
