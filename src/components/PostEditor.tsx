"use client";

import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { savePost } from "@/app/actions";
import { CAPTION_LIMIT, PLATFORM_LABEL, PLATFORMS, type MediaItem, type Platform, type Post, type PublicAccount } from "@/lib/types";
import { AiWriter } from "./AiWriter";
import { Icon } from "./icons";
import { MediaUploader } from "./MediaUploader";
import { PostPreview } from "./PostPreview";
import {
  Card,
  cx,
  Helper,
  inputClass,
  Label,
  PlatformChipContent,
  platformChipClass,
  PlatformIcon,
  POST_FORM_ID,
  segmentClass,
  Select,
  textareaClass,
} from "./ui";

// What's on screen in the editor (including unsaved changes), for the schedule panel
type Draft = { title: string; content: string; media: MediaItem[] };
const DraftContext = createContext<Draft | null>(null);
export function useEditorDraft() {
  return useContext(DraftContext);
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cx("grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-surface-muted p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(segmentClass(value === o.value), "gap-1.5")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Live preview with a picker for which connected account to preview as
function PreviewPanel({ accounts, content, media }: { accounts: PublicAccount[]; content: string; media: MediaItem[] }) {
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [platformOnly, setPlatformOnly] = useState<Platform>("facebook");
  const account = accounts.find((a) => a.id === accountId) ?? accounts[0];
  const connected = new Set(accounts.map((a) => a.platform));
  const platform = account?.platform ?? platformOnly;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {accounts.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === account?.id}
            onClick={() => setAccountId(a.id)}
            className={platformChipClass(a.id === account?.id)}
          >
            <PlatformChipContent platform={a.platform} name={a.name} avatar={a.avatar_url} selected={a.id === account?.id} />
          </button>
        ))}
        {PLATFORMS.filter((p) => !connected.has(p)).map((p) =>
          accounts.length ? (
            <Link
              key={p}
              href="/accounts"
              className="inline-flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 text-sm font-medium text-muted opacity-70 transition-opacity hover:opacity-100"
              title={`Connect ${PLATFORM_LABEL[p]}`}
            >
              <PlatformIcon platform={p} size={20} />
              Connect
            </Link>
          ) : (
            <button
              key={p}
              type="button"
              aria-pressed={platformOnly === p}
              onClick={() => setPlatformOnly(p)}
              className={platformChipClass(platformOnly === p)}
            >
              <PlatformIcon platform={p} size={20} />
              {PLATFORM_LABEL[p]}
            </button>
          ),
        )}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <span className="size-1.5 rounded-full bg-success" aria-hidden />
        Updates as you type · includes unsaved changes
      </p>
      <PostPreview
        platform={platform}
        name={account?.name ?? "Your account"}
        avatar={account?.avatar_url}
        content={content}
        media={media}
      />
    </div>
  );
}

