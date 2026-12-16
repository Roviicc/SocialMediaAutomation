"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import type { MediaItem } from "@/lib/types";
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
    <div>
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
          "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center text-sm",
          dragging ? "border-primary bg-primary-soft" : "border-border-strong bg-surface-muted",
        )}
      >
        <p className="text-muted">{busy ?? "Drag images or a video here"}</p>
        <button type="button" disabled={!!busy} onClick={() => input.current?.click()} className={buttonClass("secondary", "sm")}>
          Choose files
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
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {value.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((m, i) => (
            <div key={m.path} className="group relative overflow-hidden rounded-md border border-border bg-surface-muted">
              {m.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="aspect-square w-full object-cover" />
              ) : (
                <video src={m.url} className="aspect-square w-full bg-black object-cover" muted preload="metadata" />
              )}
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-[10px] text-white">
                {m.type === "video" ? "Video" : i + 1}
              </span>
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                <button type="button" onClick={() => move(i, -1)} className="px-1 text-xs text-white" aria-label="Move left">
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  className="px-1 text-xs text-white"
                >
                  Remove
                </button>
                <button type="button" onClick={() => move(i, 1)} className="px-1 text-xs text-white" aria-label="Move right">
                  →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
