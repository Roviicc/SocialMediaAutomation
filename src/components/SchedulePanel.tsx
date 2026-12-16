"use client";

import { useActionState, useState, useTransition } from "react";
import { aiWrite, schedulePost } from "@/app/actions";
import { CAPTION_LIMIT, emptyProblem, mediaProblem, type Platform, type Post, type PublicAccount } from "@/lib/types";
import { Icon } from "./icons";
import { DateTimeField, SubmitButton } from "./client";
import { Alert, buttonClass, cx, Label, PlatformChipContent, platformChipClass, PlatformIcon, textareaClass, Toggle } from "./ui";

export function SchedulePanel({ post, accounts, aiEnabled }: { post: Post; accounts: PublicAccount[]; aiEnabled: boolean }) {
  const [message, action] = useActionState(schedulePost, null);
  const [selected, setSelected] = useState<string[]>([]);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  // Accounts with their own caption; the others use the post text (submitted empty → no override)
  const [custom, setCustom] = useState<Record<string, boolean>>({});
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
      setCustom((c) => {
        const next = { ...c };
        for (const a of chosen) if (byPlatform.get(a.platform)) next[a.id] = true;
        return next;
      });
    });
  }

  if (!usable.length) {
    return <p className="text-sm text-muted">Connect an account on the Accounts page to schedule this post.</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="post_id" value={post.id} />

      {emptyProblem(post.content, post.media) ? (
        <Alert tone="warning" title="Nothing to post yet">
          The saved version of this post has no text and no photo. Write something above, click Save, then schedule it.
        </Alert>
      ) : (
        <p className="text-xs text-muted">Schedules use the last saved version of the post. Click Save first if you changed it.</p>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Accounts</legend>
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
                aria-pressed={on}
                onClick={() => toggle(a.id)}
                className={platformChipClass(on)}
              >
                <PlatformChipContent platform={a.platform} name={a.name} avatar={a.avatar_url} selected={on} />
              </button>
            );
          })}
        </div>
        {selected.map((id) => (
          <input key={id} type="hidden" name="account_id" value={id} />
        ))}
        {usable.some((a) => mediaProblem(a.platform, post.media)) && (
          <p className="mt-2 text-xs text-muted">Greyed-out accounts can&apos;t take this post&apos;s media (hover for why).</p>
        )}
      </fieldset>

      <div className="sm:max-w-xs">
        <Label htmlFor="schedule-run-at">Date and time (your local time)</Label>
        <DateTimeField name="run_at" id="schedule-run-at" />
      </div>

      {chosen.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Caption per account</p>
            {aiEnabled && (
              <button type="button" onClick={adaptWithAi} disabled={aiBusy} className={buttonClass("secondary", "sm")}>
                <Icon name="sparkles" size={16} />
                {aiBusy ? "Adapting…" : "Adapt with AI"}
              </button>
            )}
          </div>
          {aiError && <p className="text-sm text-danger">{aiError}</p>}
          {chosen.map((a) => {
            const isCustom = !!custom[a.id];
            const value = captions[a.id] ?? post.content;
            const max = CAPTION_LIMIT[a.platform as Platform];
            return (
              <div key={a.id} className="flex flex-col gap-3 rounded-md border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PlatformIcon platform={a.platform} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{a.name}</span>
                  <Toggle
                    label="Custom caption"
                    checked={isCustom}
                    onChange={(e) => setCustom((c) => ({ ...c, [a.id]: e.target.checked }))}
                    className="items-center"
                  />
                </div>
                {isCustom ? (
                  <div>
                    <label htmlFor={`caption_${a.id}`} className="sr-only">
                      Caption for {a.name}
                    </label>
                    <textarea
                      id={`caption_${a.id}`}
                      name={`caption_${a.id}`}
                      value={value}
                      onChange={(e) => setCaptions((c) => ({ ...c, [a.id]: e.target.value }))}
                      rows={4}
                      className={cx(textareaClass, "min-h-[120px]")}
                    />
                    <p className={cx("mt-1 text-xs", value.length > max ? "text-danger" : "text-muted")}>
                      {value.length.toLocaleString("en-US")} / {max.toLocaleString("en-US")} characters
                    </p>
                  </div>
                ) : (
                  <>
                    <input type="hidden" name={`caption_${a.id}`} value="" />
                    <p className="text-xs text-muted">
                      Uses the main post text ({post.content.length.toLocaleString("en-US")} / {max.toLocaleString("en-US")}). Turn on
                      to write a caption just for this account.
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {message && <p className="text-sm text-muted" role="status">{message}</p>}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
        <p className="text-center text-sm text-muted sm:text-right">
          {selected.length ? `${selected.length} account${selected.length === 1 ? "" : "s"} selected` : "Pick at least one account"}
        </p>
        <SubmitButton disabled={!selected.length} pendingText="Scheduling…">
          <Icon name="calendar" />
          {selected.length > 1 ? `Schedule ${selected.length} posts` : "Schedule"}
        </SubmitButton>
      </div>
    </form>
  );
}
