import Link from "next/link";
import { ScheduleList } from "@/components/ScheduleList";
import { DayStrip, WeekCalendar, type CalendarDay } from "@/components/WeekCalendar";
import { Icon } from "@/components/icons";
import { ButtonIcon, buttonClass, Card, EmptyState, iconButtonClass, PageHeader, segmentClass } from "@/components/ui";
import { optionalEnv } from "@/lib/env";
import { requestTime, schedulesBetween, type ScheduleRow } from "@/lib/queries";

export const maxDuration = 300;

const VIEWS = {
  upcoming: { label: "Upcoming", statuses: ["pending_approval", "queued", "publishing"], back: 0, ahead: 90 },
  published: { label: "Published", statuses: ["published"], back: 30, ahead: 0 },
  all: { label: "Everything", statuses: undefined, back: 30, ahead: 90 },
} as const;

const DAY = 86400000;

// Calendar-day helpers on YYYY-MM-DD keys (timezone-free arithmetic)
const keyToUtc = (key: string) => Date.parse(`${key}T00:00:00Z`);
const addDays = (key: string, n: number) => new Date(keyToUtc(key) + n * DAY).toISOString().slice(0, 10);
const mondayOf = (key: string) => addDays(key, -((new Date(keyToUtc(key)).getUTCDay() + 6) % 7));

export default async function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  const { view: v, week: w } = await searchParams;
  const view = (typeof v === "string" && v in VIEWS ? v : "upcoming") as keyof typeof VIEWS;
  const cfg = VIEWS[view];
  const now = await requestTime();

  // Week shown in the calendar, in the owner's timezone
  const tz = optionalEnv("APP_TIMEZONE", "UTC");
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const todayKey = dayKey.format(now);
  const weekParam = typeof w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(w) && !Number.isNaN(keyToUtc(w)) ? w : todayKey;
  const weekStart = mondayOf(weekParam);
  const weekKeys = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const thisWeek = mondayOf(todayKey);

  const from = new Date(now - cfg.back * DAY - (view === "upcoming" ? 2 * 3600000 : 0)).toISOString();
  const to = new Date(now + Math.max(cfg.ahead, 0) * DAY + 60000).toISOString();
  const [listed, weekRange] = await Promise.all([
    schedulesBetween(from, to, cfg.statuses ? [...cfg.statuses] : undefined),
    // padded by a day on each side; rows are bucketed by their day in the app timezone below
    schedulesBetween(new Date(keyToUtc(weekStart) - DAY).toISOString(), new Date(keyToUtc(weekKeys[6]) + 2 * DAY).toISOString()),
  ]);
  const rows = view === "published" ? [...listed].reverse() : listed;

  const weekdayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });
  const days: CalendarDay[] = weekKeys.map((key) => ({
    key,
    weekday: weekdayFmt.format(keyToUtc(key)),
    day: Number(key.slice(8)),
    isToday: key === todayKey,
    rows: weekRange.filter((r) => dayKey.format(new Date(r.run_at)) === key),
  }));
  const weekCount = days.reduce((n, d) => n + d.rows.length, 0);

  const monthYear = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
  const dayMonth = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
  const startMs = keyToUtc(weekKeys[0]);
  const endMs = keyToUtc(weekKeys[6]);
  const rangeLabel =
    weekKeys[0].slice(0, 7) === weekKeys[6].slice(0, 7)
      ? `${Number(weekKeys[0].slice(8))} – ${Number(weekKeys[6].slice(8))} ${monthYear.format(endMs)}`
      : `${dayMonth.format(startMs)} – ${dayMonth.format(endMs)} ${weekKeys[6].slice(0, 4)}`;

  // Agenda grouped by day in the owner's timezone
  const longDay = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" });
  const groups = new Map<string, { label: string; rows: ScheduleRow[] }>();
  for (const r of rows) {
    const key = dayKey.format(new Date(r.run_at));
    const g = groups.get(key) ?? { label: (key === todayKey ? "Today · " : "") + longDay.format(new Date(r.run_at)), rows: [] };
    g.rows.push(r);
    groups.set(key, g);
  }

  const href = (params: { view?: string; week?: string }) => {
    const p = new URLSearchParams();
    const nextView = params.view ?? view;
    const nextWeek = params.week ?? (weekStart === thisWeek ? "" : weekStart);
    if (nextView !== "upcoming") p.set("view", nextView);
    if (nextWeek) p.set("week", nextWeek);
    const s = p.toString();
    return s ? `/schedule?${s}` : "/schedule";
  };

  return (
    <>
      <PageHeader
        title="Schedule"
        mobileTitle={rangeLabel}
        description={
          <>
            <span className="hidden lg:inline">{rangeLabel} · </span>
            {weekCount} post{weekCount === 1 ? "" : "s"} this week
          </>
        }
        action={
          <>
            <span className="hidden lg:contents">
              <Link href="/ai" className={buttonClass("secondary")}>
                <ButtonIcon name="sparkles" />
                Plan with AI
              </Link>
            </span>
            <nav aria-label="Week" className="flex items-center gap-2">
              <Link href={href({ week: addDays(weekStart, -7) })} className={iconButtonClass("secondary")} aria-label="Previous week">
                <Icon name="chevron-left" />
              </Link>
              <Link
                href={href({ week: "" })}
                className={buttonClass("secondary")}
                aria-current={weekStart === thisWeek ? "date" : undefined}
              >
                Today
              </Link>
              <Link href={href({ week: addDays(weekStart, 7) })} className={iconButtonClass("secondary")} aria-label="Next week">
                <Icon name="chevron-right" />
              </Link>
            </nav>
          </>
        }
      />

      <WeekCalendar days={days} />
      <DayStrip days={days} anchors={new Set(groups.keys())} />

      <section className="flex flex-col gap-4 lg:gap-6" aria-labelledby="agenda-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="agenda-title" className="text-lg font-semibold lg:text-xl">
            {VIEWS[view].label}
          </h2>
          <nav aria-label="Agenda view" className="flex gap-1 rounded-md bg-surface-muted p-1">
            {Object.entries(VIEWS).map(([key, val]) => (
              <Link key={key} href={href({ view: key })} aria-current={view === key ? "page" : undefined} className={segmentClass(view === key)}>
                {val.label}
              </Link>
            ))}
          </nav>
        </div>

        {groups.size === 0 ? (
          <EmptyState
            icon="calendar"
            title="Nothing scheduled"
            description="Open a post in your bank and schedule it, or let the AI planner fill your week."
            action={
              <Link href="/posts" className={buttonClass("primary", "sm")}>
                Go to post bank
              </Link>
            }
          />
        ) : (
          [...groups.entries()].map(([key, g]) => (
            <Card
              key={key}
              id={`day-${key}`}
              className="scroll-mt-20"
              title={g.label}
              action={
                <span className="text-sm text-muted">
                  {g.rows.length} post{g.rows.length === 1 ? "" : "s"}
                </span>
              }
            >
              <ScheduleList rows={g.rows} showDate={false} />
            </Card>
          ))
        )}
      </section>
    </>
  );
}
