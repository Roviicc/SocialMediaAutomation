import Link from "next/link";
import { PlannerForm } from "./PlannerForm";
import { Alert, buttonClass, PageHeader } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { listAccounts } from "@/lib/queries";

export const maxDuration = 300;

export default async function AiPage() {
  const accounts = (await listAccounts()).filter((a) => a.status === "active");
  return (
    <>
      <PageHeader
        title="AI planner"
        description="Tell the AI what you want. It picks posts from your bank, writes captions per platform and schedules them."
      />
      {!aiConfigured() ? (
        <Alert tone="info" title="AI is not set up">
          Add ANTHROPIC_API_KEY to your environment variables to use the AI planner.
        </Alert>
      ) : accounts.length === 0 ? (
        <Alert tone="info" title="Connect an account first">
          The planner needs at least one active account.{" "}
          <Link href="/accounts" className={buttonClass("ghost", "sm")}>
            Accounts →
          </Link>
        </Alert>
      ) : (
        <PlannerForm accounts={accounts} />
      )}
    </>
  );
}
