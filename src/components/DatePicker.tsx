"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { addDays, addMonths, formatDayKey, weekdayOf } from "@/lib/tz";
import { Icon } from "./icons";
import { cx, iconButtonClass } from "./ui";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const monthOf = (key: string) => key.slice(0, 7);
const firstOfMonth = (key: string) => `${monthOf(key)}-01`;

// 6 weeks starting on the Sunday on or before the 1st of the month
function monthGrid(monthKey: string): string[] {
  const first = `${monthKey}-01`;
  const start = addDays(first, -weekdayOf(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

function nextMonday(today: string) {
  const days = (8 - weekdayOf(today)) % 7 || 7;
  return addDays(today, days);
}

// Calendar date picker. Desktop: a popover under the field. Phone: a bottom sheet.
// Days before `min` can't be picked; days in `marked` get a dot (posts already scheduled).
export function DatePicker({
  id,
  value,
  onChange,
  today,
  min,
  marked,
  invalid,
  describedBy,
  timeZoneLabel,
}: {
  id?: string;
  value: string | null;
  onChange: (value: string | null) => void;
  today: string;
  min?: string;
  marked?: Set<string>;
  invalid?: boolean;
  describedBy?: string;
  timeZoneLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  // Desktop: open upwards when there isn't room for the popover below the field
  const [above, setAbove] = useState(false);
  const [view, setView] = useState(monthOf(value ?? today));
  const [focus, setFocus] = useState(value ?? today);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const isDisabled = (key: string) => !!min && key < min;

  function openPicker() {
    const start = value ?? (min && today < min ? min : today);
    setView(monthOf(start));
    setFocus(start);
    const rect = triggerRef.current?.getBoundingClientRect();
    setAbove(!!rect && window.innerHeight - rect.bottom < 440 && rect.top > 440);
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  const isDesktop = () => window.matchMedia("(min-width: 640px)").matches;

  function pick(key: string) {
    if (isDisabled(key)) return;
    onChange(key);
    setFocus(key);
    setView(monthOf(key));
    // On desktop a pick closes the popover; on the phone sheet, "Done" does
    if (isDesktop()) close();
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Lock page scroll while the phone sheet is open
  useEffect(() => {
    if (!open || isDesktop()) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Keep keyboard focus on the active day
  useEffect(() => {
    if (!open) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus({ preventScroll: true });
  }, [open, focus, view]);

  function moveFocus(key: string) {
    setFocus(key);
    setView(monthOf(key));
  }

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => addDays(focus, -weekdayOf(focus)),
      End: () => addDays(focus, 6 - weekdayOf(focus)),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      moveFocus(move());
    }
  }

  function changeMonth(delta: number) {
    const nextView = monthOf(addMonths(`${view}-01`, delta));
    setView(nextView);
    // Keep the roving focus inside the shown month
    if (monthOf(focus) !== nextView) setFocus(addMonths(focus, delta));
  }

  const days = monthGrid(view);
  const canGoBack = !min || firstOfMonth(view) > firstOfMonth(min);
  const quickPicks = [
    { label: "Today", key: today },
    { label: "Tomorrow", key: addDays(today, 1) },
    { label: "Next Mon", key: nextMonday(today) },
  ];

  return (
    <div ref={rootRef} className="relative" onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), close())}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => (open ? close() : openPicker())}
        className={cx(
          "flex h-10 w-full items-center gap-2 rounded-md border bg-surface px-3 text-left text-sm transition-colors focus:outline-none",
          open
            ? "border-primary ring-1 ring-primary"
            : invalid
              ? "border-danger"
              : "border-border-strong focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary",
        )}
      >
        <Icon name="calendar" size={20} className={open ? "text-primary" : "text-muted"} />
        <span className={cx("min-w-0 flex-1 truncate", value ? "text-text" : "text-subtle")}>
          {value ? formatDayKey(value, "long") : "Select a date"}
        </span>
      </button>

      {open && (
        <>
          {/* Phone: dimmed backdrop behind the sheet */}
          <div className="fixed inset-0 z-40 bg-black/40 sm:hidden" aria-hidden onClick={() => close(false)} />
          <div
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            className={cx(
              "z-50 flex flex-col bg-surface",
              "fixed inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[20px] px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_32px_rgba(24,24,27,0.18)]",
              "sm:absolute sm:inset-x-auto sm:left-0 sm:max-h-none sm:w-[312px] sm:overflow-visible sm:rounded-lg sm:border sm:border-border sm:p-4 sm:shadow-[0_12px_32px_rgba(24,24,27,0.12),0_2px_6px_rgba(24,24,27,0.06)]",
              above ? "sm:bottom-full sm:top-auto sm:mb-2" : "sm:bottom-auto sm:top-full sm:mt-2",
            )}
          >
            {/* Sheet header (phone only) */}
            <div className="sm:hidden">
              <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-border-strong" aria-hidden />
              <p className="text-lg font-semibold">Pick a date</p>
              {timeZoneLabel && <p className="mt-1 text-xs text-muted">Dates and times are in {timeZoneLabel}</p>}
            </div>

            <div className="mt-5 flex items-center gap-2 sm:mt-0">
              <p id={titleId} className="flex-1 text-base font-semibold sm:text-sm" aria-live="polite">
                {formatDayKey(`${view}-01`, "month")}
              </p>
              <button
                type="button"
                className={iconButtonClass("ghost", "sm")}
                aria-label="Previous month"
                disabled={!canGoBack}
                onClick={() => changeMonth(-1)}
              >
                <Icon name="chevron-left" size={18} />
              </button>
              <button type="button" className={iconButtonClass("ghost", "sm")} aria-label="Next month" onClick={() => changeMonth(1)}>
                <Icon name="chevron-right" size={18} />
              </button>
            </div>

            <div ref={gridRef} role="grid" aria-labelledby={titleId} onKeyDown={onGridKey} className="mt-3 sm:mt-2">
              <div role="row" className="grid grid-cols-7">
                {WEEKDAYS.map((d, i) => (
                  <span
                    key={d}
                    role="columnheader"
                    aria-label={WEEKDAY_NAMES[i]}
                    className="flex h-8 items-center justify-center text-xs font-medium text-muted"
                  >
                    {d}
                  </span>
                ))}
              </div>
              {Array.from({ length: 6 }, (_, row) => (
                <div role="row" key={row} className="grid grid-cols-7">
                  {days.slice(row * 7, row * 7 + 7).map((key) => {
                    const disabled = isDisabled(key);
                    const outside = monthOf(key) !== view;
                    const selected = key === value;
                    const isToday = key === today;
                    const hasPosts = marked?.has(key);
                    return (
                      <div role="gridcell" key={key} aria-selected={selected} className="flex h-12 items-center justify-center sm:h-9">
                        <button
                          type="button"
                          data-day={key}
                          tabIndex={key === focus ? 0 : -1}
                          aria-disabled={disabled || undefined}
                          aria-current={isToday ? "date" : undefined}
                          aria-label={`${formatDayKey(key, "full")}${hasPosts ? ", has scheduled posts" : ""}${disabled ? ", unavailable" : ""}`}
                          onClick={() => pick(key)}
                          onFocus={() => key !== focus && setFocus(key)}
                          className={cx(
                            "relative flex size-11 items-center justify-center rounded-full text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-8",
                            selected
                              ? "bg-primary font-semibold text-primary-fg"
                              : disabled
                                ? "cursor-not-allowed text-subtle/60"
                                : isToday
                                  ? "font-semibold text-primary hover:bg-primary-soft"
                                  : outside
                                    ? "text-subtle hover:bg-surface-muted"
                                    : "text-text hover:bg-surface-muted",
                            isToday && !selected && "ring-[1.5px] ring-inset ring-primary",
                            isToday && selected && "ring-[1.5px] ring-primary ring-offset-2 ring-offset-surface",
                          )}
                        >
                          {Number(key.slice(8))}
                          {hasPosts && (
                            <span
                              aria-hidden
                              className={cx(
                                "absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full sm:bottom-0.5",
                                selected ? "bg-primary-fg" : disabled || outside ? "bg-subtle" : "bg-primary",
                              )}
                            />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 sm:gap-1.5">
              {quickPicks.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  disabled={isDisabled(q.key)}
                  onClick={() => pick(q.key)}
                  className={cx(
                    "inline-flex h-10 items-center shrink-0 whitespace-nowrap rounded-full border border-border px-3.5 text-sm font-medium text-text transition-colors hover:bg-surface-muted disabled:opacity-45 sm:h-7 sm:px-2.5 sm:text-xs",
                    q.key === value && "border-primary bg-primary-soft text-primary",
                  )}
                >
                  {q.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  if (isDesktop()) close();
                }}
                className="ml-auto h-10 shrink-0 px-1 text-sm text-muted hover:text-text sm:h-7 sm:text-xs"
              >
                Clear
              </button>
            </div>

            <button
              type="button"
              onClick={() => close()}
              className="mt-4 h-12 w-full rounded-md bg-primary text-sm font-semibold text-primary-fg hover:bg-primary-hover sm:hidden"
            >
              Done
            </button>
          </div>
        </>
      )}
    </div>
  );
}