// The post form (Post + Media cards), the "Write with AI" column and an optional
// schedule slot. The AI panel and the schedule panel have their own forms, so they
// sit next to the post form, never inside it. Submit with a button that has
// form={POST_FORM_ID} (see the page header).
export function PostEditor({
  post,
  aiEnabled,
  accounts = [],
  schedule,
}: {
  post?: Post;
  aiEnabled: boolean;
  // Active accounts (preview + character limits)
  accounts?: PublicAccount[];
  schedule?: ReactNode;
}) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [media, setMedia] = useState<MediaItem[]>(post?.media ?? []);
  // Phone: Write | Preview inside the Post card. Desktop: Preview | Write with AI in the side column.
  const [mobileTab, setMobileTab] = useState<"write" | "preview">("write");
  const [sideTab, setSideTab] = useState<"preview" | "ai">("preview");
  const connected = [...new Set(accounts.map((a) => a.platform))];
  const limitPlatforms: Platform[] = connected.length ? connected : PLATFORMS;
  const preview = <PreviewPanel accounts={accounts} content={content} media={media} />;

  return (
    <DraftContext.Provider value={{ title, content, media }}>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6">
        <form id={POST_FORM_ID} action={savePost} className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1 lg:gap-6">
          {post && <input type="hidden" name="id" value={post.id} />}
          <input type="hidden" name="media" value={JSON.stringify(media)} />

          <Card
            title="Post"
            action={
              <Segmented
                label="Post view"
                className="w-full lg:hidden"
                value={mobileTab}
                onChange={setMobileTab}
                options={[
                  { value: "write", label: "Write" },
                  { value: "preview", label: "Preview" },
                ]}
              />
            }
          >
            {mobileTab === "preview" && <div className="lg:hidden">{preview}</div>}
            <div className={cx("flex flex-col gap-4", mobileTab === "preview" && "max-lg:hidden")}>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <input
                    id="title"
                    name="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Summer sale announcement"
                    className={inputClass}
                    aria-describedby="title-help"
                  />
                  <p id="title-help" className="mt-1 text-xs text-muted">
                    Only you see this.
                  </p>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select id="status" name="status" defaultValue={post?.status ?? "draft"}>
                    <option value="draft">Draft</option>
                    <option value="ready">Ready</option>
                    <option value="archived">Archived</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="content">Content</Label>
                <textarea
                  id="content"
                  name="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                  placeholder="Write your post…"
                  className={textareaClass}
                />
                <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
                  {limitPlatforms.map((p) => {
                    const max = CAPTION_LIMIT[p];
                    const over = content.length > max;
                    return (
                      <span
                        key={p}
                        className={cx(
                          "inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-2 text-xs font-medium",
                          over ? "border-danger bg-danger-soft text-danger" : "border-border text-muted",
                        )}
                      >
                        <PlatformIcon platform={p} size={14} />
                        {content.length.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label htmlFor="tags">Tags</Label>
                <input id="tags" name="tags" defaultValue={post?.tags.join(", ")} placeholder="promo, evergreen" className={inputClass} />
                <Helper>Separate tags with commas.</Helper>
              </div>
              {mobileTab === "write" && (
                <button
                  type="button"
                  onClick={() => setMobileTab("preview")}
                  className="flex items-center gap-2 text-left text-xs text-muted lg:hidden"
                >
                  <Icon name="info" size={14} />
                  Tap Preview to see the post — it updates as you type.
                </button>
              )}
            </div>
          </Card>

          <Card
            title="Media"
            action={
              <span className="text-sm text-muted">
                {media.length} file{media.length === 1 ? "" : "s"}
              </span>
            }
          >
            <MediaUploader value={media} onChange={setMedia} />
            <p className="text-xs text-muted">Instagram needs at least one image or video. TikTok needs exactly one video.</p>
          </Card>
        </form>

        <div
          className={cx(
            "flex min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start",
            !aiEnabled && "max-lg:hidden",
          )}
        >
          {aiEnabled && (
            <Segmented
              label="Side panel"
              className="max-lg:hidden"
              value={sideTab}
              onChange={setSideTab}
              options={[
                { value: "preview", label: "Preview" },
                {
                  value: "ai",
                  label: (
                    <>
                      <Icon name="sparkles" size={16} />
                      Write with AI
                    </>
                  ),
                },
              ]}
            />
          )}
          {(sideTab === "preview" || !aiEnabled) && (
            <Card title="Preview" className="max-lg:hidden">
              {preview}
            </Card>
          )}
          {aiEnabled && (
            <div className={cx(sideTab !== "ai" && "lg:hidden")}>
              <AiWriter
                connected={connected}
                initialIdea={content}
                onUse={(r) => {
                  setContent(r.content);
                  if (r.title && !title) setTitle(r.title);
                }}
              />
            </div>
          )}
        </div>

        {schedule && <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-2 lg:gap-6">{schedule}</div>}
      </div>
    </DraftContext.Provider>
  );
}
