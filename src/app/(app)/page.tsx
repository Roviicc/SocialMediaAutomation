import Link from "next/link";
import { approveAll, rejectAll } from "@/app/actions";
import { ScheduleList } from "@/components/ScheduleList";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { buttonClass, Card, EmptyState, PageHeader } from "@/components/ui";
import { countSchedules, listAccounts, requestTime, schedulesByStatus } from "@/lib/queries";

export const maxDuration = 300; // "Publish now" can wait for video processing

export default async function Dashboard() {
  const weekAgo = new Date((await requestTime()) - 7 * 86400000).toISOString();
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

  const stats = [
    { label: "Queued", value: queued, tone: "text-info" },
    { label: "Needs approval", value: pending, tone: "text-warning" },
    { label: "Published this week", value: publishedWeek, tone: "text-success" },
    { label: "Failed", value: failed, tone: "text-danger" },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What's going out, what needs you, and what went wrong."
        action={
          <Link href="/posts/new" className={buttonClass()}>
            New post
          </Link>
        }
      />

      {accounts.length === 0 && (
        <div className="mb-6">
          <EmptyState
            title="Connect your first account"
            description="Connect Facebook, Instagram, LinkedIn or TikTok to start publishing."
            action={
              <Link href="/accounts" className={buttonClass()}>
                Go to Accounts
              </Link>
            }
          />
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="!p-4">
            <p className="text-xs text-muted">{s.label}</p>
            <p className={`mt-1 text-3xl font-semibold ${s.tone}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="space-y-6">
        {approvals.length > 0 && (
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Needs your approval</h2>
              <div className="flex gap-2">
                <form action={rejectAll}>
                  <ConfirmButton message="Reject all AI suggestions?" variant="ghost">
                    Reject all
                  </ConfirmButton>
                </form>
                <form action={approveAll}>
                  <SubmitButton size="sm">Approve all</SubmitButton>
                </form>
              </div>
            </div>
            <ScheduleList rows={approvals} />
          </Card>
        )}

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Up next</h2>
            <Link href="/schedule" className="text-sm text-primary">
              Full schedule →
            </Link>
          </div>
          <ScheduleList rows={upNext} empty={<p className="text-sm text-muted">Nothing queued. Schedule a post from the post bank, or ask the AI planner.</p>} />
        </Card>

        {failures.length > 0 && (
          <Card>
            <h2 className="mb-4 font-semibold">Failed</h2>
            <ScheduleList rows={failures} />
          </Card>
        )}
      </div>
    </>
  );
}
