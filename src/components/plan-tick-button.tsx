"use client";

import { useFormStatus } from "react-dom";

/** Submit button for a plan form. Shows "Saving…" so a double tap can't tick twice. */
export function PlanTickButton({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className: string;
  label: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={label} className={className}>
      {pending ? "Saving…" : children}
    </button>
  );
}
