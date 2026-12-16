import Link from "next/link";
import { PlannerForm } from "./PlannerForm";
import { Alert, buttonClass, Card, PageHeader } from "@/components/ui";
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
        <Alert tone="info">Add ANTHROPIC_API_KEY to your environment variables to use the AI planner.</Alert>
      ) : accounts.length === 0 ? (
        <Alert tone="info">
          Connect an account first.{" "}
          <Link href="/accounts" className={buttonClass("ghost", "sm")}>
            Accounts →
          </Link>
        </Alert>
      ) : (
        <Card>
          <PlannerForm accounts={accounts} />
        </Card>
      )}
    </>
  );
}
