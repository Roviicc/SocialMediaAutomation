import Link from "next/link";
import { ScheduleList } from "@/components/ScheduleList";
import { buttonClass, Card, cx, EmptyState, PageHeader } from "@/components/ui";
import { optionalEnv } from "@/lib/env";
import { requestTime, schedulesBetween, type ScheduleRow } from "@/lib/queries";

export const maxDuration = 300;

const VIEWS = {
  upcoming: { label: "Upcoming", statuses: ["pending_approval", "queued", "publishing"], back: 0, ahead: 90 },
  published: { label: "Published", statuses: ["published"], back: 30, ahead: 0 },
  all: { label: "Everything", statuses: undefined, back: 30, ahead: 90 },
} as const;

export default async function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  const { view: v } = await searchParams;
  const view = (typeof v === "string" && v in VIEWS ? v : "upcoming") as keyof typeof VIEWS;
  const cfg = VIEWS[view];
  const now = await requestTime();
  const from = new Date(now - cfg.back * 86400000 - (view === "upcoming" ? 2 * 3600000 : 0)).toISOString();
  const to = new Date(now + Math.max(cfg.ahead, 0) * 86400000 + 60000).toISOString();
  let rows = await schedulesBetween(from, to, cfg.statuses ? [...cfg.statuses] : undefined);
  if (view === "published") rows = rows.reverse();

  // Group by day in the owner's timezone
  const tz = optionalEnv("APP_TIMEZONE", "UTC");
  const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" });
  const groups = new Map<string, ScheduleRow[]>();
  for (const r of rows) {
    const key = dayFmt.format(new Date(r.run_at));
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  return (
    <>
      <PageHeader
        title="Schedule"
        description="Everything that's planned, day by day."
        action={
          <Link href="/ai" className={buttonClass("secondary")}>
            ✨ Plan with AI
          </Link>
        }
      />
      <div className="mb-5 flex gap-1 rounded-md bg-surface-muted p-1 text-sm sm:inline-flex">
        {Object.entries(VIEWS).map(([key, val]) => (
          <Link
            key={key}
            href={`/schedule?view=${key}`}
            className={cx(
              "flex-1 rounded px-3 py-1.5 text-center font-medium",
              view === key ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
            )}
          >
            {val.label}
          </Link>
        ))}
      </div>

      {groups.size === 0 ? (
        <EmptyState
          title="Nothing scheduled"
          description="Open a post in your bank and schedule it, or let the AI planner fill your week."
          action={
            <Link href="/posts" className={buttonClass()}>
              Go to post bank
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-2 text-sm font-semibold text-muted">{day}</h2>
              <Card>
                <ScheduleList rows={items} showDate={false} />
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
