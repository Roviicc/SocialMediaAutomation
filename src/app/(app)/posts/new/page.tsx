import Link from "next/link";
import { ExternalSubmitButton } from "@/components/client";
import { PostEditor } from "@/components/PostEditor";
import { ButtonIcon, PageHeader, POST_FORM_ID } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { listAccounts, requestTime } from "@/lib/queries";

export default async function NewPost() {
  await requestTime(); // render per request so the AI switch reflects current settings
  const accounts = (await listAccounts()).filter((a) => a.status === "active");
  return (
    <>
      <PageHeader
        stackActions
        title="New post"
        breadcrumb={
          <>
            <Link href="/posts" className="hover:text-text">
              Post bank
            </Link>{" "}
            / <span className="text-text">New post</span>
          </>
        }
        description="Save it to your bank, then schedule it to any account."
        action={
          <ExternalSubmitButton form={POST_FORM_ID} className="flex-1 sm:flex-none">
            <ButtonIcon name="check" />
            Save to bank
          </ExternalSubmitButton>
        }
      />
      <PostEditor aiEnabled={aiConfigured()} accounts={accounts} />
    </>
  );
}
