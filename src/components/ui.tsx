import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { PLATFORM_LABEL, type Platform, type ScheduleStatus } from "@/lib/types";
import { Icon, PLATFORM_GLYPH, type IconName } from "./icons";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

// id of the post editor <form>; the page header's Save button targets it
export const POST_FORM_ID = "post-form";

// ---------- Buttons ----------

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-ghost";
export type ButtonSize = "md" | "sm";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-primary-hover",
  secondary: "border border-border-strong bg-surface text-text hover:bg-surface-muted",
  ghost: "text-text hover:bg-surface-muted",
  danger: "bg-danger text-primary-fg hover:opacity-90",
  "danger-ghost": "text-danger hover:bg-danger-soft",
};

// Figma Button: md = h40 px16, sm = h32 px12, radius/md, text/sm/medium, disabled = 45% opacity
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return cx(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45",
    focusRing,
    size === "md" ? "h-10 px-4" : "h-8 px-3",
    VARIANT_CLASS[variant],
  );
}

// Square icon-only button (40 / 32)
export function iconButtonClass(variant: "secondary" | "ghost" = "ghost", size: ButtonSize = "md") {
  return cx(
    "inline-flex shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-text disabled:opacity-45",
    focusRing,
    size === "md" ? "size-10" : "size-8",
    variant === "secondary" ? "border border-border-strong bg-surface hover:bg-surface-muted" : "hover:bg-surface-muted",
  );
}

// Icon sized for a button of the given size
export function ButtonIcon({ name, size = "md" }: { name: IconName; size?: ButtonSize }) {
  return <Icon name={name} size={size === "md" ? 20 : 16} />;
}

// ---------- Form fields ----------

const fieldBase =
  "w-full rounded-md border border-border-strong bg-surface text-sm text-text placeholder:text-subtle transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:bg-surface-muted aria-invalid:border-danger";

export const inputClass = cx(fieldBase, "h-10 px-3");
export const textareaClass = cx(fieldBase, "min-h-[140px] px-3 py-2.5 leading-5");
export const selectClass = cx(fieldBase, "h-10 appearance-none pl-3 pr-9");

export function Label({ children, htmlFor, as = "label" }: { children: ReactNode; htmlFor?: string; as?: "label" | "p" }) {
  const cls = "mb-1 block text-sm font-medium text-text";
  return as === "p" ? (
    <p className={cls}>{children}</p>
  ) : (
    <label htmlFor={htmlFor} className={cls}>
      {children}
    </label>
  );
}

export function Helper({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "danger" }) {
  return <p className={cx("mt-1 text-xs", tone === "danger" ? "text-danger" : "text-muted")}>{children}</p>;
}

// Input with a leading icon (search, lock, calendar…)
export function IconInput({ icon, className, ...props }: { icon: IconName } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
        <Icon name={icon} size={20} />
      </span>
      <input {...props} className={cx(inputClass, "pl-10", className)} />
    </div>
  );
}

// Native select with the Figma chevron
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cx("relative", className)}>
      <select {...props} className={selectClass}>
        {children}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">
        <Icon name="chevron-down" size={20} />
      </span>
    </div>
  );
}

// 18px checkbox with label (native input, restyled)
export function Checkbox({ label, className, ...props }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx("inline-flex cursor-pointer items-center gap-2 text-sm text-text", className)}>
      <span className="relative inline-flex size-[18px] shrink-0">
        <input
          type="checkbox"
          {...props}
          className="peer size-[18px] cursor-pointer appearance-none rounded-sm border border-border-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <span className="pointer-events-none absolute inset-0 hidden items-center justify-center text-primary-fg peer-checked:flex">
          <Icon name="check" size={14} />
        </span>
      </span>
      {label}
    </label>
  );
}

// 36×20 switch (native checkbox with role=switch)
export function Toggle({
  label,
  description,
  className,
  ...props
}: { label: ReactNode; description?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx("flex cursor-pointer items-start gap-3", className)}>
      <span className="relative mt-0.5 inline-flex h-5 w-9 shrink-0">
        <input type="checkbox" role="switch" {...props} className="peer sr-only" />
        <span className="absolute inset-0 rounded-full bg-border-strong transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
        <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-surface shadow-sm transition-transform peer-checked:translate-x-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-text">{label}</span>
        {description && <span className="mt-1 block text-xs text-muted">{description}</span>}
      </span>
    </label>
  );
}

