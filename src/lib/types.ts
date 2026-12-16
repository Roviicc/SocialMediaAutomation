export type Platform = "facebook" | "instagram" | "linkedin" | "tiktok";

export const PLATFORMS: Platform[] = ["facebook", "instagram", "linkedin", "tiktok"];

export const PLATFORM_LABEL: Record<Platform, string> = {
  facebook: "Facebook Page",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
};

export type MediaItem = {
  url: string;
  path: string;
  type: "image" | "video";
  mime: string;
  size: number;
};

export type Account = {
  id: string;
  platform: Platform;
  external_id: string;
  name: string;
  avatar_url: string | null;
  access_token_enc: string;
  refresh_token_enc: string | null;
  expires_at: string | null;
  refresh_expires_at: string | null;
  meta: Record<string, unknown>;
  status: "active" | "expired" | "disabled";
  created_at: string;
};

export type PublicAccount = Omit<Account, "access_token_enc" | "refresh_token_enc">;

export const PUBLIC_ACCOUNT_COLUMNS =
  "id, platform, external_id, name, avatar_url, expires_at, refresh_expires_at, meta, status, created_at";

export type Post = {
  id: string;
  title: string;
  content: string;
  media: MediaItem[];
  tags: string[];
  status: "draft" | "ready" | "archived";
  created_at: string;
  updated_at: string;
};

export type ScheduleStatus =
  | "pending_approval"
  | "queued"
  | "publishing"
  | "published"
  | "failed"
  | "cancelled";

export type ScheduledPost = {
  id: string;
  post_id: string;
  account_id: string;
  caption: string | null;
  run_at: string;
  status: ScheduleStatus;
  attempts: number;
  last_error: string | null;
  platform_post_id: string | null;
  platform_url: string | null;
  published_at: string | null;
  created_by: "me" | "ai";
  ai_reason: string | null;
  created_at: string;
  updated_at: string;
};

// Caption length limits per platform
export const CAPTION_LIMIT: Record<Platform, number> = {
  facebook: 63206,
  instagram: 2200,
  linkedin: 3000,
  tiktok: 2200,
};

// What each platform needs to publish
export const EMPTY_POST_PROBLEM = "This post is empty. Write some text or add a photo, click Save, then schedule it.";

// Every platform refuses a post with no text and no media.
export function emptyProblem(text: string | null | undefined, media: MediaItem[]): string | null {
  return !(text ?? "").trim() && media.length === 0 ? EMPTY_POST_PROBLEM : null;
}

export function mediaProblem(platform: Platform, media: MediaItem[]): string | null {
  const videos = media.filter((m) => m.type === "video").length;
  const images = media.filter((m) => m.type === "image").length;
  switch (platform) {
    case "instagram":
      if (media.length === 0) return "Instagram needs at least one image or video.";
      if (media.length > 10) return "Instagram allows at most 10 items in a post.";
      return null;
    case "tiktok":
      if (videos !== 1 || images > 0) return "TikTok posts need exactly one video.";
      return null;
    case "facebook":
      if (videos > 1 || (videos === 1 && images > 0)) return "Facebook posts take one video, or images only.";
      return null;
    case "linkedin":
      if (videos > 1 || (videos === 1 && images > 0)) return "LinkedIn posts take one video, or images only.";
      if (images > 20) return "LinkedIn allows at most 20 images.";
      return null;
  }
}
