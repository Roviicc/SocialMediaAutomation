"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass, cx, inputClass, type ButtonSize, type ButtonVariant } from "./ui";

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
  variant?: ButtonVariant;
  size?: ButtonSize;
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
export function LocalTime({
  iso,
  mode = "datetime",
}: {
  iso: string | null;
  // "relative": "Today 2:00 PM", "Tomorrow 9:00 AM", otherwise "Fri, Dec 18, 10:00 AM"
  mode?: "datetime" | "time" | "date" | "relative";
}) {
  const mounted = useMounted();
  let text = "\u00a0";
  if (mounted && iso) {
    const d = new Date(iso);
    const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
    if (mode === "relative") {
      const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const diff = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
      const day = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : null;
      text = day
        ? `${day} ${d.toLocaleTimeString(undefined, time)}`
        : d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", ...time });
    } else {
      const opts: Intl.DateTimeFormatOptions =
        mode === "time"
          ? time
          : mode === "date"
            ? { weekday: "short", month: "short", day: "numeric" }
            : { weekday: "short", month: "short", day: "numeric", ...time };
      text = d.toLocaleString(undefined, opts);
    }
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
export function DateTimeField({
  name,
  defaultIso,
  className,
  id,
  ...aria
}: {
  name: string;
  defaultIso?: string;
  className?: string;
  id?: string;
  "aria-label"?: string;
}) {
  const mounted = useMounted();
  const [edited, setEdited] = useState<string | null>(null);
  const local = edited ?? (mounted ? defaultLocal(defaultIso) : "");
  const iso = local ? new Date(local).toISOString() : "";
  return (
    <>
      <input
        id={id}
        {...aria}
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
  className,
}: {
  message: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cx(buttonClass(variant, size), className)}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

// Submit button that lives outside its <form> (linked with the form attribute),
// e.g. "Save post" in the page header. Shows a pending label after submit.
export function ExternalSubmitButton({
  form,
  children,
  pendingText = "Saving…",
  variant = "primary",
  size = "md",
  className,
}: {
  form: string;
  children: React.ReactNode;
  pendingText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const el = document.getElementById(form);
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onSubmit = () => {
      setPending(true);
      timer = setTimeout(() => setPending(false), 15000);
    };
    el.addEventListener("submit", onSubmit);
    return () => {
      el.removeEventListener("submit", onSubmit);
      clearTimeout(timer);
    };
  }, [form]);
  return (
    <button type="submit" form={form} disabled={pending} className={cx(buttonClass(variant, size), className)}>
      {pending ? pendingText : children}
    </button>
  );
}
