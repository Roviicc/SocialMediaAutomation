import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, duplicatePost } from "@/app/actions";
import { PostEditor } from "@/components/PostEditor";
import { SchedulePanel } from "@/components/SchedulePanel";
import { ScheduleList } from "@/components/ScheduleList";
import { ConfirmButton, ExternalSubmitButton, LocalTime, SubmitButton } from "@/components/client";
import { Alert, ButtonIcon, buttonClass, Card, PageHeader, POST_FORM_ID } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { getPost, listAccounts, requestTime, schedulesBetween, schedulesForPost } from "@/lib/queries";

export const maxDuration = 300;

export default async function EditPost({ params, searchParams }: PageProps<"/posts/[id]">) {
  const { id } = await params;
  const { saved, scheduled, at } = await searchParams;
  const post = await getPost(id);
  if (!post) notFound();
  const now = await requestTime();
  const [accounts, schedules, upcoming] = await Promise.all([
    listAccounts(),
    schedulesForPost(id),
    // Days that already have posts (dots in the date picker)
    schedulesBetween(new Date(now - 86400000).toISOString(), new Date(now + 400 * 86400000).toISOString(), [
      "queued",
      "pending_approval",
      "publishing",
    ]).catch(() => []),
  ]);
  const ai = aiConfigured();
  const name = post.title || "Untitled post";

  return (
    <>
      <PageHeader
        stackActions
        title="Edit post"
        breadcrumb={
          <>
            <Link href="/posts" className="hover:text-text">
              Post bank
            </Link>{" "}
            / <span className="text-text">{name}</span>
          </>
        }
        mobileTitle={name}
        description={
          <>
            Last saved <LocalTime iso={post.updated_at} /> · used in {schedules.length} schedule{schedules.length === 1 ? "" : "s"}
          </>
        }
        action={
          <>
            <form action={deletePost}>
              <input type="hidden" name="id" value={post.id} />
              <ConfirmButton message="Delete this post and all its schedules?" variant="danger-ghost" size="md">
                <ButtonIcon name="trash" />
                Delete
              </ConfirmButton>
            </form>
            <form action={duplicatePost} className="flex-1 sm:flex-none">
              <input type="hidden" name="id" value={post.id} />
              <SubmitButton variant="secondary" className="w-full">
                Duplicate
              </SubmitButton>
            </form>
            <ExternalSubmitButton form={POST_FORM_ID} className="flex-1 sm:flex-none">
              <ButtonIcon name="check" />
              Save post
            </ExternalSubmitButton>
          </>
        }
      />
      {saved && <Alert tone="success">Saved.</Alert>}
      {scheduled && typeof at === "string" && (
        <Alert tone="success" title="Scheduled">
          Going out on {scheduled} account{scheduled === "1" ? "" : "s"} on <LocalTime iso={at} />. Your changes were saved too.
        </Alert>
      )}

      <PostEditor
        key={post.updated_at}
        post={post}
        aiEnabled={ai}
        accounts={accounts.filter((a) => a.status === "active")}
        schedule={
          <Card title="Schedule">
            <SchedulePanel post={post} accounts={accounts} aiEnabled={ai} busy={upcoming.map((r) => r.run_at)} />
          </Card>
        }
      />

      <Card
        title="Schedules for this post"
        action={
          <Link href="/schedule" className={buttonClass("ghost", "sm")}>
            Open in Schedule
          </Link>
        }
      >
        <ScheduleList rows={schedules} empty={<p className="text-sm text-muted">Not scheduled yet.</p>} />
      </Card>
    </>
  );
}
