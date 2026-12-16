import type { MediaItem, Platform } from "../types";

// What a successful connect returns: one or more accounts to save
export type ConnectedAccount = {
  platform: Platform;
  external_id: string;
  name: string;
  avatar_url: string | null;
  access_token: string;
  refresh_token: string | null;
  expires_at: Date | null;
  refresh_expires_at: Date | null;
  meta: Record<string, unknown>;
};

export type PublishInput = {
  externalId: string;
  accessToken: string;
  caption: string;
  media: MediaItem[];
  meta: Record<string, unknown>;
};

export type PublishResult = { id: string; url: string | null };

export type TokenRefresh = {
  access_token: string;
  refresh_token: string | null;
  expires_at: Date | null;
  refresh_expires_at: Date | null;
};
