import Link from "next/link";
import type { Post } from "@/lib/types";
import { Icon } from "./icons";
import { StatusBadge, Tag } from "./ui";

// Post bank grid card
export function PostCard({ post, scheduled }: { post: Post; scheduled: number }) {
  const thumb = post.media[0];
  return (
    <Link
      href={`/posts/${post.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative flex h-[150px] items-center justify-center bg-primary-soft text-primary">
        {thumb ? (
          thumb.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb.url} alt="" className="size-full object-cover" />
          ) : (
            <>
              <video src={thumb.url} className="size-full bg-text object-cover" muted preload="metadata" />
              <span className="absolute inset-0 flex items-center justify-center text-primary-fg">
                <Icon name="play" size={32} />
              </span>
            </>
          )
        ) : (
          <Icon name="image" size={32} />
        )}
        {post.media.length > 1 && (
          <span className="absolute bottom-2 right-2 rounded-sm bg-text px-1 text-xs font-medium text-primary-fg">
            {post.media.length} files
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <StatusBadge status={post.status} />
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted">
            <Icon name="calendar" size={14} />
            {scheduled ? `Scheduled ${scheduled}×` : "Not scheduled"}
          </span>
        </div>
        <p className="text-base font-semibold group-hover:text-primary">{post.title || "Untitled post"}</p>
        <p className="line-clamp-2 flex-1 text-sm text-muted">{post.content || "No text yet."}</p>
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {post.tags.map((t) => (
              <Tag key={t}>#{t}</Tag>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
