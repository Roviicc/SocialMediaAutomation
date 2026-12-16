import Link from "next/link";
import type { ScheduleRow } from "@/lib/queries";
import { LocalTime } from "./client";
import { Card, cx, PlatformIcon, StatusBadge } from "./ui";

export type CalendarDay = {
  key: string; // YYYY-MM-DD in the app timezone
  weekday: string; // "Mon"
  day: number;
  isToday: boolean;
  rows: ScheduleRow[];
};

const EVENT_TONE: Record<string, { box: string; time: string }> = {
  pending_approval: { box: "border-warning bg-warning-soft", time: "text-warning" },
  queued: { box: "border-info bg-info-soft", time: "text-info" },
  publishing: { box: "border-primary bg-primary-soft", time: "text-primary" },
  published: { box: "border-success bg-success-soft", time: "text-success" },
  failed: { box: "border-danger bg-danger-soft", time: "text-danger" },
  cancelled: { box: "border-subtle bg-surface-muted", time: "text-subtle" },
};

const LEGEND = ["pending_approval", "queued", "publishing", "published", "failed", "cancelled"];

function CalendarEvent({ row }: { row: ScheduleRow }) {
  const tone = EVENT_TONE[row.status] ?? EVENT_TONE.cancelled;
  const title = row.posts?.title || "Untitled post";
  const body = (
    <>
      <span className="flex items-center gap-1">
        {row.accounts && <PlatformIcon platform={row.accounts.platform} size={14} />}
        <span className={cx("text-xs font-semibold", tone.time)}>
          <LocalTime iso={row.run_at} mode="time" />
        </span>
      </span>
      <span className="line-clamp-2 text-xs font-medium text-text">{title}</span>
    </>
  );
  const cls = cx(
    "flex flex-col gap-1 rounded-sm border-l-[3px] p-2 transition-opacity",
    tone.box,
    row.status === "cancelled" && "opacity-80",
  );
  return row.posts ? (
    <Link
      href={`/posts/${row.posts.id}`}
      className={cx(cls, "hover:opacity-80 focus-visible:outline-2 focus-visible:outline-primary")}
      title={row.accounts ? `${title} · ${row.accounts.name}` : title}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// Desktop: 7-column week (lg and up)
export function WeekCalendar({ days }: { days: CalendarDay[] }) {
  return (
    <Card className="hidden lg:flex">
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => (
          <div
            key={d.key}
            className={cx("flex min-h-[320px] min-w-0 flex-col gap-2 rounded-md p-2", d.isToday ? "bg-primary-soft" : "bg-surface-muted")}
            aria-label={`${d.weekday} ${d.day}${d.isToday ? ", today" : ""}: ${d.rows.length} post${d.rows.length === 1 ? "" : "s"}`}
          >
            <p className={cx("flex items-center gap-1.5 px-1 pt-1", d.isToday ? "text-primary" : "text-text")}>
              <span className={cx("text-xs", d.isToday ? "text-primary" : "text-muted")}>{d.weekday}</span>
              <span className="text-base font-semibold">{d.day}</span>
              {d.isToday && <span className="rounded-full bg-primary px-1.5 text-xs font-medium text-primary-fg">Today</span>}
            </p>
            {d.rows.map((r) => (
              <CalendarEvent key={r.id} row={r} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {LEGEND.map((s) => (
          <StatusBadge key={s} status={s} />
        ))}
      </div>
    </Card>
  );
}

// Mobile / tablet: 7-day strip (below lg). Days with posts link to their agenda section.
export function DayStrip({ days, anchors }: { days: CalendarDay[]; anchors: Set<string> }) {
  return (
    <div className="grid grid-cols-7 gap-1.5 lg:hidden">
      {days.map((d) => {
        const dots = Math.min(d.rows.length, 3);
        const cls = cx(
          "flex flex-col items-center gap-0.5 rounded-md border py-2",
          d.isToday ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-text",
        );
        const inner = (
          <>
            <span className={cx("text-xs font-medium", d.isToday ? "text-primary-fg" : "text-muted")}>{d.weekday.slice(0, 1)}</span>
            <span className="text-base font-semibold">{d.day}</span>
            <span className="flex h-1.5 items-center gap-0.5" aria-hidden>
              {Array.from({ length: dots }, (_, i) => (
                <span key={i} className={cx("size-1 rounded-full", d.isToday ? "bg-primary-fg" : "bg-primary")} />
              ))}
            </span>
            <span className="sr-only">
              {d.weekday} {d.day}: {d.rows.length} post{d.rows.length === 1 ? "" : "s"}
            </span>
          </>
        );
        return anchors.has(d.key) ? (
          <a key={d.key} href={`#day-${d.key}`} className={cx(cls, "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary")}>
            {inner}
          </a>
        ) : (
          <div key={d.key} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
