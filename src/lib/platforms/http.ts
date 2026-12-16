export class PlatformError extends Error {
  constructor(
    public platform: string,
    message: string,
    public status?: number,
  ) {
    super(`${platform}: ${message}`);
  }
}

// fetch + JSON with readable errors from the platform
export async function api<T = unknown>(platform: string, url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store" });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    throw new PlatformError(platform, describeError(body) || `HTTP ${res.status}`, res.status);
  }
  // TikTok returns 200 with error.code != "ok"
  const err = (body as { error?: { code?: string; message?: string } } | null)?.error;
  if (err && typeof err === "object" && err.code && err.code !== "ok") {
    throw new PlatformError(platform, `${err.code}: ${err.message ?? ""}`.trim(), res.status);
  }
  return body as T;
}

function describeError(body: unknown): string | null {
  if (!body) return null;
  if (typeof body === "string") return body.slice(0, 500);
  const b = body as Record<string, unknown>;
  const e = b.error as Record<string, unknown> | string | undefined;
  if (typeof e === "string") return `${e}${b.error_description ? `: ${b.error_description}` : ""}`;
  if (e && typeof e === "object") {
    const msg = (e.error_user_msg || e.message || e.code) as string | undefined;
    if (msg) return String(msg);
  }
  if (b.message) return String(b.message);
  return JSON.stringify(body).slice(0, 500);
}

export function form(data: Record<string, string>): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(data).toString(),
  };
}

export function json(data: unknown, headers: Record<string, string> = {}): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(data),
  };
}

export async function download(url: string): Promise<Buffer> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not download media (${res.status}): ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
