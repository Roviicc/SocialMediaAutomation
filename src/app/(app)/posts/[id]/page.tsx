import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, duplicatePost } from "@/app/actions";
import { PostEditor } from "@/components/PostEditor";
import { SchedulePanel } from "@/components/SchedulePanel";
import { ScheduleList } from "@/components/ScheduleList";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { Alert, Card, PageHeader } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { getPost, listAccounts, schedulesForPost } from "@/lib/queries";

export const maxDuration = 300;

export default async function EditPost({ params, searchParams }: PageProps<"/posts/[id]">) {
  const { id } = await params;
  const { saved } = await searchParams;
  const post = await getPost(id);
  if (!post) notFound();
  const [accounts, schedules] = await Promise.all([listAccounts(), schedulesForPost(id)]);
  const ai = aiConfigured();

  return (
    <>
      <PageHeader
        title={post.title || "Untitled post"}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/posts" className="mr-2 text-sm text-muted">
              ← Post bank
            </Link>
            <form action={duplicatePost}>
              <input type="hidden" name="id" value={post.id} />
              <SubmitButton variant="secondary" size="sm">
                Duplicate
              </SubmitButton>
            </form>
            <form action={deletePost}>
              <input type="hidden" name="id" value={post.id} />
              <ConfirmButton message="Delete this post and all its schedules?">Delete</ConfirmButton>
            </form>
          </div>
        }
      />
      {saved && (
        <div className="mb-4">
          <Alert tone="success">Saved.</Alert>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <PostEditor key={post.updated_at} post={post} aiEnabled={ai} />
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Schedule</h2>
            <SchedulePanel post={post} accounts={accounts} aiEnabled={ai} />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">This post&apos;s schedule</h2>
            <ScheduleList rows={schedules} empty={<p className="text-sm text-muted">Not scheduled yet.</p>} />
          </Card>
        </div>
      </div>
    </>
  );
}
