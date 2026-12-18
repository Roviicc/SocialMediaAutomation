"use client";

import { useActionState } from "react";
import { aiWrite, type AiWriteState } from "@/app/actions";
import { CAPTION_LIMIT, PLATFORM_LABEL, PLATFORMS, type Platform } from "@/lib/types";
import { Icon } from "./icons";
import { SubmitButton } from "./client";
import { Alert, buttonClass, Card, Checkbox, cx, inputClass, Label, PlatformIcon, textareaClass } from "./ui";

const TONES = ["Friendly", "Bold", "Professional", "Playful", "Informative"];

// "Write with AI" card. Has its own <form>, so it must be rendered outside the post form.
export function AiWriter({
  initialIdea,
  onUse,
  connected = [],
}: {
  initialIdea: string;
  // Platforms with a connected account: ticked by default (all four when none)
  connected?: Platform[];
  onUse: (r: { title?: string; content: string; platform?: Platform }) => void;
}) {
  const [state, action] = useActionState<AiWriteState, FormData>(aiWrite, null);

  return (
    <Card title="Write with AI">
      <form action={action} className="flex flex-col gap-4">
        <div>
          <Label htmlFor="ai-idea">Idea</Label>
          <textarea
            id="ai-idea"
            name="idea"
            defaultValue={initialIdea}
            rows={4}
            placeholder="Your idea, notes or a rough draft. E.g. 'Summer sale, 20% off all prints until Sunday, link in bio'"
            className={cx(textareaClass, "min-h-[100px]")}
          />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Platforms</legend>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {PLATFORMS.map((p) => (
              <Checkbox
                key={p}
                name="platform"
                value={p}
                defaultChecked={!connected.length || connected.includes(p)}
                label={PLATFORM_LABEL[p].replace(" Page", "")}
              />
            ))}
          </div>
        </fieldset>
        <div>
          <Label htmlFor="ai-tone">Tone</Label>
          <input id="ai-tone" name="tone" list="ai-tones" placeholder="Optional: friendly, bold, professional…" className={inputClass} />
          <datalist id="ai-tones">
            {TONES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
        <SubmitButton pendingText="Writing…" className="w-full">
          <Icon name="sparkles" />
          Generate
        </SubmitButton>
      </form>

      {state?.error && <Alert tone="error">{state.error}</Alert>}
      {state?.result && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-sm font-medium">Suggestions</p>
          <Suggestion
            label={`General · ${state.result.title}`}
            text={state.result.content}
            primary
            onUse={() => onUse({ title: state.result!.title, content: state.result!.content })}
          />
          {state.result.variants.map((v) => (
            <Suggestion
              key={v.platform}
              platform={v.platform}
              label={PLATFORM_LABEL[v.platform]}
              text={v.caption}
              onUse={() => onUse({ content: v.caption, platform: v.platform })}
            />
          ))}
          <p className="text-xs text-muted">Tip: platform versions are also offered as caption overrides when you schedule this post.</p>
        </div>
      )}
    </Card>
  );
}

function Suggestion({
  platform,
  label,
  text,
  primary,
  onUse,
}: {
  platform?: Platform;
  label: string;
  text: string;
  primary?: boolean;
  onUse: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md bg-surface-muted p-3">
      <div className="flex items-center gap-2">
        {platform ? (
          <PlatformIcon platform={platform} />
        ) : (
          <span className="text-primary">
            <Icon name="sparkles" size={16} />
          </span>
        )}
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</p>
        <button type="button" className={buttonClass(primary ? "primary" : "secondary", "sm")} onClick={onUse}>
          {primary ? "Use as post text" : "Use"}
        </button>
      </div>
      <p className="whitespace-pre-wrap text-sm">{text}</p>
      <p className="text-xs text-muted">
        {text.length.toLocaleString("en-US")}
        {platform && ` / ${CAPTION_LIMIT[platform].toLocaleString("en-US")}`} characters
      </p>
    </div>
  );
}
