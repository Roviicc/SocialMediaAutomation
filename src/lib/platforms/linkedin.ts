// LinkedIn personal profile posting ("Share on LinkedIn" + "Sign In with LinkedIn using OpenID Connect").
import { appUrl, env } from "../env";
import { api, download, form, json, sleep, PlatformError } from "./http";
import type { ConnectedAccount, PublishInput, PublishResult, TokenRefresh } from "./types";

export const LINKEDIN_VERSION = "202611"; // LinkedIn-Version header (YYYYMM)
export const LINKEDIN_SCOPES = ["openid", "profile", "email", "w_member_social"];

const redirectUri = () => `${appUrl()}/api/connect/linkedin/callback`;

const restHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  "LinkedIn-Version": LINKEDIN_VERSION,
  "X-Restli-Protocol-Version": "2.0.0",
});

export function linkedinAuthUrl(state: string): string {
  return `https://www.linkedin.com/oauth/v2/authorization?${new URLSearchParams({
    response_type: "code",
    client_id: env("LINKEDIN_CLIENT_ID"),
    redirect_uri: redirectUri(),
    state,
    scope: LINKEDIN_SCOPES.join(" "),
  })}`;
}

type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
};

function toRefresh(t: TokenResponse): TokenRefresh {
  return {
    access_token: t.access_token,
    refresh_token: t.refresh_token ?? null,
    expires_at: new Date(Date.now() + t.expires_in * 1000),
    refresh_expires_at: t.refresh_token_expires_in
      ? new Date(Date.now() + t.refresh_token_expires_in * 1000)
      : null,
  };
}

export async function linkedinCallback(code: string): Promise<ConnectedAccount[]> {
  const token = await api<TokenResponse>(
    "linkedin",
    "https://www.linkedin.com/oauth/v2/accessToken",
    form({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(),
      client_id: env("LINKEDIN_CLIENT_ID"),
      client_secret: env("LINKEDIN_CLIENT_SECRET"),
    }),
  );
  const me = await api<{ sub: string; name?: string; picture?: string }>(
    "linkedin",
    "https://api.linkedin.com/v2/userinfo",
    { headers: { Authorization: `Bearer ${token.access_token}` } },
  );
  const t = toRefresh(token);
  return [
    {
      platform: "linkedin",
      external_id: me.sub,
      name: me.name || "LinkedIn",
      avatar_url: me.picture ?? null,
      ...t,
      meta: {},
    },
  ];
}

// Most apps get no refresh token from LinkedIn; then the owner reconnects every ~60 days.
export async function linkedinRefresh(refreshToken: string): Promise<TokenRefresh> {
  const token = await api<TokenResponse>(
    "linkedin",
    "https://www.linkedin.com/oauth/v2/accessToken",
    form({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: env("LINKEDIN_CLIENT_ID"),
      client_secret: env("LINKEDIN_CLIENT_SECRET"),
    }),
  );
  return toRefresh(token);
}

// LinkedIn "little text" format: reserved characters must be escaped or text gets cut.
export function escapeLinkedIn(text: string): string {
  return text.replace(/[\\|{}@[\]()<>#*_~]/g, (c) => `\\${c}`);
}

async function uploadImage(owner: string, token: string, url: string): Promise<string> {
  const init = await api<{ value: { uploadUrl: string; image: string } }>(
    "linkedin",
    "https://api.linkedin.com/rest/images?action=initializeUpload",
    json({ initializeUploadRequest: { owner } }, restHeaders(token)),
  );
  const bytes = await download(url);
  const put = await fetch(init.value.uploadUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: new Uint8Array(bytes),
  });
  if (!put.ok) throw new PlatformError("linkedin", `Image upload failed (${put.status})`);
  return init.value.image;
}

async function uploadVideo(owner: string, token: string, url: string): Promise<string> {
  const bytes = await download(url);
  const init = await api<{
    value: {
      video: string;
      uploadToken?: string;
      uploadInstructions: { uploadUrl: string; firstByte: number; lastByte: number }[];
    };
  }>(
    "linkedin",
    "https://api.linkedin.com/rest/videos?action=initializeUpload",
    json(
      {
        initializeUploadRequest: {
          owner,
          fileSizeBytes: bytes.length,
          uploadCaptions: false,
          uploadThumbnail: false,
        },
      },
      restHeaders(token),
    ),
  );

  const etags: string[] = [];
  for (const part of init.value.uploadInstructions) {
    const res = await fetch(part.uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
      body: new Uint8Array(bytes.subarray(part.firstByte, part.lastByte + 1)),
    });
    if (!res.ok) throw new PlatformError("linkedin", `Video upload failed (${res.status})`);
    etags.push(res.headers.get("etag") ?? "");
  }

  await api(
    "linkedin",
    "https://api.linkedin.com/rest/videos?action=finalizeUpload",
    json(
      {
        finalizeUploadRequest: {
          video: init.value.video,
          uploadToken: init.value.uploadToken ?? "",
          uploadedPartIds: etags,
        },
      },
      restHeaders(token),
    ),
  );

  // Wait until LinkedIn has processed the video
  for (let i = 0; i < 60; i++) {
    const v = await api<{ status?: string }>(
      "linkedin",
      `https://api.linkedin.com/rest/videos/${encodeURIComponent(init.value.video)}`,
      { headers: restHeaders(token) },
    );
    if (v.status === "AVAILABLE") return init.value.video;
    if (v.status === "PROCESSING_FAILED") throw new PlatformError("linkedin", "Video processing failed.");
    await sleep(5000);
  }
  throw new PlatformError("linkedin", "Video is still processing after 5 minutes.");
}

export async function publishLinkedIn(input: PublishInput): Promise<PublishResult> {
  const { externalId, accessToken, caption, media } = input;
  const owner = `urn:li:person:${externalId}`;

  const ids: string[] = [];
  const video = media.find((m) => m.type === "video");
  if (video) {
    ids.push(await uploadVideo(owner, accessToken, video.url));
  } else {
    for (const img of media.filter((m) => m.type === "image")) {
      ids.push(await uploadImage(owner, accessToken, img.url));
    }
    // Personal tokens can't poll image status; give LinkedIn a moment to process.
    if (ids.length) await sleep(5000);
  }

  const content =
    ids.length === 0
      ? {}
      : ids.length === 1
        ? { content: { media: { id: ids[0] } } }
        : { content: { multiImage: { images: ids.map((id) => ({ id })) } } };

  const res = await fetch("https://api.linkedin.com/rest/posts", {
    ...json(
      {
        author: owner,
        commentary: escapeLinkedIn(caption),
        visibility: "PUBLIC",
        distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
        ...content,
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false,
      },
      restHeaders(accessToken),
    ),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new PlatformError("linkedin", `Post failed (${res.status}): ${(await res.text()).slice(0, 400)}`, res.status);
  }
  const urn = res.headers.get("x-restli-id") ?? "";
  return { id: urn, url: urn ? `https://www.linkedin.com/feed/update/${urn}/` : null };
}
