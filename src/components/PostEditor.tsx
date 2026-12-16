"use client";

import { useState, type ReactNode } from "react";
import { savePost } from "@/app/actions";
import { CAPTION_LIMIT, type MediaItem, type Platform, type Post } from "@/lib/types";
import { AiWriter } from "./AiWriter";
import { MediaUploader } from "./MediaUploader";
import { Card, cx, Helper, inputClass, Label, PlatformIcon, POST_FORM_ID, Select, textareaClass } from "./ui";

const LIMIT_PLATFORMS: Platform[] = ["instagram", "linkedin", "tiktok"];

// The post form (Post + Media cards), the "Write with AI" column and an optional
// schedule slot. The AI panel and the schedule panel have their own forms, so they
// sit next to the post form, never inside it. Submit with a button that has
// form={POST_FORM_ID} (see the page header).
export function PostEditor({ post, aiEnabled, schedule }: { post?: Post; aiEnabled: boolean; schedule?: ReactNode }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [media, setMedia] = useState<MediaItem[]>(post?.media ?? []);

  return (
    <div className={cx("grid items-start gap-5 lg:gap-6", aiEnabled && "lg:grid-cols-[minmax(0,1fr)_400px]")}>
      <form id={POST_FORM_ID} action={savePost} className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1 lg:gap-6">
        {post && <input type="hidden" name="id" value={post.id} />}
        <input type="hidden" name="media" value={JSON.stringify(media)} />

        <Card title="Post">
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
              {LIMIT_PLATFORMS.map((p) => {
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

      {aiEnabled && (
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <AiWriter
            initialIdea={content}
            onUse={(r) => {
              setContent(r.content);
              if (r.title && !title) setTitle(r.title);
            }}
          />
        </div>
      )}

      {schedule && <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-2 lg:gap-6">{schedule}</div>}
    </div>
  );
}
