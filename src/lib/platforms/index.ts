import type { Platform } from "../types";
import { metaAuthUrl, metaCallback, publishFacebook, publishInstagram } from "./meta";
import { linkedinAuthUrl, linkedinCallback, linkedinRefresh, publishLinkedIn } from "./linkedin";
import { tiktokAuthUrl, tiktokCallback, tiktokRefresh, publishTikTok } from "./tiktok";
import type { ConnectedAccount, PublishInput, PublishResult, TokenRefresh } from "./types";

// "Providers" are the login flows. Meta's one login connects Facebook Pages and Instagram.
export type Provider = "meta" | "linkedin" | "tiktok";
export const PROVIDERS: Provider[] = ["meta", "linkedin", "tiktok"];

export const PROVIDER_LABEL: Record<Provider, string> = {
  meta: "Facebook + Instagram",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
};

export const PROVIDER_ENV: Record<Provider, string[]> = {
  meta: ["META_APP_ID", "META_APP_SECRET"],
  linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
};

export function isProvider(value: string): value is Provider {
  return (PROVIDERS as string[]).includes(value);
}

export function providerConfigured(p: Provider): boolean {
  return PROVIDER_ENV[p].every((name) => !!process.env[name]);
}

export function authUrl(p: Provider, state: string): string {
  switch (p) {
    case "meta":
      return metaAuthUrl(state);
    case "linkedin":
      return linkedinAuthUrl(state);
    case "tiktok":
      return tiktokAuthUrl(state);
  }
}

export function handleCallback(p: Provider, code: string): Promise<ConnectedAccount[]> {
  switch (p) {
    case "meta":
      return metaCallback(code);
    case "linkedin":
      return linkedinCallback(code);
    case "tiktok":
      return tiktokCallback(code);
  }
}

export function publishTo(platform: Platform, input: PublishInput): Promise<PublishResult> {
  switch (platform) {
    case "facebook":
      return publishFacebook(input);
    case "instagram":
      return publishInstagram(input);
    case "linkedin":
      return publishLinkedIn(input);
    case "tiktok":
      return publishTikTok(input);
  }
}

export function refreshToken(platform: Platform, refresh: string): Promise<TokenRefresh> | null {
  switch (platform) {
    case "linkedin":
      return linkedinRefresh(refresh);
    case "tiktok":
      return tiktokRefresh(refresh);
    default:
      return null; // Meta Page tokens don't expire
  }
}

export type { ConnectedAccount };
