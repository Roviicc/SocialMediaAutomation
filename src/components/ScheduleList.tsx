import Link from "next/link";
import {
  approveSchedule,
  cancelSchedule,
  publishNow,
  retrySchedule,
  updateScheduleTime,
} from "@/app/actions";
import type { ScheduleRow } from "@/lib/queries";
import { AccountLabel, StatusBadge, buttonClass } from "./ui";
import { ConfirmButton, DateTimeField, LocalTime, SubmitButton } from "./client";

function Actions({ row }: { row: ScheduleRow }) {
  const id = <input type="hidden" name="id" value={row.id} />;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {row.status === "pending_approval" && (
        <form action={approveSchedule}>
          {id}
          <SubmitButton size="sm">Approve</SubmitButton>
        </form>
      )}
      {["queued", "pending_approval", "failed"].includes(row.status) && (
        <form action={publishNow}>
          {id}
          <SubmitButton size="sm" variant="secondary" pendingText="Publishing…">
            Publish now
          </SubmitButton>
        </form>
      )}
      {row.status === "failed" && (
        <form action={retrySchedule}>
          {id}
          <SubmitButton size="sm" variant="secondary">
            Retry
          </SubmitButton>
        </form>
      )}
      {["queued", "pending_approval"].includes(row.status) && (
        <details className="group relative">
          <summary className={buttonClass("ghost", "sm") + " cursor-pointer list-none"}>Change time</summary>
          <form action={updateScheduleTime} className="absolute right-0 z-10 mt-1 flex w-72 gap-2 rounded-md border border-border bg-surface p-2 shadow-lg">
            {id}
            <DateTimeField name="run_at" defaultIso={row.run_at} className="h-8 py-1 text-xs" />
            <SubmitButton size="sm">Save</SubmitButton>
          </form>
        </details>
      )}
      {["queued", "pending_approval", "failed"].includes(row.status) && (
        <form action={cancelSchedule}>
          {id}
          <ConfirmButton message="Cancel this scheduled post?" variant="ghost">
            Cancel
          </ConfirmButton>
        </form>
      )}
      {row.platform_url && (
        <a href={row.platform_url} target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm")}>
          View post ↗
        </a>
      )}
    </div>
  );
}

export function ScheduleList({ rows, showDate = true, empty }: { rows: ScheduleRow[]; showDate?: boolean; empty?: React.ReactNode }) {
  if (!rows.length) return <>{empty ?? <p className="text-sm text-muted">Nothing here.</p>}</>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const caption = row.caption ?? row.posts?.content ?? "";
        const thumb = row.posts?.media?.[0];
        return (
          <li key={row.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
            <div className="w-full shrink-0 text-sm text-muted sm:w-36">
              <LocalTime iso={row.run_at} mode={showDate ? "datetime" : "time"} />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {row.accounts && <AccountLabel platform={row.accounts.platform} name={row.accounts.name} avatar={row.accounts.avatar_url} />}
                <StatusBadge status={row.status} />
                {row.created_by === "ai" && <span className="text-xs text-primary">AI</span>}
              </div>
              <div className="flex gap-3">
                {thumb &&
                  (thumb.type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb.url} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-surface-muted text-xs text-muted">Video</span>
                  ))}
                <div className="min-w-0">
                  {row.posts && (
                    <Link href={`/posts/${row.posts.id}`} className="text-sm font-medium hover:text-primary">
                      {row.posts.title || "Untitled post"}
                    </Link>
                  )}
                  <p className="line-clamp-2 text-sm text-muted">{caption}</p>
                  {row.ai_reason && row.status === "pending_approval" && (
                    <p className="mt-1 text-xs text-primary">Why: {row.ai_reason}</p>
                  )}
                  {row.last_error && ["failed", "queued"].includes(row.status) && (
                    <p className="mt-1 text-xs text-danger">{row.last_error}</p>
                  )}
                </div>
              </div>
              <Actions row={row} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