// ---------- Surfaces ----------

export function Card({
  children,
  className,
  title,
  action,
  id,
}: {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={cx("flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-surface p-4 lg:p-5", className)}>
      {(title || action) && (
        <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
          {title && <h2 className="min-w-0 flex-1 text-base font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  action,
  breadcrumb,
  mobileTitle,
  stackActions,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  breadcrumb?: ReactNode;
  // Shown instead of the title below lg (the top bar already shows the page name)
  mobileTitle?: ReactNode;
  // Actions take a full row below sm
  stackActions?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {breadcrumb && <div className="hidden text-xs text-muted lg:block">{breadcrumb}</div>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-[min(100%,12rem)] flex-1 flex-col gap-1">
          <h1 className="sr-only text-2xl font-semibold tracking-tight lg:not-sr-only">{title}</h1>
          {mobileTitle && <p className="text-lg font-semibold lg:hidden">{mobileTitle}</p>}
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        {action && (
          <div className={cx("flex shrink-0 flex-wrap items-center gap-2 lg:gap-4", stackActions && "w-full sm:w-auto")}>{action}</div>
        )}
      </div>
    </div>
  );
}

const STAT_TONE = {
  neutral: { chip: "bg-info-soft text-info", icon: "clock" },
  warning: { chip: "bg-warning-soft text-warning", icon: "alert" },
  success: { chip: "bg-success-soft text-success", icon: "check-circle" },
  danger: { chip: "bg-danger-soft text-danger", icon: "x" },
} as const satisfies Record<string, { chip: string; icon: IconName }>;

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: keyof typeof STAT_TONE;
}) {
  const t = STAT_TONE[tone];
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4 lg:p-5">
      <div className="flex items-start gap-3">
        <p className="min-w-0 flex-1 text-sm font-medium text-muted">{label}</p>
        <span className={cx("flex size-8 shrink-0 items-center justify-center rounded-md", t.chip)}>
          <Icon name={t.icon} size={18} />
        </span>
      </div>
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "inbox",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-10 text-center lg:p-10">
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-muted">
        <Icon name={icon} size={22} />
      </span>
      <p className="text-base font-semibold">{title}</p>
      {description && <p className="max-w-xs text-sm text-muted">{description}</p>}
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
}

const ALERT_TONE = {
  success: { cls: "bg-success-soft", icon: "check-circle", iconCls: "text-success" },
  error: { cls: "bg-danger-soft", icon: "alert", iconCls: "text-danger" },
  info: { cls: "bg-info-soft", icon: "info", iconCls: "text-info" },
  warning: { cls: "bg-warning-soft", icon: "alert", iconCls: "text-warning" },
} as const satisfies Record<string, { cls: string; icon: IconName; iconCls: string }>;

export function Alert({ tone, title, children }: { tone: keyof typeof ALERT_TONE; title?: ReactNode; children?: ReactNode }) {
  const t = ALERT_TONE[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-3 rounded-md px-4 py-3 text-sm", t.cls)}>
      <span className={cx("mt-px", t.iconCls)}>
        <Icon name={t.icon} size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 leading-5">
        {title && <p className="font-semibold text-text">{title}</p>}
        {children && <div className={title ? "text-muted" : "text-text"}>{children}</div>}
      </div>
    </div>
  );
}

// ---------- Badges, chips ----------

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  pending_approval: { label: "Needs approval", cls: "bg-warning-soft text-warning" },
  queued: { label: "Queued", cls: "bg-info-soft text-info" },
  publishing: { label: "Publishing", cls: "bg-primary-soft text-primary" },
  published: { label: "Published", cls: "bg-success-soft text-success" },
  failed: { label: "Failed", cls: "bg-danger-soft text-danger" },
  cancelled: { label: "Cancelled", cls: "bg-surface-muted text-subtle" },
  draft: { label: "Draft", cls: "bg-surface-muted text-muted" },
  ready: { label: "Ready", cls: "bg-success-soft text-success" },
  archived: { label: "Archived", cls: "bg-surface-muted text-subtle" },
  active: { label: "Active", cls: "bg-success-soft text-success" },
  expiring: { label: "Expiring", cls: "bg-warning-soft text-warning" },
  expired: { label: "Expired", cls: "bg-danger-soft text-danger" },
  disabled: { label: "Disabled", cls: "bg-surface-muted text-muted" },
};

export function StatusBadge({ status, label }: { status: ScheduleStatus | string; label?: string }) {
  const s = STATUS_STYLE[status] ?? { label: status, cls: "bg-surface-muted text-muted" };
  return (
    <span className={cx("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium", s.cls)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label ?? s.label}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-sm bg-surface-muted px-2 py-1 text-xs font-medium text-muted">{children}</span>;
}

export function AiChip() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-primary-soft px-2 py-1 text-xs font-medium text-primary">
      <Icon name="sparkles" size={12} />
      AI suggestion
    </span>
  );
}

