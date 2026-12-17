"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { addDays, DEFAULT_TIME_ZONE, dayKeyIn, keyToUtcMs, wallTimeIn, zonedToIso } from "@/lib/tz";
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

// true only in the browser after hydration (avoids server/browser clock mismatches)
const noop = () => () => {};
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

// The owner's time zone (APP_TIMEZONE). Every date and time in the app is shown in it.
const TimeZoneContext = createContext(DEFAULT_TIME_ZONE);

export function TimeZoneProvider({ timeZone, children }: { timeZone: string; children: React.ReactNode }) {
  return <TimeZoneContext.Provider value={timeZone}>{children}</TimeZoneContext.Provider>;
}

export function useTimeZone() {
  return useContext(TimeZoneContext);
}

// Shows a time in the app's time zone
export function LocalTime({
  iso,
  mode = "datetime",
}: {
  iso: string | null;
  // "relative": "Today 2:00 PM", "Tomorrow 9:00 AM", otherwise "Fri, Dec 18, 10:00 AM"
  mode?: "datetime" | "time" | "date" | "relative";
}) {
  const mounted = useMounted();
  const timeZone = useTimeZone();
  let text = "\u00a0";
  if (mounted && iso) {
    const d = new Date(iso);
    const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", timeZone };
    if (mode === "relative") {
      const diff = Math.round((keyToUtcMs(dayKeyIn(d, timeZone)) - keyToUtcMs(dayKeyIn(new Date(), timeZone))) / 86400000);
      const day = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : null;
      text = day
        ? `${day} ${d.toLocaleTimeString(undefined, time)}`
        : d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", ...time });
    } else {
      const opts: Intl.DateTimeFormatOptions =
        mode === "time"
          ? time
          : mode === "date"
            ? { weekday: "short", month: "short", day: "numeric", timeZone }
            : { weekday: "short", month: "short", day: "numeric", ...time };
      text = d.toLocaleString(undefined, opts);
    }
  }
  return <time dateTime={iso ?? undefined}>{text}</time>;
}

// Default schedule time: the next whole hour, in the app's time zone
export function nextWholeHour(timeZone: string): { date: string; time: string } {
  const now = wallTimeIn(Date.now(), timeZone);
  const hour = Number(now.time.slice(0, 2)) + 1;
  return hour >= 24
    ? { date: addDays(now.date, 1), time: "00:00" }
    : { date: now.date, time: `${String(hour).padStart(2, "0")}:00` };
}

// Compact date-time input (reschedule rows) in the app's time zone; submits an ISO string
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
  const timeZone = useTimeZone();
  const [edited, setEdited] = useState<string | null>(null);
  let local = edited ?? "";
  if (edited === null && mounted) {
    const w = defaultIso ? wallTimeIn(defaultIso, timeZone) : nextWholeHour(timeZone);
    local = `${w.date}T${w.time}`;
  }
  const [date, time] = local.split("T");
  const iso = date && time ? (zonedToIso(date, time.slice(0, 5), timeZone) ?? "") : "";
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
