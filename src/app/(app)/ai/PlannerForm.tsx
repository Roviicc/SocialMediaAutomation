"use client";

import Link from "next/link";
import { useActionState } from "react";
import { aiPlan, type AiPlanState } from "@/app/actions";
import type { PublicAccount } from "@/lib/types";
import { SubmitButton } from "@/components/client";
import { Icon } from "@/components/icons";
import {
  Alert,
  buttonClass,
  Card,
  cx,
  Helper,
  IconInput,
  Label,
  PlatformChipContent,
  platformChipClass,
  textareaClass,
  Toggle,
} from "@/components/ui";

export function PlannerForm({ accounts }: { accounts: PublicAccount[] }) {
  const [state, action] = useActionState<AiPlanState, FormData>(aiPlan, null);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-6">
      <Card title="New plan">
        <form action={action} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="instructions">Instructions</Label>
            <textarea
              id="instructions"
              name="instructions"
              rows={5}
              className={textareaClass}
              aria-describedby="instructions-help"
              placeholder="e.g. Fill next week with 1 post a day per account. Push the summer sale on Instagram on Friday and Saturday evening. Keep LinkedIn to weekdays."
            />
            <p id="instructions-help" className="mt-1 text-xs text-muted">
              Plain language. Mention platforms, themes, frequency or posts to promote.
            </p>
          </div>
          <div>
            <Label htmlFor="days">Days ahead</Label>
            <IconInput icon="calendar" id="days" name="days" type="number" min={1} max={31} defaultValue={7} />
            <Helper>Between 1 and 31 days.</Helper>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Accounts</legend>
            <div className="flex flex-wrap gap-2">
              {accounts.map((a) => (
                <label key={a.id} className={cx(platformChipClass(), "cursor-pointer")}>
                  <input type="checkbox" name="account_id" value={a.id} defaultChecked className="sr-only" />
                  <PlatformChipContent platform={a.platform} name={a.name} avatar={a.avatar_url} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="rounded-md bg-surface-muted p-4">
            <Toggle
              name="auto_approve"
              label="Autopilot (schedule without asking me)"
              description="Off: suggestions wait in “Needs approval” on the dashboard. On: they are queued straight away."
            />
          </div>
          <SubmitButton pendingText="Planning… (this can take a minute)" className="w-full">
            <Icon name="sparkles" />
            Plan my posts
          </SubmitButton>
        </form>
      </Card>

      <div className="flex min-w-0 flex-col gap-5 lg:gap-6" aria-live="polite">
        {!state && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Icon name="sparkles" size={22} />
            </span>
            <p className="text-base font-semibold">Your plan will appear here</p>
            <p className="max-w-sm text-sm text-muted">
              The planner picks posts from your bank, writes a caption per platform and slots them into free times.
            </p>
          </div>
        )}
        {state?.error && <Alert tone="error" title="Planning failed">{state.error}</Alert>}
        {state?.summary && (
          <>
            <Alert tone={state.autoApproved ? "success" : "info"} title="Plan ready">
              {state.created} post{state.created === 1 ? "" : "s"} {state.autoApproved ? "scheduled" : "waiting for your approval"}.
            </Alert>
            <Card
              title="Summary"
              action={
                <Link href={state.autoApproved ? "/schedule" : "/"} className={buttonClass("primary", "sm")}>
                  {state.autoApproved ? "See schedule" : "Review on dashboard"}
                </Link>
              }
            >
              <p className="whitespace-pre-wrap text-sm">{state.summary}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md bg-surface-muted p-3">
                  <p className="text-xl font-semibold">{state.created ?? 0}</p>
                  <p className="text-xs text-muted">{state.autoApproved ? "scheduled" : "suggestions"}</p>
                </div>
                <div className="rounded-md bg-surface-muted p-3">
                  <p className="text-xl font-semibold">{state.skipped?.length ?? 0}</p>
                  <p className="text-xs text-muted">skipped</p>
                </div>
              </div>
            </Card>
            {!!state.skipped?.length && (
              <Card title={`Skipped · ${state.skipped.length}`}>
                <ul className="flex flex-col gap-2">
                  {state.skipped.map((s, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-md bg-warning-soft px-4 py-3 text-sm">
                      <span className="mt-px text-warning">
                        <Icon name="alert" size={20} />
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