const PLATFORM_BG: Record<Platform, string> = {
  facebook: "bg-facebook",
  instagram: "bg-instagram",
  linkedin: "bg-linkedin",
  tiktok: "bg-tiktok",
};

// Brand mark: coloured rounded square with a white glyph (default 20px)
export function PlatformIcon({ platform, size = 20, className }: { platform: Platform; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={PLATFORM_LABEL[platform]}
      title={PLATFORM_LABEL[platform]}
      className={cx("inline-flex shrink-0 items-center justify-center rounded-sm text-primary-fg", PLATFORM_BG[platform], className)}
      style={{ width: size, height: size, borderRadius: size <= 16 ? Math.max(3, size / 4) : undefined }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} aria-hidden>
        {PLATFORM_GLYPH[platform]}
      </svg>
    </span>
  );
}

export function AppLogo({ size = 32 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary text-primary-fg"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon name="zap" size={Math.round(size * 0.56)} />
    </span>
  );
}

function initials(name: string) {
  const words = name.replace(/^@/, "").split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

const AVATAR_SIZE = { sm: 24, md: 32, lg: 40 } as const;

// Initials (or picture) avatar with optional platform badge
export function Avatar({
  name,
  src,
  platform,
  size = "sm",
}: {
  name: string;
  src?: string | null;
  platform?: Platform;
  size?: keyof typeof AVATAR_SIZE;
}) {
  const px = AVATAR_SIZE[size];
  const badge = size === "sm" ? 12 : size === "md" ? 14 : 16;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: px, height: px }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full rounded-full object-cover" />
      ) : (
        <span
          className={cx(
            "flex size-full items-center justify-center rounded-full bg-primary-soft font-semibold text-primary",
            size === "lg" ? "text-sm" : size === "md" ? "text-xs" : "text-[10px] leading-none",
          )}
          aria-hidden
        >
          {initials(name)}
        </span>
      )}
      {platform && (
        <span className="absolute rounded-sm ring-[1.5px] ring-surface" style={{ left: px - badge + 3, top: px - badge + 3 }}>
          <PlatformIcon platform={platform} size={badge} />
        </span>
      )}
    </span>
  );
}

export function AccountLabel({ platform, name, avatar }: { platform: Platform; name: string; avatar?: string | null }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar name={name} src={avatar} platform={platform} size="sm" />
      <span className="truncate text-sm font-medium">{name}</span>
    </span>
  );
}

// Account picker chip. Use on a <button> (pass selected) or on a <label> wrapping a
// checkbox (selection then follows :checked via the has-checked variant).
export function platformChipClass(selected?: boolean) {
  return cx(
    "group inline-flex max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
    focusRing,
    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
    selected
      ? "border-primary bg-primary-soft text-primary"
      : "border-border bg-surface text-text hover:bg-surface-muted has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary",
  );
}

export function PlatformChipContent({
  platform,
  name,
  avatar,
  selected,
}: {
  platform: Platform;
  name: string;
  avatar?: string | null;
  selected?: boolean;
}) {
  return (
    <>
      <Avatar name={name} src={avatar} platform={platform} size="sm" />
      <span className="truncate">{name}</span>
      <span className={cx(selected ? "inline-flex" : "hidden group-has-[:checked]:inline-flex")}>
        <Icon name="check" size={16} />
      </span>
    </>
  );
}

// Pill navigation / segmented control item
export function segmentClass(active: boolean) {
  return cx(
    "inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors",
    focusRing,
    active ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
  );
}

export function pillClass(active: boolean) {
  return cx(
    "inline-flex h-8 items-center whitespace-nowrap rounded-full border px-3 text-sm font-medium transition-colors",
    focusRing,
    active ? "border-text bg-text text-surface" : "border-border bg-surface text-muted hover:text-text",
  );
}
