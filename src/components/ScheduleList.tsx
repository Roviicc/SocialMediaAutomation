import Link from "next/link";
import {
  approveSchedule,
  cancelSchedule,
  publishNow,
  retrySchedule,
  updateScheduleTime,
} from "@/app/actions";
import type { ScheduleRow as Row } from "@/lib/queries";
import { Icon } from "./icons";
import { AiChip, ButtonIcon, buttonClass, cx, iconButtonClass, PlatformIcon, StatusBadge } from "./ui";
import { ConfirmButton, DateTimeField, LocalTime, SubmitButton } from "./client";

type Layout = "auto" | "stacked";

const canPublish = (s: string) => ["queued", "pending_approval", "failed"].includes(s);
const canReschedule = (s: string) => ["queued", "pending_approval"].includes(s);

function hasActions(row: Row) {
  return canPublish(row.status) || !!row.platform_url;
}

function ChangeTime({ row, align }: { row: Row; align: "left" | "right" }) {
  return (
    <details className="relative">
      <summary className={cx(buttonClass("ghost", "sm"), "cursor-pointer list-none")}>Change time</summary>
      <form
        action={updateScheduleTime}
        className={cx(
          "absolute z-20 mt-1 flex w-72 gap-2 rounded-md border border-border bg-surface p-2 shadow-lg",
          align === "right" ? "left-0 lg:left-auto lg:right-0" : "left-0",
        )}
      >
        <input type="hidden" name="id" value={row.id} />
        <DateTimeField name="run_at" defaultIso={row.run_at} className="h-8 text-xs" aria-label="New date and time" />
        <SubmitButton size="sm">Save</SubmitButton>
      </form>
    </details>
  );
}

function Actions({ row, layout }: { row: Row; layout: Layout }) {
  const id = <input type="hidden" name="id" value={row.id} />;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {row.status === "pending_approval" && (
        <form action={approveSchedule}>
          {id}
          <SubmitButton size="sm">
            <ButtonIcon name="check" size="sm" />
            Approve
          </SubmitButton>
        </form>
      )}
      {row.status === "failed" && (
        <form action={retrySchedule}>
          {id}
          <SubmitButton size="sm" variant="secondary">
            <ButtonIcon name="refresh" size="sm" />
            Retry
          </SubmitButton>
        </form>
      )}
      {canPublish(row.status) && (
        <form action={publishNow}>
          {id}
          <SubmitButton size="sm" variant="secondary" pendingText="Publishing…">
            Publish now
          </SubmitButton>
        </form>
      )}
      {canReschedule(row.status) && <ChangeTime row={row} align={layout === "auto" ? "right" : "left"} />}
      {canPublish(row.status) && (
        <form action={cancelSchedule}>
          {id}
          <ConfirmButton message="Cancel this scheduled post?" variant="ghost">
            Cancel
          </ConfirmButton>
        </form>
      )}
      {row.platform_url && (
        <a
          href={row.platform_url}
          target="_blank"
          rel="noreferrer"
          className={iconButtonClass("ghost", "sm")}
          aria-label="View published post"
          title="View published post"
        >
          <Icon name="external" size={16} />
        </a>
      )}
    </div>
  );
}

// One scheduled publication. layout="auto" is a single row at lg+ and stacked below;
// "stacked" is always the mobile layout (used in narrow columns).
export function ScheduleRow({ row, showDate = true, layout = "auto" }: { row: Row; showDate?: boolean; layout?: Layout }) {
  const caption = row.caption ?? row.posts?.content ?? "";
  const auto = layout === "auto";
  return (
    <li
      className={cx(
        "grid items-center gap-x-2 gap-y-2 border-b border-border px-3 py-3 lg:px-4",
        "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'time_account_badge'_'main_main_main'_'actions_actions_actions']",
        auto &&
          (showDate ? "lg:grid-cols-[150px_170px_minmax(0,1fr)_auto_auto]" : "lg:grid-cols-[80px_170px_minmax(0,1fr)_auto_auto]"),
        auto && "lg:gap-x-4 lg:[grid-template-areas:'time_account_main_badge_actions']",
      )}
    >
      <p className="whitespace-nowrap text-sm font-semibold [grid-area:time]">
        <LocalTime iso={row.run_at} mode={showDate ? "relative" : "time"} />
      </p>
      <div className="flex min-w-0 items-center gap-2 [grid-area:account]">
        {row.accounts && (
          <>
            <PlatformIcon platform={row.accounts.platform} />
            <span className="truncate text-sm font-medium text-muted">{row.accounts.name}</span>
          </>
        )}
      </div>
      <div className="justify-self-end [grid-area:badge]">
        <StatusBadge status={row.status} />
      </div>
      <div className="flex min-w-0 flex-col gap-1 [grid-area:main]">
        <div className="flex min-w-0 items-center gap-1.5">
          {row.created_by === "ai" && (
            <span className="text-primary" title="Suggested by AI">
              <Icon name="sparkles" size={14} />
              <span className="sr-only">AI suggestion:</span>
            </span>
          )}
          {row.posts ? (
            <Link href={`/posts/${row.posts.id}`} className="truncate text-sm font-semibold hover:text-primary">
              {row.posts.title || "Untitled post"}
            </Link>
          ) : (
            <span className="text-sm font-semibold">Untitled post</span>
          )}
        </div>
        {caption && <p className={cx("text-xs text-muted", auto ? "line-clamp-2 lg:truncate" : "line-clamp-2")}>{caption}</p>}
        {row.ai_reason && row.status === "pending_approval" && <p className="text-xs text-primary">Why: {row.ai_reason}</p>}
        {row.last_error && ["failed", "queued"].includes(row.status) && (
          <p className="text-xs font-medium text-danger">{row.last_error}</p>
        )}
      </div>
      {hasActions(row) && (
        <div className={cx("[grid-area:actions]", auto && "lg:justify-self-end")}>
          <Actions row={row} layout={layout} />
        </div>
      )}
    </li>
  );
}

