import Link from "next/link";
import { buttonClass, Card, EmptyState, inputClass, PageHeader, StatusBadge } from "@/components/ui";
import { listPosts, scheduleCounts } from "@/lib/queries";

export default async function PostBank({ searchParams }: PageProps<"/posts">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const posts = await listPosts({ q, status, tag });
  const counts = await scheduleCounts(posts.map((p) => p.id));

  return (
    <>
      <PageHeader
        title="Post bank"
        description="All your posts, ready to schedule whenever you want."
        action={
          <Link href="/posts/new" className={buttonClass()}>
            New post
          </Link>
        }
      />

      <form className="mb-5 flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={q} placeholder="Search title or text…" className={inputClass} />
        <select name="status" defaultValue={status} className={inputClass + " sm:w-40"}>
          <option value="">All (not archived)</option>
          <option value="draft">Draft</option>
          <option value="ready">Ready</option>
          <option value="archived">Archived</option>
        </select>
        {tag && <input type="hidden" name="tag" value={tag} />}
        <button className={buttonClass("secondary")}>Filter</button>
      </form>
      {tag && (
        <p className="mb-4 text-sm text-muted">
          Tag: <span className="font-medium text-text">#{tag}</span>{" "}
          <Link href="/posts" className="text-primary">
            clear
          </Link>
        </p>
      )}

      {posts.length === 0 ? (
        <EmptyState
          title={q || status || tag ? "No posts match" : "Your post bank is empty"}
          description="Write a post once, then schedule it to any of your accounts. The AI can help you write it."
          action={
            <Link href="/posts/new" className={buttonClass()}>
              Write your first post
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => {
            const thumb = post.media[0];
            return (
              <Link key={post.id} href={`/posts/${post.id}`} className="group">
                <Card className="flex h-full flex-col gap-3 transition-colors group-hover:border-border-strong">
                  {thumb && (
                    <div className="-mx-4 -mt-4 overflow-hidden rounded-t-lg sm:-mx-5 sm:-mt-5">
                      {thumb.type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb.url} alt="" className="h-40 w-full object-cover" />
                      ) : (
                        <video src={thumb.url} className="h-40 w-full bg-black object-cover" muted preload="metadata" />
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium group-hover:text-primary">{post.title || "Untitled post"}</p>
                    <StatusBadge status={post.status} />
                  </div>
                  <p className="line-clamp-3 flex-1 text-sm text-muted">{post.content || "No text yet."}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle">
                    {post.tags.map((t) => (
                      <span key={t}>#{t}</span>
                    ))}
                    {post.media.length > 1 && <span>{post.media.length} files</span>}
                    <span className="ml-auto">{counts[post.id] ? `Scheduled ×${counts[post.id]}` : "Not scheduled"}</span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
