"use client";

import { Download, Share, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const noopSubscribe = () => () => {};

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * "Add to home screen". Android/Chrome gets the real install prompt; iPhone has no
 * such prompt, so it shows the Share-sheet steps. Hidden once the app is installed.
 */
export function InstallButton() {
  const standalone = useSyncExternalStore(noopSubscribe, isStandalone, () => true);
  const ios = useSyncExternalStore(noopSubscribe, isIOS, () => false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      await prompt.userChoice;
      setPrompt(null);
    } else {
      setHelp(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-sm font-medium backdrop-blur transition hover:bg-white/30"
      >
        <Download aria-hidden="true" className="size-4" />
        Add to home screen
      </button>

      {help && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add to home screen"
          className="fixed inset-0 z-50 grid items-end bg-slate-950/50 p-4 text-slate-900 sm:place-items-center dark:text-slate-100"
          onClick={() => setHelp(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setHelp(false)}
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
            <h2 className="text-lg font-bold">Add Tandem to your home screen</h2>
            {ios ? (
              <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
                <li>
                  Open this page in <strong>Safari</strong>.
                </li>
                <li>
                  Tap the <Share aria-hidden="true" className="inline size-4 align-text-bottom" />{" "}
                  <strong>Share</strong> button.
                </li>
                <li>
                  Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
                <li>
                  Open the browser menu (<strong>⋮</strong> or <strong>Share</strong>).
                </li>
                <li>
                  Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
              </ol>
            )}
          </div>
        </div>
      )}
    </>
  );
}
