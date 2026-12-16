"use client";

import { useActionState, useState, useTransition } from "react";
import { aiWrite, schedulePost } from "@/app/actions";
import { CAPTION_LIMIT, mediaProblem, type Platform, type Post, type PublicAccount } from "@/lib/types";
import { DateTimeField, SubmitButton } from "./client";
import { AccountLabel, buttonClass, cx, inputClass, Label } from "./ui";

export function SchedulePanel({ post, accounts, aiEnabled }: { post: Post; accounts: PublicAccount[]; aiEnabled: boolean }) {
  const [message, action] = useActionState(schedulePost, null);
  const [selected, setSelected] = useState<string[]>([]);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [aiBusy, startAi] = useTransition();
  const [aiError, setAiError] = useState<string | null>(null);

  const usable = accounts.filter((a) => a.status === "active");
  const chosen = usable.filter((a) => selected.includes(a.id));

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function adaptWithAi() {
    setAiError(null);
    startAi(async () => {
      const fd = new FormData();
      fd.set("idea", `Adapt this existing post for each platform without changing its meaning:\n\n${post.content}`);
      const platforms = [...new Set(chosen.map((a) => a.platform))];
      platforms.forEach((p) => fd.append("platform", p));
      const res = await aiWrite(null, fd);
      if (res?.error) return setAiError(res.error);
      const byPlatform = new Map(res?.result?.variants.map((v) => [v.platform, v.caption]));
      setCaptions((c) => {
        const next = { ...c };
        for (const a of chosen) {
          const caption = byPlatform.get(a.platform);
          if (caption) next[a.id] = caption;
        }
        return next;
      });
    });
  }

  if (!usable.length) {
    return <p className="text-sm text-muted">Connect an account on the Accounts page to schedule this post.</p>;
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="post_id" value={post.id} />

      <div>
        <Label>Publish to</Label>
        <div className="flex flex-wrap gap-2">
          {usable.map((a) => {
            const problem = mediaProblem(a.platform, post.media);
            const on = selected.includes(a.id);
            return (
              <button
                type="button"
                key={a.id}
                disabled={!!problem}
                title={problem ?? undefined}
                onClick={() => toggle(a.id)}
                className={cx(
                  "rounded-full border px-3 py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  on ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-muted",
                )}
              >
                <AccountLabel platform={a.platform} name={a.name} avatar={a.avatar_url} />
              </button>
            );
          })}
        </div>
        {selected.map((id) => (
          <input key={id} type="hidden" name="account_id" value={id} />
        ))}
        {usable.some((a) => mediaProblem(a.platform, post.media)) && (
          <p className="mt-2 text-xs text-subtle">Greyed-out accounts can&apos;t take this post&apos;s media (hover for why).</p>
        )}
      </div>

      <div className="max-w-xs">
        <Label>Date and time (your local time)</Label>
        <DateTimeField name="run_at" />
      </div>

      {chosen.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>Caption per account</Label>
            {aiEnabled && (
              <button type="button" onClick={adaptWithAi} disabled={aiBusy} className={buttonClass("secondary", "sm")}>
                {aiBusy ? "Adapting…" : "✨ Adapt with AI"}
              </button>
            )}
          </div>
          {aiError && <p className="text-sm text-danger">{aiError}</p>}
          {chosen.map((a) => {
            const value = captions[a.id] ?? post.content;
            const max = CAPTION_LIMIT[a.platform as Platform];
            return (
              <div key={a.id}>
                <div className="mb-1 flex items-center justify-between">
                  <AccountLabel platform={a.platform} name={a.name} avatar={a.avatar_url} />
                  <span className={cx("text-xs", value.length > max ? "text-danger" : "text-subtle")}>
                    {value.length}/{max}
                  </span>
                </div>
                <textarea
                  name={`caption_${a.id}`}
                  value={value}
                  onChange={(e) => setCaptions((c) => ({ ...c, [a.id]: e.target.value }))}
                  rows={4}
                  className={inputClass}
                />
              </div>
            );
          })}
        </div>
      )}

      {message && <p className="text-sm text-muted">{message}</p>}
      <SubmitButton disabled={!selected.length} pendingText="Scheduling…">
        Schedule
      </SubmitButton>
    </form>
  );
}
