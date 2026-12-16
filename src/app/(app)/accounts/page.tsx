import { disconnectAccount, toggleAccount } from "@/app/actions";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { AccountLabel, Alert, buttonClass, Card, PageHeader, PlatformIcon, StatusBadge } from "@/components/ui";
import { optionalEnv } from "@/lib/env";
import { PROVIDER_ENV, PROVIDER_LABEL, PROVIDERS, providerConfigured, type Provider } from "@/lib/platforms";
import { listAccounts } from "@/lib/queries";
import { PLATFORM_LABEL, type Platform } from "@/lib/types";

const PROVIDER_PLATFORMS: Record<Provider, Platform[]> = {
  meta: ["facebook", "instagram"],
  linkedin: ["linkedin"],
  tiktok: ["tiktok"],
};

const PROVIDER_NOTE: Record<Provider, string> = {
  meta: "Connects your Facebook Pages and the Instagram Business/Creator accounts linked to them.",
  linkedin: "Posts to your personal profile. LinkedIn logins last about 60 days, then reconnect.",
  tiktok: "Videos only. Until TikTok audits your app, posts are private (SELF_ONLY).",
};

function expiryText(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const days = Math.round((new Date(expiresAt).getTime() - Date.now()) / 86400000);
  if (days < 0) return "Login expired";
  if (days <= 14) return `Login expires in ${days} day${days === 1 ? "" : "s"}`;
  return null;
}

export default async function AccountsPage({ searchParams }: PageProps<"/accounts">) {
  const { connected, error } = await searchParams;
  const accounts = await listAccounts();
  const appUrl = optionalEnv("APP_URL", "https://YOUR_DOMAIN").replace(/\/+$/, "");

  return (
    <>
      <PageHeader title="Accounts" description="Connect the social accounts you want to publish to." />
      {connected && (
        <div className="mb-4">
          <Alert tone="success">Connected {connected} account(s).</Alert>
        </div>
      )}
      {typeof error === "string" && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <div className="mb-8 grid gap-3 md:grid-cols-3">
        {PROVIDERS.map((p) => {
          const configured = providerConfigured(p);
          const has = accounts.some((a) => PROVIDER_PLATFORMS[p].includes(a.platform));
          return (
            <Card key={p} className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                {PROVIDER_PLATFORMS[p].map((pl) => (
                  <PlatformIcon key={pl} platform={pl} size={24} />
                ))}
                <p className="font-medium">{PROVIDER_LABEL[p]}</p>
              </div>
              <p className="flex-1 text-sm text-muted">{PROVIDER_NOTE[p]}</p>
              {configured ? (
                <a href={`/api/connect/${p}`} className={buttonClass(has ? "secondary" : "primary")}>
                  {has ? "Reconnect / add more" : "Connect"}
                </a>
              ) : (
                <p className="rounded-md bg-surface-muted p-2 text-xs text-muted">
                  Not configured. Add {PROVIDER_ENV[p].join(" and ")} to your environment variables.
                </p>
              )}
              <p className="break-all text-[11px] text-subtle">
                Redirect URI: {appUrl}/api/connect/{p}/callback
              </p>
            </Card>
          );
        })}
      </div>

      <h2 className="mb-3 font-semibold">Connected accounts</h2>
      {accounts.length === 0 ? (
        <p className="text-sm text-muted">No accounts yet.</p>
      ) : (
        <Card className="!p-0">
          <ul className="divide-y divide-border">
            {accounts.map((a) => {
              const expiry = expiryText(a.expires_at);
              return (
                <li key={a.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <AccountLabel platform={a.platform} name={a.name} avatar={a.avatar_url} />
                    <p className="mt-1 text-xs text-subtle">
                      {PLATFORM_LABEL[a.platform]}
                      {typeof a.meta?.page_name === "string" && ` · via ${a.meta.page_name}`}
                      {expiry && <span className="ml-2 text-warning">{expiry}</span>}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                  <div className="flex gap-2">
                    <form action={toggleAccount}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="enable" value={a.status === "disabled" ? "1" : "0"} />
                      <SubmitButton variant="secondary" size="sm">
                        {a.status === "disabled" ? "Enable" : "Disable"}
                      </SubmitButton>
                    </form>
                    <form action={disconnectAccount}>
                      <input type="hidden" name="id" value={a.id} />
                      <ConfirmButton message={`Disconnect ${a.name}? Its scheduled posts will be deleted.`}>
                        Disconnect
                      </ConfirmButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
