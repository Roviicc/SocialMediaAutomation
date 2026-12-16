import Link from "next/link";
import { PostCard } from "@/components/PostCard";
import { ButtonIcon, buttonClass, EmptyState, IconInput, PageHeader, pillClass, Select } from "@/components/ui";
import { listPosts, scheduleCounts } from "@/lib/queries";

const STATUS_PILLS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready" },
  { value: "archived", label: "Archived" },
];

export default async function PostBank({ searchParams }: PageProps<"/posts">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const posts = await listPosts({ q, status, tag });
  const counts = await scheduleCounts(posts.map((p) => p.id));

  const hrefFor = (next: Record<string, string>) => {
    const params = new URLSearchParams(Object.entries({ q, status, tag, ...next }).filter(([, v]) => v));
    const s = params.toString();
    return s ? `/posts?${s}` : "/posts";
  };

  return (
    <>
      <PageHeader
        title="Post bank"
        description={
          <>
            {posts.length} post{posts.length === 1 ? "" : "s"}
            <span className="hidden sm:inline"> · reusable content you can schedule again and again</span>
          </>
        }
        action={
          <Link href="/posts/new" className={buttonClass()}>
            <ButtonIcon name="plus" />
            New post
          </Link>
        }
      />

      <div className="flex flex-col gap-4">
        <form role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <IconInput icon="search" name="q" defaultValue={q} placeholder="Search title or text…" aria-label="Search posts" />
          </div>
          <div className="flex gap-3">
            <Select name="status" defaultValue={status} aria-label="Status" className="flex-1 sm:w-44 sm:flex-none">
              <option value="">All (not archived)</option>
              <option value="draft">Draft</option>
              <option value="ready">Ready</option>
              <option value="archived">Archived</option>
            </Select>
            {tag && <input type="hidden" name="tag" value={tag} />}
            <button className={buttonClass("secondary")}>
              <ButtonIcon name="filter" />
              Filter
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_PILLS.map((p) => (
            <Link key={p.label} href={hrefFor({ status: p.value })} className={pillClass(status === p.value)} aria-current={status === p.value ? "page" : undefined}>
              {p.label}
            </Link>
          ))}
          {tag && (
            <Link href={hrefFor({ tag: "" })} className={pillClass(true)} aria-label={`Clear tag ${tag}`}>
              #{tag}
              <span className="ml-1 inline-flex">×</span>
            </Link>
          )}
        </div>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          title={q || status || tag ? "No posts match" : "Your post bank is empty"}
          description="Write a post once, then schedule it to any of your accounts. The AI can help you write it."
          action={
            <Link href="/posts/new" className={buttonClass("primary", "sm")}>
              <ButtonIcon name="plus" size="sm" />
              Write your first post
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:gap-6 xl:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} scheduled={counts[post.id] ?? 0} />
          ))}
        </div>
      )}
    </>
  );
}
