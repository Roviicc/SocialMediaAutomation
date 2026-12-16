import type { ReactNode } from "react";
import { PLATFORM_LABEL, type Platform, type ScheduleStatus } from "@/lib/types";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm";

export function buttonClass(variant: Variant = "primary", size: Size = "md") {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap",
    size === "md" ? "h-10 px-4 text-sm" : "h-8 px-3 text-xs",
    variant === "primary" && "bg-primary text-primary-fg hover:bg-primary-hover",
    variant === "secondary" && "border border-border bg-surface text-text hover:bg-surface-muted",
    variant === "ghost" && "text-muted hover:bg-surface-muted hover:text-text",
    variant === "danger" && "border border-danger/30 bg-surface text-danger hover:bg-danger-soft",
  );
}

export const inputClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-lg border border-border bg-surface p-4 sm:p-5", className)}>{children}</div>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
      {children}
    </label>
  );
}

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  pending_approval: { label: "Needs approval", cls: "bg-warning-soft text-warning" },
  queued: { label: "Queued", cls: "bg-info-soft text-info" },
  publishing: { label: "Publishing", cls: "bg-primary-soft text-primary" },
  published: { label: "Published", cls: "bg-success-soft text-success" },
  failed: { label: "Failed", cls: "bg-danger-soft text-danger" },
  cancelled: { label: "Cancelled", cls: "bg-surface-muted text-muted" },
  draft: { label: "Draft", cls: "bg-surface-muted text-muted" },
  ready: { label: "Ready", cls: "bg-success-soft text-success" },
  archived: { label: "Archived", cls: "bg-surface-muted text-subtle" },
  active: { label: "Active", cls: "bg-success-soft text-success" },
  expired: { label: "Expired", cls: "bg-danger-soft text-danger" },
  disabled: { label: "Disabled", cls: "bg-surface-muted text-muted" },
};

export function StatusBadge({ status }: { status: ScheduleStatus | string }) {
  const s = STATUS_STYLE[status] ?? { label: status, cls: "bg-surface-muted text-muted" };
  return <span className={cx("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", s.cls)}>{s.label}</span>;
}

const PLATFORM_BG: Record<Platform, string> = {
  facebook: "bg-facebook",
  instagram: "bg-instagram",
  linkedin: "bg-linkedin",
  tiktok: "bg-tiktok",
};
const PLATFORM_SHORT: Record<Platform, string> = { facebook: "f", instagram: "ig", linkedin: "in", tiktok: "tt" };

export function PlatformIcon({ platform, size = 20 }: { platform: Platform; size?: number }) {
  return (
    <span
      title={PLATFORM_LABEL[platform]}
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", PLATFORM_BG[platform])}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {PLATFORM_SHORT[platform]}
    </span>
  );
}

export function AccountLabel({ platform, name, avatar }: { platform: Platform; name: string; avatar?: string | null }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className="relative shrink-0">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-muted text-xs font-medium text-muted">
            {name.replace("@", "").slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-surface">
          <PlatformIcon platform={platform} size={14} />
        </span>
      </span>
      <span className="truncate text-sm">{name}</span>
    </span>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border-strong bg-surface px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Alert({ tone, children }: { tone: "success" | "error" | "info"; children: ReactNode }) {
  return (
    <div
      className={cx(
        "rounded-md px-4 py-3 text-sm",
        tone === "success" && "bg-success-soft text-success",
        tone === "error" && "bg-danger-soft text-danger",
        tone === "info" && "bg-info-soft text-info",
      )}
    >
      {children}
    </div>
  );
}
