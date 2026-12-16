"use client";

import Link from "next/link";
import { useActionState } from "react";
import { aiPlan, type AiPlanState } from "@/app/actions";
import type { PublicAccount } from "@/lib/types";
import { SubmitButton } from "@/components/client";
import { AccountLabel, Alert, buttonClass, inputClass, Label } from "@/components/ui";

export function PlannerForm({ accounts }: { accounts: PublicAccount[] }) {
  const [state, action] = useActionState<AiPlanState, FormData>(aiPlan, null);
  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5">
        <div>
          <Label htmlFor="instructions">What should the AI do?</Label>
          <textarea
            id="instructions"
            name="instructions"
            rows={4}
            className={inputClass}
            placeholder="e.g. Fill next week with 1 post a day per account. Push the summer sale on Instagram on Friday and Saturday evening. Keep LinkedIn to weekdays."
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
          <div>
            <Label htmlFor="days">Days ahead</Label>
            <input id="days" name="days" type="number" min={1} max={31} defaultValue={7} className={inputClass} />
          </div>
          <div>
            <Label>Accounts</Label>
            <div className="flex flex-wrap gap-3">
              {accounts.map((a) => (
                <label key={a.id} className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5">
                  <input type="checkbox" name="account_id" value={a.id} defaultChecked className="accent-[var(--color-primary)]" />
                  <AccountLabel platform={a.platform} name={a.name} avatar={a.avatar_url} />
                </label>
              ))}
            </div>
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-md bg-surface-muted p-3 text-sm">
          <input type="checkbox" name="auto_approve" className="mt-0.5 accent-[var(--color-primary)]" />
          <span>
            <span className="font-medium">Autopilot</span>
            <span className="block text-muted">
              Schedule the plan straight away. When off, every suggestion waits for your approval on the dashboard.
            </span>
          </span>
        </label>
        <SubmitButton pendingText="Planning… (this can take a minute)">✨ Plan my posts</SubmitButton>
      </form>

      {state?.error && <Alert tone="error">{state.error}</Alert>}
      {state?.summary && (
        <div className="space-y-3">
          <Alert tone="success">
            {state.created} post{state.created === 1 ? "" : "s"} {state.autoApproved ? "scheduled" : "waiting for your approval"}.
          </Alert>
          <p className="text-sm">{state.summary}</p>
          {!!state.skipped?.length && (
            <div className="text-sm text-muted">
              <p className="font-medium text-text">Skipped</p>
              <ul className="list-inside list-disc">
                {state.skipped.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          <Link href={state.autoApproved ? "/schedule" : "/"} className={buttonClass("secondary")}>
            {state.autoApproved ? "See schedule" : "Review on dashboard"}
          </Link>
        </div>
      )}
    </div>
  );
}