export function ScheduleList({
  rows,
  showDate = true,
  empty,
  layout = "auto",
}: {
  rows: Row[];
  showDate?: boolean;
  empty?: React.ReactNode;
  layout?: Layout;
}) {
  if (!rows.length) return <>{empty ?? <p className="text-sm text-muted">Nothing here.</p>}</>;
  return (
    <ul>
      {rows.map((row) => (
        <ScheduleRow key={row.id} row={row} showDate={showDate} layout={layout} />
      ))}
    </ul>
  );
}

function Thumb({ row, size }: { row: Row; size: "md" | "sm" }) {
  const media = row.posts?.media?.[0];
  const cls = cx("flex shrink-0 items-center justify-center overflow-hidden rounded-md", size === "md" ? "size-14" : "size-12");
  if (media?.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={media.url} alt="" className={cx(cls, "object-cover")} />;
  }
  return (
    <span className={cx(cls, media ? "bg-info-soft text-info" : "bg-warning-soft text-warning")}>
      <Icon name={media ? "play" : "image"} size={20} />
    </span>
  );
}

// AI suggestion waiting for approval (dashboard / planner)
export function ApprovalItem({ row }: { row: Row }) {
  const caption = row.caption ?? row.posts?.content ?? "";
  const id = <input type="hidden" name="id" value={row.id} />;
  const meta = (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {row.accounts && (
        <>
          <PlatformIcon platform={row.accounts.platform} />
          <span className="text-xs font-medium">{row.accounts.name}</span>
        </>
      )}
      <span className="text-xs text-muted">
        <LocalTime iso={row.run_at} mode="relative" />
      </span>
      {row.created_by === "ai" && <AiChip />}
    </div>
  );
  const title = row.posts ? (
    <Link href={`/posts/${row.posts.id}`} className="text-sm font-semibold hover:text-primary">
      {row.posts.title || "Untitled post"}
    </Link>
  ) : (
    <span className="text-sm font-semibold">Untitled post</span>
  );

  return (
    <li className="flex flex-col gap-3 border-b border-border px-3 py-4 lg:flex-row lg:items-center lg:gap-4 lg:px-4">
      <div className="flex min-w-0 flex-1 gap-3 lg:items-center lg:gap-4">
        <span className="hidden lg:block">
          <Thumb row={row} size="md" />
        </span>
        <span className="lg:hidden">
          <Thumb row={row} size="sm" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {meta}
          {title}
          {caption && (
            <div className="hidden lg:block">
              <p className="line-clamp-2 text-sm text-muted">{caption}</p>
            </div>
          )}
          {row.ai_reason && <p className="hidden text-xs text-primary lg:block">Why: {row.ai_reason}</p>}
        </div>
      </div>
      {caption && <p className="line-clamp-3 text-sm text-muted lg:hidden">{caption}</p>}
      {row.ai_reason && <p className="text-xs text-primary lg:hidden">Why: {row.ai_reason}</p>}
      <div className="flex items-center gap-2">
        <form action={cancelSchedule} className="flex-1 lg:flex-none">
          {id}
          <ConfirmButton message="Reject this suggestion?" variant="secondary" className="w-full">
            <ButtonIcon name="x" size="sm" />
            Reject
          </ConfirmButton>
        </form>
        <form action={approveSchedule} className="flex-1 lg:flex-none">
          {id}
          <SubmitButton size="sm" className="w-full">
            <ButtonIcon name="check" size="sm" />
            Approve
          </SubmitButton>
        </form>
        <details className="relative">
          <summary className={cx(iconButtonClass("ghost", "sm"), "cursor-pointer list-none")} title="More actions">
            <Icon name="more" size={16} />
            <span className="sr-only">More actions</span>
          </summary>
          <div className="absolute right-0 z-20 mt-1 flex w-72 flex-col gap-2 rounded-md border border-border bg-surface p-2 shadow-lg">
            <form action={publishNow}>
              {id}
              <SubmitButton size="sm" variant="secondary" pendingText="Publishing…" className="w-full">
                Publish now
              </SubmitButton>
            </form>
            <form action={updateScheduleTime} className="flex gap-2">
              {id}
              <DateTimeField name="run_at" defaultIso={row.run_at} className="h-8 text-xs" aria-label="New date and time" />
              <SubmitButton size="sm" variant="secondary">
                Move
              </SubmitButton>
            </form>
          </div>
        </details>
      </div>
    </li>
  );
}

export function ApprovalList({ rows }: { rows: Row[] }) {
  return (
    <ul>
      {rows.map((row) => (
        <ApprovalItem key={row.id} row={row} />
      ))}
    </ul>
  );
}
