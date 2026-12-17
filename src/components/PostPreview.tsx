"use client";

import { useState, type ReactNode } from "react";
import { CAPTION_LIMIT, PLATFORM_LABEL, type MediaItem, type Platform } from "@/lib/types";
import { Icon, type IconName } from "./icons";
import { Avatar, cx, PlatformIcon } from "./ui";

// Where each platform cuts the text off with "See more" (approximate)
const CUT: Record<Platform, { chars: number; lines: number; more: string }> = {
  facebook: { chars: 300, lines: 6, more: "See more" },
  linkedin: { chars: 210, lines: 3, more: "…see more" },
  instagram: { chars: 125, lines: 2, more: "more" },
  tiktok: { chars: 80, lines: 2, more: "more" },
};

function cutText(text: string, platform: Platform): { shown: string; cut: boolean } {
  const { chars, lines } = CUT[platform];
  const byLines = text.split("\n").slice(0, lines).join("\n");
  const shown = byLines.length > chars ? byLines.slice(0, chars).replace(/\s+\S*$/, "") : byLines;
  return shown.length < text.trimEnd().length ? { shown: shown.trimEnd(), cut: true } : { shown: text, cut: false };
}

const handleOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9._]+/g, "");

// Post body text with the platform's "See more" cut-off
function Body({ text, platform, prefix, className }: { text: string; platform: Platform; prefix?: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const { shown, cut } = cutText(text, platform);
  const more = CUT[platform].more;
  return (
    <p className={cx("whitespace-pre-wrap break-words text-sm leading-5", className)}>
      {prefix}
      {open || !cut ? text : shown}
      {cut && !open && (
        <>
          {platform === "facebook" || platform === "instagram" ? "… " : " "}
          <button type="button" onClick={() => setOpen(true)} className="font-semibold text-muted hover:underline">
            {more}
          </button>
        </>
      )}
    </p>
  );
}

function MediaTile({ item, className, overlay }: { item: MediaItem; className?: string; overlay?: ReactNode }) {
  return (
    <div className={cx("relative overflow-hidden bg-surface-muted", className)}>
      {item.type === "video" ? (
        <>
          <video src={item.url} muted playsInline preload="metadata" className="size-full object-cover" />
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="flex size-12 items-center justify-center rounded-full bg-black/55 text-white">
              <Icon name="play" size={20} />
            </span>
          </span>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.url} alt="" className="size-full object-cover" />
      )}
      {overlay}
    </div>
  );
}

// Facebook / LinkedIn style grid: 1 big, 2 side by side, 3+ one wide and two small (+N)
function MediaGrid({ media }: { media: MediaItem[] }) {
  if (!media.length) return null;
  if (media.length === 1) return <MediaTile item={media[0]} className="aspect-[4/3] w-full" />;
  if (media.length === 2)
    return (
      <div className="grid grid-cols-2 gap-0.5">
        {media.map((m) => (
          <MediaTile key={m.path} item={m} className="aspect-square" />
        ))}
      </div>
    );
  const extra = media.length - 3;
  return (
    <div className="grid grid-cols-2 gap-0.5">
      <MediaTile item={media[0]} className="col-span-2 aspect-[16/9]" />
      <MediaTile item={media[1]} className="aspect-square" />
      <MediaTile
        item={media[2]}
        className="aspect-square"
        overlay={
          extra > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-semibold text-white">
              +{extra}
            </span>
          )
        }
      />
    </div>
  );
}

function Action({ icon, label }: { icon: IconName; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
      <Icon name={icon} size={16} />
      {label}
    </span>
  );
}

function Notice({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <div
      className={cx(
        "flex items-center gap-2 rounded-md px-3 py-2.5 text-xs font-medium",
        dark ? "bg-white/10 text-white" : "bg-warning-soft text-warning",
      )}
    >
      <Icon name="alert" size={16} />
      {children}
    </div>
  );
}

type Props = { platform: Platform; name: string; avatar?: string | null; content: string; media: MediaItem[] };

function FeedPost({ platform, name, avatar, content, media }: Props) {
  const linkedin = platform === "linkedin";
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-start gap-3 px-4 pt-4">
        <Avatar name={name} src={avatar} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="flex items-center gap-1 text-xs text-muted">
            Just now · <Icon name="globe" size={12} />
          </p>
        </div>
        <span className="text-muted" aria-hidden>
          <Icon name="more" size={20} />
        </span>
      </div>
      {content.trim() && <Body text={content} platform={platform} className="px-4 pt-3" />}
      <div className="mt-3">
        <MediaGrid media={media} />
      </div>
      <div className="mx-4 flex justify-around border-t border-border py-2.5">
        <Action icon="thumbs-up" label="Like" />
        <Action icon="message-circle" label="Comment" />
        {linkedin ? <Action icon="repeat" label="Repost" /> : <Action icon="share" label="Share" />}
        {linkedin && <Action icon="send" label="Send" />}
      </div>
    </div>
  );
}

