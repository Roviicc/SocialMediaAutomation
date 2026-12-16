import { disconnectAccount, toggleAccount } from "@/app/actions";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { Alert, Avatar, ButtonIcon, buttonClass, Card, cx, PageHeader, PlatformIcon, StatusBadge } from "@/components/ui";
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

function daysLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  return Math.round((new Date(expiresAt).getTime() - Date.now()) / 86400000);
}

function expiryText(expiresAt: string | null): string | null {
  const days = daysLeft(expiresAt);
  if (days === null) return null;
  if (days < 0) return "Login expired";
  if (days <= 14) return `Login expires in ${days} day${days === 1 ? "" : "s"}`;
  return null;
}

const PROVIDER_OF: Record<Platform, Provider> = { facebook: "meta", instagram: "meta", linkedin: "linkedin", tiktok: "tiktok" };

export default async function AccountsPage({ searchParams }: PageProps<"/accounts">) {
  const { connected, error } = await searchParams;
  const accounts = await listAccounts();
  const appUrl = optionalEnv("APP_URL", "https://YOUR_DOMAIN").replace(/\/+$/, "");

  return (
    <>
      <PageHeader title="Accounts" description="Connect the social accounts you publish to. Access tokens are stored encrypted." />
      {connected && <Alert tone="success">Connected {connected} account(s).</Alert>}
      {typeof error === "string" && <Alert tone="error">{error}</Alert>}

      <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
        {PROVIDERS.map((p) => {
          const configured = providerConfigured(p);
          const mine = accounts.filter((a) => PROVIDER_PLATFORMS[p].includes(a.platform));
          const has = mine.length > 0;
          const soonest = mine
            .map((a) => daysLeft(a.expires_at))
            .filter((d): d is number => d !== null)
            .sort((a, b) => a - b)[0];
          const needsLogin = soonest !== undefined && soonest <= 14;
          const status = !configured
            ? { dot: "bg-muted", text: "text-muted", label: "Not configured" }
            : needsLogin
              ? { dot: "bg-warning", text: "text-warning", label: soonest < 0 ? "Login expired" : `Login expires in ${soonest} day${soonest === 1 ? "" : "s"}` }
              : has
                ? { dot: "bg-success", text: "text-success", label: `${mine.length} account${mine.length === 1 ? "" : "s"} connected` }
                : { dot: "bg-muted", text: "text-muted", label: "Not connected" };
          return (
            <Card key={p} className="gap-3">
              <div className="flex items-center gap-2">
                {PROVIDER_PLATFORMS[p].map((pl) => (
                  <PlatformIcon key={pl} platform={pl} size={32} />
                ))}
              </div>
              <h2 className="text-base font-semibold">{PROVIDER_LABEL[p]}</h2>
              <p className="flex-1 text-sm text-muted">
                {configured ? PROVIDER_NOTE[p] : `Not configured. Add ${PROVIDER_ENV[p].join(" and ")} to your environment variables to enable.`}
              </p>
              <p className={cx("flex items-center gap-2 text-sm font-medium", status.text)}>
                <span className={cx("size-1.5 rounded-full", status.dot)} aria-hidden />
                {status.label}
              </p>
              {configured ? (
                <a href={`/api/connect/${p}`} className={buttonClass(has && !needsLogin ? "secondary" : "primary")}>
                  <ButtonIcon name={has ? "refresh" : "link"} />
                  {has ? "Reconnect / add more" : "Connect"}
                </a>
              ) : (
                <span role="link" aria-disabled="true" className={buttonClass("primary")}>
                  <ButtonIcon name="link" />
                  Connect
                </span>
              )}
              <p className="break-all text-xs text-subtle">
                Redirect URI: {appUrl}/api/connect/{p}/callback
              </p>
            </Card>
          );
        })}
      </div>

      <Card
        title="Connected accounts"
        action={
          <span className="text-sm text-muted">
            {accounts.length} account{accounts.length === 1 ? "" : "s"}
          </span>
        }
      >
        {accounts.length === 0 ? (
          <p className="text-sm text-muted">No accounts yet.</p>
        ) : (
          <ul>
            {accounts.map((a) => {
              const expiry = expiryText(a.expires_at);
              const days = daysLeft(a.expires_at);
              const badge =
                a.status === "active" && days !== null && days >= 0 && days <= 14 ? (
                  <StatusBadge status="expiring" label={`Expires in ${days} day${days === 1 ? "" : "s"}`} />
                ) : (
                  <StatusBadge status={a.status} />
                );
              const reconnect = a.status === "expired" || (days !== null && days <= 14);
              return (
                <li
                  key={a.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 border-b border-border px-0 py-4 sm:px-4 lg:flex lg:gap-4"
                >
                  <span className="hidden lg:inline-flex">
                    <Avatar name={a.name} src={a.avatar_url} platform={a.platform} size="lg" />
                  </span>
                  <span className="lg:hidden">
                    <Avatar name={a.name} src={a.avatar_url} platform={a.platform} size="md" />
                  </span>
                  <div className="min-w-0 lg:flex-1">
                    <p className="truncate text-sm font-semibold">{a.name}</p>
                    <p className="truncate text-xs text-muted">
                      {PLATFORM_LABEL[a.platform]}
                      {typeof a.meta?.page_name === "string" && ` · via ${a.meta.page_name}`}
                      {expiry && <span className="text-warning"> · {expiry}</span>}
                    </p>
                  </div>
                  <span className="justify-self-end">{badge}</span>
                  <div className="col-span-3 grid grid-cols-2 gap-2 lg:flex lg:items-center">
                    {reconnect && providerConfigured(PROVIDER_OF[a.platform]) && (
                      <a href={`/api/connect/${PROVIDER_OF[a.platform]}`} className={cx(buttonClass("primary", "sm"), "col-span-1")}>
                        Reconnect
                      </a>
                    )}
                    <form action={toggleAccount}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="enable" value={a.status === "disabled" ? "1" : "0"} />
                      <SubmitButton variant="secondary" size="sm" className="w-full">
                        {a.status === "disabled" ? "Enable" : "Disable"}
                      </SubmitButton>
                    </form>
                    <form action={disconnectAccount}>
                      <input type="hidden" name="id" value={a.id} />
                      <ConfirmButton message={`Disconnect ${a.name}? Its scheduled posts will be deleted.`} variant="danger-ghost" className="w-full">
                        Disconnect
                      </ConfirmButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
