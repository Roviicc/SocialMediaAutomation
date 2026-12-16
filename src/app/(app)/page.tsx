import Link from "next/link";
import { approveAll, rejectAll } from "@/app/actions";
import { ApprovalList, ScheduleList } from "@/components/ScheduleList";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { ButtonIcon, buttonClass, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { optionalEnv } from "@/lib/env";
import { countSchedules, listAccounts, requestTime, schedulesByStatus } from "@/lib/queries";

export const maxDuration = 300; // "Publish now" can wait for video processing

export default async function Dashboard() {
  const now = await requestTime();
  const weekAgo = new Date(now - 7 * 86400000).toISOString();
  const [queued, pending, publishedWeek, failed, approvals, upNext, failures, accounts] = await Promise.all([
    countSchedules(["queued"]),
    countSchedules(["pending_approval"]),
    countSchedules(["published"], weekAgo),
    countSchedules(["failed"]),
    schedulesByStatus(["pending_approval"], 20),
    schedulesByStatus(["queued", "publishing"], 8),
    schedulesByStatus(["failed"], 10, false),
    listAccounts(),
  ]);

  const tz = optionalEnv("APP_TIMEZONE", "UTC");
  const today = new Date(now);
  const longDate = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(today);
  const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "short" }).format(today);
  const waiting = pending === 0 ? "nothing needs your approval" : `${pending} post${pending === 1 ? "" : "s"} need${pending === 1 ? "s" : ""} your approval`;

  return (
    <>
      <PageHeader
        title="Dashboard"
        mobileTitle={shortDate}
        description={
          <>
            <span className="hidden lg:inline">{longDate} · </span>
            <span className="lg:hidden">{waiting.charAt(0).toUpperCase() + waiting.slice(1)}</span>
            <span className="hidden lg:inline">{waiting}</span>
          </>
        }
        action={
          <>
            <span className="hidden lg:contents">
              <Link href="/ai" className={buttonClass("secondary")}>
                <ButtonIcon name="sparkles" />
                Open AI planner
              </Link>
            </span>
            <Link href="/posts/new" className={buttonClass()}>
              <ButtonIcon name="plus" />
              New post
            </Link>
          </>
        }
      />

      {accounts.length === 0 && (
        <EmptyState
          icon="users"
          title="Connect your first account"
          description="Connect Facebook, Instagram, LinkedIn or TikTok to start publishing."
          action={
            <Link href="/accounts" className={buttonClass("primary", "sm")}>
              Go to Accounts
            </Link>
          }
        />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard label="Queued" value={queued} hint="Waiting to publish" tone="neutral" />
        <StatCard label="Needs approval" value={pending} hint="AI suggestions waiting" tone="warning" />
        <StatCard label="Published this week" value={publishedWeek} hint="Last 7 days" tone="success" />
        <StatCard label="Failed" value={failed} hint={failed ? "Retry or cancel below" : "All good"} tone="danger" />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
        <Card
          title="Needs your approval"
          action={
            approvals.length > 0 && (
              <div className="flex items-center gap-1">
                <form action={rejectAll}>
                  <ConfirmButton message="Reject all AI suggestions?" variant="ghost">
                    Reject all
                  </ConfirmButton>
                </form>
                <form action={approveAll}>
                  <SubmitButton size="sm">
                    <ButtonIcon name="check" size="sm" />
                    Approve all
                  </SubmitButton>
                </form>
              </div>
            )
          }
        >
          {approvals.length > 0 ? (
            <ApprovalList rows={approvals} />
          ) : (
            <p className="text-sm text-muted">Nothing is waiting for you. Suggestions from the AI planner show up here.</p>
          )}
        </Card>

        <Card
          title="Up next"
          action={
            <Link href="/schedule" className={buttonClass("ghost", "sm")}>
              View schedule
            </Link>
          }
        >
          <ScheduleList
            rows={upNext}
            layout="stacked"
            empty={<p className="text-sm text-muted">Nothing queued. Schedule a post from the post bank, or ask the AI planner.</p>}
          />
        </Card>
      </div>

      {failures.length > 0 && (
        <Card title="Failed">
          <ScheduleList rows={failures} />
        </Card>
      )}
    </>
  );
}