function InstagramPost({ name, avatar, content, media }: Props) {
  const handle = handleOf(name) || "youraccount";
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar name={name} src={avatar} size="md" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{handle}</p>
        <span className="text-muted" aria-hidden>
          <Icon name="more" size={20} />
        </span>
      </div>
      {media.length ? (
        <div className="relative">
          <MediaTile item={media[0]} className="aspect-[4/5] w-full" />
          {media.length > 1 && (
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
              1/{media.length}
            </span>
          )}
        </div>
      ) : (
        <div className="flex aspect-[4/5] w-full items-center justify-center bg-surface-muted p-6">
          <Notice>Instagram needs a photo or video</Notice>
        </div>
      )}
      <div className="flex items-center gap-4 px-3 pt-3 text-text">
        <Icon name="heart" size={22} />
        <Icon name="message-circle" size={22} />
        <Icon name="send" size={22} />
        {media.length > 1 && (
          <span className="flex flex-1 justify-center gap-1" aria-hidden>
            {media.slice(0, 5).map((m, i) => (
              <span key={m.path} className={cx("size-1.5 rounded-full", i === 0 ? "bg-primary" : "bg-border-strong")} />
            ))}
          </span>
        )}
        <span className="ml-auto">
          <Icon name="bookmark" size={22} />
        </span>
      </div>
      <div className="px-3 pb-3 pt-2">
        {content.trim() && <Body text={content} platform="instagram" prefix={<span className="mr-1 font-semibold">{handle}</span>} />}
      </div>
    </div>
  );
}

function TikTokPost({ name, avatar, content, media }: Props) {
  const handle = handleOf(name) || "youraccount";
  const cover = media[0];
  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-lg bg-tiktok text-white">
      {cover ? (
        <MediaTile item={cover} className="absolute inset-0 size-full" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <Notice dark>TikTok needs a video or photos</Notice>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/70 to-transparent" aria-hidden />
      <div className="absolute bottom-20 right-3 flex flex-col items-center gap-4 text-xs font-semibold">
        <Avatar name={name} src={avatar} size="lg" />
        {(["heart", "message-circle", "share"] as const).map((i) => (
          <span key={i} className="flex flex-col items-center gap-1">
            <Icon name={i} size={26} />0
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-3 pr-16">
        <p className="text-sm font-semibold">@{handle}</p>
        {content.trim() && <Body text={content} platform="tiktok" className="text-white [&_button]:text-white/80" />}
        <p className="flex items-center gap-1.5 text-xs text-white/85">
          <Icon name="music" size={12} />
          original sound · {name}
        </p>
      </div>
    </div>
  );
}

// How a post will roughly look on the platform. Re-renders as the user types.
export function PostPreview(props: Props) {
  const { platform, content, media } = props;
  const empty = !content.trim() && media.length === 0;
  const max = CAPTION_LIMIT[platform];
  const over = content.length - max;

  return (
    <div className="flex flex-col gap-3">
      {empty ? (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border-strong p-4">
          <div className="flex items-center gap-3">
            <span className="size-10 rounded-full bg-surface-muted" />
            <div className="flex flex-1 flex-col gap-1.5">
              <span className="h-2.5 w-1/3 rounded-full bg-surface-muted" />
              <span className="h-2 w-1/5 rounded-full bg-surface-muted" />
            </div>
          </div>
          <span className="h-2.5 w-11/12 rounded-full bg-surface-muted" />
          <span className="h-2.5 w-3/4 rounded-full bg-surface-muted" />
          <p className="pt-1 text-center text-sm text-muted">Start typing — your post preview appears here as you write.</p>
        </div>
      ) : platform === "instagram" ? (
        <InstagramPost {...props} />
      ) : platform === "tiktok" ? (
        <TikTokPost {...props} />
      ) : (
        <FeedPost {...props} />
      )}
      <div className="flex items-center gap-2 text-xs">
        <PlatformIcon platform={platform} size={14} />
        <span className={cx("font-medium tabular-nums", over > 0 ? "text-danger" : "text-muted")}>
          {content.length.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
        </span>
        {over > 0 && (
          <span className="rounded-full bg-danger-soft px-2 py-0.5 font-medium text-danger">{over.toLocaleString("en-US")} over limit</span>
        )}
        <span className="ml-auto text-subtle" title={`Roughly how this looks on ${PLATFORM_LABEL[platform]}`}>
          Approximate preview
        </span>
      </div>
    </div>
  );
}
