import Link from "next/link";
import { PlannerForm } from "./PlannerForm";
import { Alert, buttonClass, PageHeader, StatCard } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { aiUsageThisMonth, listAccounts } from "@/lib/queries";

export const maxDuration = 300;

export default async function AiPage() {
  const [allAccounts, usage] = await Promise.all([listAccounts(), aiUsageThisMonth()]);
  const accounts = allAccounts.filter((a) => a.status === "active");
  const tokens = usage.inputTokens + usage.outputTokens;
  return (
    <>
      <PageHeader
        title="AI planner"
        description="Tell the AI what you want. It picks posts from your bank, writes captions per platform and schedules them."
      />
      <section aria-label="AI usage this month" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="AI requests this month" value={usage.requests.toLocaleString("en-US")} hint="Captions and plans" />
        <StatCard
          label="Tokens this month"
          value={tokens.toLocaleString("en-US")}
          hint={`${usage.inputTokens.toLocaleString("en-US")} in · ${usage.outputTokens.toLocaleString("en-US")} out`}
        />
        <StatCard
          label="Estimated cost this month"
          value={`$${usage.costUsd.toFixed(usage.costUsd < 1 ? 3 : 2)}`}
          hint="From list prices. Your Anthropic Console bill is the real figure."
        />
      </section>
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
