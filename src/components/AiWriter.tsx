"use client";

import { useActionState, useState } from "react";
import { aiWrite, type AiWriteState } from "@/app/actions";
import { PLATFORM_LABEL, PLATFORMS, type Platform } from "@/lib/types";
import { SubmitButton } from "./client";
import { buttonClass, inputClass, PlatformIcon } from "./ui";

export function AiWriter({
  initialIdea,
  onUse,
}: {
  initialIdea: string;
  onUse: (r: { title?: string; content: string; platform?: Platform }) => void;
}) {
  const [state, action] = useActionState<AiWriteState, FormData>(aiWrite, null);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary", "sm")}>
        ✨ Write with AI
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-primary/30 bg-primary-soft/40 p-4">
      <form action={action} className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Write with AI</p>
          <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted">
            Close
          </button>
        </div>
        <textarea
          name="idea"
          defaultValue={initialIdea}
          rows={3}
          placeholder="Your idea, notes or a rough draft. E.g. 'Summer sale, 20% off all prints until Sunday, link in bio'"
          className={inputClass}
        />
        <div className="flex flex-wrap gap-3">
          {PLATFORMS.map((p) => (
            <label key={p} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="platform" value={p} defaultChecked className="accent-[var(--color-primary)]" />
              <PlatformIcon platform={p} size={16} /> {PLATFORM_LABEL[p]}
            </label>
          ))}
        </div>
        <input name="tone" placeholder="Tone (optional): friendly, bold, professional…" className={inputClass} />
        <SubmitButton size="sm" pendingText="Writing…">
          Generate
        </SubmitButton>
      </form>

      {state?.error && <p className="mt-3 text-sm text-danger">{state.error}</p>}
      {state?.result && (
        <div className="mt-4 space-y-3">
          <div className="rounded-md border border-border bg-surface p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted">General version · {state.result.title}</p>
              <button
                type="button"
                className={buttonClass("primary", "sm")}
                onClick={() => onUse({ title: state.result!.title, content: state.result!.content })}
              >
                Use as post text
              </button>
            </div>
            <p className="whitespace-pre-wrap text-sm">{state.result.content}</p>
          </div>
          {state.result.variants.map((v) => (
            <div key={v.platform} className="rounded-md border border-border bg-surface p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <PlatformIcon platform={v.platform} size={16} /> {PLATFORM_LABEL[v.platform]} · {v.caption.length} chars
                </span>
                <button
                  type="button"
                  className={buttonClass("secondary", "sm")}
                  onClick={() => onUse({ content: v.caption, platform: v.platform })}
                >
                  Use
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm">{v.caption}</p>
            </div>
          ))}
          <p className="text-xs text-muted">
            Tip: platform versions are also offered as caption overrides when you schedule this post.
          </p>
        </div>
      )}
    </div>
  );
}
