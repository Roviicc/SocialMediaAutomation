"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { aiWrite, schedulePost } from "@/app/actions";
import { CAPTION_LIMIT, emptyProblem, mediaProblem, type Platform, type Post, type PublicAccount } from "@/lib/types";
import { COMMON_TIME_ZONES, dayKeyIn, formatDayKey, offsetLabel, zonedToIso } from "@/lib/tz";
import { Icon } from "./icons";
import { DatePicker } from "./DatePicker";
import { useEditorDraft } from "./PostEditor";
import { nextWholeHour, SubmitButton, useMounted, useTimeZone } from "./client";
import { Alert, buttonClass, cx, Helper, IconInput, Label, PlatformChipContent, platformChipClass, PlatformIcon, Select, textareaClass, Toggle } from "./ui";

const zoneLabel = (tz: string) => `${tz.replace(/_/g, " ")} (${offsetLabel(tz)})`;

export function SchedulePanel({
  post: saved,
  accounts,
  aiEnabled,
  busy = [],
}: {
  post: Post;
  accounts: PublicAccount[];
  aiEnabled: boolean;
  // run_at of posts already scheduled (dots in the calendar)
  busy?: string[];
}) {
  const [message, action] = useActionState(schedulePost, null);
  // Schedule what's on screen: unsaved edits are saved when you schedule
  const draft = useEditorDraft();
  const post = draft ? { ...saved, ...draft } : saved;
  const mounted = useMounted();
  const appTz = useTimeZone();
  const [tz, setTz] = useState(appTz);
  // undefined = not touched yet (defaults to the next whole hour once in the browser)
  const [dateEdit, setDateEdit] = useState<string | null | undefined>(undefined);
  const [timeEdit, setTimeEdit] = useState<string | undefined>(undefined);
  const defaults = mounted ? nextWholeHour(tz) : null;
  const date = dateEdit === undefined ? (defaults?.date ?? null) : dateEdit;
  const time = timeEdit ?? defaults?.time ?? "";
  const today = mounted ? dayKeyIn(new Date(), tz) : "";
  const iso = date && time ? (zonedToIso(date, time, tz) ?? "") : "";
  const inPast = !!iso && new Date(iso).getTime() <= new Date().getTime();
  const timeProblem = !mounted
    ? null
    : !date
      ? "Pick a date."
      : date < today
        ? `This date has passed in ${tz.replace(/_/g, " ")}. Pick today or later.`
        : inPast
          ? `This time has passed in ${tz.replace(/_/g, " ")}. Pick a later time.`
          : null;
  const marked = useMemo(() => new Set(busy.map((b) => dayKeyIn(b, tz))), [busy, tz]);
  const zones = useMemo(() => [...new Set([appTz, ...COMMON_TIME_ZONES])], [appTz]);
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
      {draft && (
        <>
          <input type="hidden" name="draft_title" value={draft.title} />
          <input type="hidden" name="draft_content" value={draft.content} />
          <input type="hidden" name="draft_media" value={JSON.stringify(draft.media)} />
        </>
      )}

      {emptyProblem(post.content, post.media) ? (
        <Alert tone="warning" title="Nothing to post yet">
          This post has no text and no photo. Write something above, then schedule it.
        </Alert>
      ) : (
        draft && <p className="text-xs text-muted">Scheduling also saves your latest changes to this post.</p>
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="min-w-0">
          <Label htmlFor="schedule-date">Date</Label>
          <DatePicker
            id="schedule-date"
            value={date}
            onChange={setDateEdit}
            today={today}
            min={today}
            marked={marked}
            invalid={mounted && (!date || date < today)}
            describedBy={timeProblem ? "schedule-time-problem" : undefined}
            timeZoneLabel={zoneLabel(tz)}
          />
        </div>
        <div className="min-w-0">
          <Label htmlFor="schedule-time">Time</Label>
          <IconInput
            icon="clock"
            id="schedule-time"
            type="time"
            value={time}
            onChange={(e) => setTimeEdit(e.target.value)}
            aria-invalid={inPast || undefined}
            // Hide the browser's own clock icon but keep it clickable over the whole field
            className="[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
            required
          />
        </div>
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <Label htmlFor="schedule-tz">Time zone</Label>
          <Select id="schedule-tz" value={tz} onChange={(e) => setTz(e.target.value)}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {zoneLabel(z)}
              </option>
            ))}
          </Select>
        </div>
        <input type="hidden" name="run_at" value={timeProblem ? "" : iso} />
        {timeProblem && (
          <div className="col-span-2 -mt-1 sm:col-span-3" id="schedule-time-problem" role="alert">
            <Helper tone="danger">{timeProblem}</Helper>
          </div>
        )}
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

      {message && (
        <div role="alert">
          <Alert tone="error" title="Couldn't schedule">
            {message}
          </Alert>
        </div>
      )}
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
        <p className="text-center text-sm text-muted sm:text-right">
          {selected.length
            ? `${selected.length} account${selected.length === 1 ? "" : "s"}${date && time && !timeProblem ? ` · ${formatDayKey(date, "short")} at ${time}` : ""}`
            : "Pick at least one account"}
        </p>
        <SubmitButton disabled={!selected.length || !!timeProblem} pendingText="Scheduling…">
          <Icon name="calendar" />
          {selected.length ? `Schedule ${selected.length} post${selected.length === 1 ? "" : "s"}` : "Schedule"}
        </SubmitButton>
      </div>
    </form>
  );
}
