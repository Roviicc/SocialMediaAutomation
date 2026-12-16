"use client";

import { useState } from "react";
import { savePost } from "@/app/actions";
import { CAPTION_LIMIT, type MediaItem, type Post } from "@/lib/types";
import { AiWriter } from "./AiWriter";
import { MediaUploader } from "./MediaUploader";
import { SubmitButton } from "./client";
import { Card, cx, inputClass, Label } from "./ui";

export function PostEditor({ post, aiEnabled }: { post?: Post; aiEnabled: boolean }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [media, setMedia] = useState<MediaItem[]>(post?.media ?? []);

  const limits = [
    { label: "Instagram", max: CAPTION_LIMIT.instagram },
    { label: "TikTok", max: CAPTION_LIMIT.tiktok },
    { label: "LinkedIn", max: CAPTION_LIMIT.linkedin },
  ];

  return (
    <Card>
      {/* The AI panel has its own form, so it sits outside the post form */}
      {aiEnabled && (
        <div className="mb-5">
          <AiWriter
            initialIdea={content}
            onUse={(r) => {
              setContent(r.content);
              if (r.title && !title) setTitle(r.title);
            }}
          />
        </div>
      )}
      <form action={savePost} className="space-y-5">
        {post && <input type="hidden" name="id" value={post.id} />}
        <input type="hidden" name="media" value={JSON.stringify(media)} />

        <div>
          <Label htmlFor="title">Title (only you see this)</Label>
          <input id="title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Summer sale announcement" className={inputClass} />
        </div>

        <div>
          <Label htmlFor="content">Post text</Label>
          <textarea
            id="content"
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={8}
            placeholder="Write your post…"
            className={inputClass}
          />
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="text-muted">{content.length} characters</span>
            {limits.map((l) => (
              <span key={l.label} className={cx(content.length > l.max ? "text-danger" : "text-subtle")}>
                {l.label} {content.length}/{l.max}
              </span>
            ))}
          </div>
        </div>

        <div>
          <Label>Images / video</Label>
          <MediaUploader value={media} onChange={setMedia} />
          <p className="mt-2 text-xs text-subtle">
            Instagram needs at least one image or video. TikTok needs exactly one video.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tags">Tags</Label>
            <input id="tags" name="tags" defaultValue={post?.tags.join(", ")} placeholder="promo, evergreen" className={inputClass} />
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" defaultValue={post?.status ?? "draft"} className={inputClass}>
              <option value="draft">Draft</option>
              <option value="ready">Ready</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <SubmitButton pendingText="Saving…">{post ? "Save changes" : "Save to bank"}</SubmitButton>
        </div>
      </form>
    </Card>
  );
}
