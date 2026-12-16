import Link from "next/link";
import { PostEditor } from "@/components/PostEditor";
import { PageHeader } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { requestTime } from "@/lib/queries";

export default async function NewPost() {
  await requestTime(); // render per request so the AI switch reflects current settings
  return (
    <>
      <PageHeader
        title="New post"
        description="Save it to your bank, then schedule it to any account."
        action={
          <Link href="/posts" className="text-sm text-muted">
            ← Post bank
          </Link>
        }
      />
      <PostEditor aiEnabled={aiConfigured()} />
    </>
  );
}
