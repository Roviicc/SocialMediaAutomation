import "server-only";
import { db } from "./db";
import { decrypt, encrypt } from "./crypto";
import { refreshToken } from "./platforms";
import type { ConnectedAccount } from "./platforms";
import type { Account } from "./types";

export async function saveConnectedAccounts(accounts: ConnectedAccount[]): Promise<number> {
  const rows = accounts.map((a) => ({
    platform: a.platform,
    external_id: a.external_id,
    name: a.name,
    avatar_url: a.avatar_url,
    access_token_enc: encrypt(a.access_token),
    refresh_token_enc: a.refresh_token ? encrypt(a.refresh_token) : null,
    expires_at: a.expires_at?.toISOString() ?? null,
    refresh_expires_at: a.refresh_expires_at?.toISOString() ?? null,
    meta: a.meta,
    status: "active",
  }));
  const { error } = await db().from("accounts").upsert(rows, { onConflict: "platform,external_id" });
  if (error) throw new Error(error.message);
  return rows.length;
}

const SOON_MS = 10 * 60 * 1000;

// Returns a working access token, refreshing it first when it is about to expire.
export async function getAccessToken(account: Account): Promise<string> {
  const expiresAt = account.expires_at ? new Date(account.expires_at).getTime() : null;
  if (expiresAt === null || expiresAt - Date.now() > SOON_MS) {
    return decrypt(account.access_token_enc);
  }

  const refresh = account.refresh_token_enc ? decrypt(account.refresh_token_enc) : null;
  const pending = refresh ? refreshToken(account.platform, refresh) : null;
  if (!pending) {
    await db().from("accounts").update({ status: "expired" }).eq("id", account.id);
    throw new Error(`The ${account.platform} connection "${account.name}" expired. Reconnect it on the Accounts page.`);
  }

  try {
    const t = await pending;
    await db()
      .from("accounts")
      .update({
        access_token_enc: encrypt(t.access_token),
        refresh_token_enc: t.refresh_token ? encrypt(t.refresh_token) : account.refresh_token_enc,
        expires_at: t.expires_at?.toISOString() ?? null,
        refresh_expires_at: t.refresh_expires_at?.toISOString() ?? account.refresh_expires_at,
        status: "active",
      })
      .eq("id", account.id);
    return t.access_token;
  } catch (e) {
    await db().from("accounts").update({ status: "expired" }).eq("id", account.id);
    throw new Error(
      `Could not refresh the ${account.platform} connection "${account.name}" (${(e as Error).message}). Reconnect it on the Accounts page.`,
    );
  }
}
