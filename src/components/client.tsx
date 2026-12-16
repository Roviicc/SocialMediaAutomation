"use client";

import { useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass, cx, inputClass } from "./ui";

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  size = "md",
  className,
  ...rest
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || rest.disabled} className={cx(buttonClass(variant, size), className)} {...rest}>
      {pending ? (pendingText ?? "Working…") : children}
    </button>
  );
}

// true only in the browser after hydration (avoids server/browser timezone mismatches)
const noop = () => () => {};
function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

// Shows a time in the browser's own timezone
export function LocalTime({ iso, mode = "datetime" }: { iso: string | null; mode?: "datetime" | "time" | "date" }) {
  const mounted = useMounted();
  let text = "\u00a0";
  if (mounted && iso) {
    const opts: Intl.DateTimeFormatOptions =
      mode === "time"
        ? { hour: "numeric", minute: "2-digit" }
        : mode === "date"
          ? { weekday: "short", month: "short", day: "numeric" }
          : { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
    text = new Date(iso).toLocaleString(undefined, opts);
  }
  return <time dateTime={iso ?? undefined}>{text}</time>;
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultLocal(defaultIso?: string) {
  if (defaultIso) return toLocalInput(new Date(defaultIso));
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return toLocalInput(d);
}

// datetime-local input in the browser's timezone; submits an ISO string in a hidden field
export function DateTimeField({ name, defaultIso, className }: { name: string; defaultIso?: string; className?: string }) {
  const mounted = useMounted();
  const [edited, setEdited] = useState<string | null>(null);
  const local = edited ?? (mounted ? defaultLocal(defaultIso) : "");
  const iso = local ? new Date(local).toISOString() : "";
  return (
    <>
      <input
        type="datetime-local"
        value={local}
        onChange={(e) => setEdited(e.target.value)}
        className={cx(inputClass, className)}
        required
      />
      <input type="hidden" name={name} value={iso} />
    </>
  );
}

export function ConfirmButton({
  message,
  children,
  variant = "danger",
  size = "sm",
}: {
  message: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass(variant, size)}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
