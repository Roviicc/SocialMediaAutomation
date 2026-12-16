// TikTok: Login Kit + Content Posting API. Videos only.
import { appUrl, env, optionalEnv } from "../env";
import { api, download, form, json, sleep, PlatformError } from "./http";
import type { ConnectedAccount, PublishInput, PublishResult, TokenRefresh } from "./types";

export const TIKTOK_SCOPES = ["user.info.basic", "video.publish", "video.upload"];
const API = "https://open.tiktokapis.com/v2";

const redirectUri = () => `${appUrl()}/api/connect/tiktok/callback`;

export function tiktokAuthUrl(state: string): string {
  return `https://www.tiktok.com/v2/auth/authorize/?${new URLSearchParams({
    client_key: env("TIKTOK_CLIENT_KEY"),
    scope: TIKTOK_SCOPES.join(","),
    response_type: "code",
    redirect_uri: redirectUri(),
    state,
  })}`;
}

type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
  open_id: string;
};

function toRefresh(t: TokenResponse): TokenRefresh {
  return {
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expires_at: new Date(Date.now() + t.expires_in * 1000),
    refresh_expires_at: new Date(Date.now() + t.refresh_expires_in * 1000),
  };
}

export async function tiktokCallback(code: string): Promise<ConnectedAccount[]> {
  const token = await api<TokenResponse>(
    "tiktok",
    `${API}/oauth/token/`,
    form({
      client_key: env("TIKTOK_CLIENT_KEY"),
      client_secret: env("TIKTOK_CLIENT_SECRET"),
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(),
    }),
  );
  const info = await api<{ data: { user: { open_id: string; display_name?: string; avatar_url?: string } } }>(
    "tiktok",
    `${API}/user/info/?fields=open_id,display_name,avatar_url`,
    { headers: { Authorization: `Bearer ${token.access_token}` } },
  );
  const user = info.data.user;
  return [
    {
      platform: "tiktok",
      external_id: user.open_id || token.open_id,
      name: user.display_name || "TikTok",
      avatar_url: user.avatar_url ?? null,
      ...toRefresh(token),
      meta: {},
    },
  ];
}

export async function tiktokRefresh(refreshToken: string): Promise<TokenRefresh> {
  const token = await api<TokenResponse>(
    "tiktok",
    `${API}/oauth/token/`,
    form({
      client_key: env("TIKTOK_CLIENT_KEY"),
      client_secret: env("TIKTOK_CLIENT_SECRET"),
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  );
  return toRefresh(token);
}

// TikTok chunks: 5-64 MB each; a file up to 64 MB goes in one chunk.
function chunkPlan(size: number) {
  const MAX_SINGLE = 64 * 1024 * 1024;
  const CHUNK = 10 * 1024 * 1024;
  if (size <= MAX_SINGLE) return { chunkSize: size, count: 1 };
  return { chunkSize: CHUNK, count: Math.floor(size / CHUNK) };
}

export async function publishTikTok(input: PublishInput): Promise<PublishResult> {
  const { accessToken, caption, media } = input;
  const video = media.find((m) => m.type === "video");
  if (!video) throw new PlatformError("tiktok", "TikTok posts need a video.");

  const bytes = await download(video.url);
  const { chunkSize, count } = chunkPlan(bytes.length);
  const source_info = {
    source: "FILE_UPLOAD",
    video_size: bytes.length,
    chunk_size: chunkSize,
    total_chunk_count: count,
  };

  const mode = optionalEnv("TIKTOK_POST_MODE", "DIRECT_POST").toUpperCase();
  const auth = { Authorization: `Bearer ${accessToken}` };
  const init =
    mode === "INBOX"
      ? await api<{ data: { publish_id: string; upload_url: string } }>(
          "tiktok",
          `${API}/post/publish/inbox/video/init/`,
          json({ source_info }, auth),
        )
      : await api<{ data: { publish_id: string; upload_url: string } }>(
          "tiktok",
          `${API}/post/publish/video/init/`,
          json(
            {
              post_info: {
                title: caption.slice(0, 2200),
                privacy_level: optionalEnv("TIKTOK_PRIVACY_LEVEL", "SELF_ONLY"),
                disable_duet: false,
                disable_comment: false,
                disable_stitch: false,
              },
              source_info,
            },
            auth,
          ),
        );

  for (let i = 0; i < count; i++) {
    const start = i * chunkSize;
    const end = i === count - 1 ? bytes.length - 1 : start + chunkSize - 1;
    const res = await fetch(init.data.upload_url, {
      method: "PUT",
      headers: {
        "Content-Type": video.mime || "video/mp4",
        "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
      },
      body: new Uint8Array(bytes.subarray(start, end + 1)),
    });
    if (!res.ok) throw new PlatformError("tiktok", `Video upload failed (${res.status})`);
  }

  const publishId = init.data.publish_id;
  for (let i = 0; i < 60; i++) {
    const s = await api<{
      data: { status: string; fail_reason?: string; publicaly_available_post_id?: (string | number)[] };
    }>("tiktok", `${API}/post/publish/status/fetch/`, json({ publish_id: publishId }, auth));
    const { status, fail_reason } = s.data;
    if (status === "FAILED") throw new PlatformError("tiktok", `Publishing failed: ${fail_reason ?? "unknown"}`);
    if (status === "PUBLISH_COMPLETE" || status === "SEND_TO_USER_INBOX") {
      const postId = s.data.publicaly_available_post_id?.[0];
      return { id: postId ? String(postId) : publishId, url: null };
    }
    await sleep(5000);
  }
  // Uploaded but TikTok is still processing; it will finish on TikTok's side.
  return { id: publishId, url: null };
}
