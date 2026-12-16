"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import type { MediaItem } from "@/lib/types";
import { Icon } from "./icons";
import { buttonClass, cx } from "./ui";

const supabase = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

export function MediaUploader({ value, onChange }: { value: MediaItem[]; onChange: (m: MediaItem[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function upload(files: FileList | File[]) {
    setError(null);
    const added: MediaItem[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        setError(`${file.name}: only images and videos are supported.`);
        continue;
      }
      setBusy(`Uploading ${file.name}…`);
      try {
        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, type: file.type }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        const { error: upErr } = await supabase()
          .storage.from("media")
          .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type });
        if (upErr) throw new Error(upErr.message);
        added.push({
          url: data.publicUrl,
          path: data.path,
          type: file.type.startsWith("video/") ? "video" : "image",
          mime: file.type,
          size: file.size,
        });
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      }
    }
    setBusy(null);
    if (added.length) onChange([...value, ...added]);
  }

  function move(i: number, dir: -1 | 1) {
    const next = [...value];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
        className={cx(
          "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center lg:py-8",
          dragging ? "border-primary bg-primary-soft" : "border-border-strong bg-surface-muted",
        )}
      >
        <span className="mb-1 flex size-10 items-center justify-center rounded-full bg-surface text-text shadow-sm">
          <Icon name="upload" size={20} />
        </span>
        <p className="text-sm font-semibold" aria-live="polite">
          {busy ?? (
            <>
              <span className="hidden lg:inline">Drag &amp; drop images or videos here</span>
              <span className="lg:hidden">Add photos or videos</span>
            </>
          )}
        </p>
        <p className="text-xs text-muted">Images, or one video for TikTok</p>
        <button type="button" disabled={!!busy} onClick={() => input.current?.click()} className={buttonClass("secondary", "sm")}>
          Browse files
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {value.map((m, i) => (
            <li
              key={m.path}
              className={cx(
                "group relative size-24 overflow-hidden rounded-md",
                m.type === "video" ? "bg-info-soft" : "bg-primary-soft",
              )}
            >
              {m.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="size-full object-cover" />
              ) : (
                <>
                  <video src={m.url} className="size-full object-cover" muted preload="metadata" />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-info">
                    <Icon name="play" size={24} />
                  </span>
                </>
              )}
              <span className="absolute bottom-1.5 left-1.5 rounded-sm bg-text px-1 text-xs font-medium text-primary-fg">
                {m.type === "video" ? "Video" : i + 1}
              </span>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-text text-primary-fg focus-visible:outline-2 focus-visible:outline-primary"
                aria-label={`Remove file ${i + 1}`}
              >
                <Icon name="x" size={14} />
              </button>
              <div className="absolute bottom-1 right-1 flex gap-0.5 opacity-100 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  className="flex size-6 items-center justify-center rounded-full bg-surface text-text shadow-sm"
                  aria-label="Move left"
                >
                  <Icon name="chevron-left" size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  className="flex size-6 items-center justify-center rounded-full bg-surface text-text shadow-sm"
                  aria-label="Move right"
                >
                  <Icon name="chevron-right" size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
