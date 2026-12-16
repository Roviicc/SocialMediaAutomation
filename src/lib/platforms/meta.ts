// Facebook Pages + Instagram (Business/Creator) through one Meta app, using Facebook Login.
import { appUrl, env, optionalEnv } from "../env";
import { api, form, sleep, PlatformError } from "./http";
import type { ConnectedAccount, PublishInput, PublishResult } from "./types";

export const GRAPH_VERSION = "v25.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

export const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "business_management",
  "instagram_basic",
  "instagram_content_publish",
];

const redirectUri = () => `${appUrl()}/api/connect/meta/callback`;

export function metaAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env("META_APP_ID"),
    redirect_uri: redirectUri(),
    state,
    response_type: "code",
  });
  // With "Facebook Login for Business" Meta uses a configuration id instead of a scope list.
  const configId = optionalEnv("META_CONFIG_ID");
  if (configId) params.set("config_id", configId);
  else params.set("scope", META_SCOPES.join(","));
  return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${params}`;
}

type PageRow = {
  id: string;
  name: string;
  access_token: string;
  picture?: { data?: { url?: string } };
  instagram_business_account?: { id: string; username?: string; name?: string; profile_picture_url?: string };
};

export async function metaCallback(code: string): Promise<ConnectedAccount[]> {
  const shortLived = await api<{ access_token: string }>(
    "meta",
    `${GRAPH}/oauth/access_token?${new URLSearchParams({
      client_id: env("META_APP_ID"),
      client_secret: env("META_APP_SECRET"),
      redirect_uri: redirectUri(),
      code,
    })}`,
  );
  // Exchange for a long-lived user token; Page tokens derived from it do not expire.
  const longLived = await api<{ access_token: string }>(
    "meta",
    `${GRAPH}/oauth/access_token?${new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: env("META_APP_ID"),
      client_secret: env("META_APP_SECRET"),
      fb_exchange_token: shortLived.access_token,
    })}`,
  );

  const listPages = async (fields: string): Promise<PageRow[]> => {
    const rows: PageRow[] = [];
    let next: string | undefined = `${GRAPH}/me/accounts?${new URLSearchParams({
      fields,
      limit: "100",
      access_token: longLived.access_token,
    })}`;
    while (next) {
      const page: { data: PageRow[]; paging?: { next?: string } } = await api("meta", next);
      rows.push(...page.data);
      next = page.paging?.next;
    }
    return rows;
  };

  const PAGE_FIELDS = "id,name,access_token,picture{url}";
  let pages: PageRow[];
  try {
    pages = await listPages(
      `${PAGE_FIELDS},instagram_business_account{id,username,name,profile_picture_url}`,
    );
  } catch (err) {
    // Without the Instagram permissions Meta can refuse the Instagram field: connect Pages only.
    if (!(err instanceof PlatformError)) throw err;
    pages = await listPages(PAGE_FIELDS);
  }

  if (pages.length === 0) {
    throw new PlatformError(
      "meta",
      "No Facebook Pages were shared with the app. Reconnect and select your Page (and its Instagram account).",
    );
  }

  const accounts: ConnectedAccount[] = [];
  for (const p of pages) {
    accounts.push({
      platform: "facebook",
      external_id: p.id,
      name: p.name,
      avatar_url: p.picture?.data?.url ?? null,
      access_token: p.access_token,
      refresh_token: null,
      expires_at: null,
      refresh_expires_at: null,
      meta: {},
    });
    const ig = p.instagram_business_account;
    if (ig) {
      accounts.push({
        platform: "instagram",
        external_id: ig.id,
        name: ig.username ? `@${ig.username}` : ig.name || "Instagram",
        avatar_url: ig.profile_picture_url ?? null,
        access_token: p.access_token,
        refresh_token: null,
        expires_at: null,
        refresh_expires_at: null,
        meta: { page_id: p.id, page_name: p.name },
      });
    }
  }
  return accounts;
}

// ---------- Facebook Page ----------

export async function publishFacebook(input: PublishInput): Promise<PublishResult> {
  const { externalId: pageId, accessToken, caption, media } = input;
  const video = media.find((m) => m.type === "video");

  if (video) {
    const res = await api<{ id: string }>(
      "facebook",
      `${GRAPH}/${pageId}/videos`,
      form({ file_url: video.url, description: caption, published: "true", access_token: accessToken }),
    );
    return { id: res.id, url: `https://www.facebook.com/${pageId}/videos/${res.id}` };
  }

  const attached: { media_fbid: string }[] = [];
  for (const img of media.filter((m) => m.type === "image")) {
    const photo = await api<{ id: string }>(
      "facebook",
      `${GRAPH}/${pageId}/photos`,
      form({ url: img.url, published: "false", access_token: accessToken }),
    );
    attached.push({ media_fbid: photo.id });
  }

  const body: Record<string, string> = { message: caption, access_token: accessToken };
  attached.forEach((a, i) => (body[`attached_media[${i}]`] = JSON.stringify(a)));
  const post = await api<{ id: string }>("facebook", `${GRAPH}/${pageId}/feed`, form(body));
  return { id: post.id, url: `https://www.facebook.com/${post.id}` };
}

// ---------- Instagram ----------

async function waitForContainer(containerId: string, accessToken: string) {
  // Videos can take a few minutes to process.
  for (let i = 0; i < 60; i++) {
    const s = await api<{ status_code?: string; status?: string }>(
      "instagram",
      `${GRAPH}/${containerId}?fields=status_code,status&access_token=${accessToken}`,
    );
    if (s.status_code === "FINISHED" || s.status_code === "PUBLISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") {
      throw new PlatformError("instagram", `Media processing failed: ${s.status ?? s.status_code}`);
    }
    await sleep(5000);
  }
  throw new PlatformError("instagram", "Media is still processing after 5 minutes.");
}

async function createContainer(igId: string, params: Record<string, string>, accessToken: string) {
  const res = await api<{ id: string }>(
    "instagram",
    `${GRAPH}/${igId}/media`,
    form({ ...params, access_token: accessToken }),
  );
  return res.id;
}

export async function publishInstagram(input: PublishInput): Promise<PublishResult> {
  const { externalId: igId, accessToken, caption, media } = input;
  let containerId: string;

  if (media.length === 1) {
    const m = media[0];
    containerId = await createContainer(
      igId,
      m.type === "video"
        ? { media_type: "REELS", video_url: m.url, caption }
        : { image_url: m.url, caption },
      accessToken,
    );
  } else {
    const children: string[] = [];
    for (const m of media) {
      children.push(
        await createContainer(
          igId,
          m.type === "video"
            ? { media_type: "VIDEO", video_url: m.url, is_carousel_item: "true" }
            : { image_url: m.url, is_carousel_item: "true" },
          accessToken,
        ),
      );
    }
    for (const c of children) await waitForContainer(c, accessToken);
    containerId = await createContainer(
      igId,
      { media_type: "CAROUSEL", children: children.join(","), caption },
      accessToken,
    );
  }

  await waitForContainer(containerId, accessToken);
  const published = await api<{ id: string }>(
    "instagram",
    `${GRAPH}/${igId}/media_publish`,
    form({ creation_id: containerId, access_token: accessToken }),
  );

  let url: string | null = null;
  try {
    const info = await api<{ permalink?: string }>(
      "instagram",
      `${GRAPH}/${published.id}?fields=permalink&access_token=${accessToken}`,
    );
    url = info.permalink ?? null;
  } catch {
    // The post is live; the link is a nice-to-have.
  }
  return { id: published.id, url };
}
