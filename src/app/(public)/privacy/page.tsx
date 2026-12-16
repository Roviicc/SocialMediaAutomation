import { AppLogo } from "@/components/ui";

export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-sm leading-6 lg:py-16">
      <div className="rounded-lg border border-border bg-surface p-6 lg:p-10">
        <div className="mb-6 flex items-center gap-3">
          <AppLogo />
          <span className="text-sm font-semibold">Social Media Automation</span>
        </div>
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="mb-3 text-muted">
          This is a private, single-user tool that its owner uses to schedule and publish posts to their own social media
          accounts (Facebook Pages, Instagram, LinkedIn and TikTok). It is not offered to the public.
        </p>
        <h2 className="mb-2 mt-6 text-base font-semibold">What we collect</h2>
        <p className="mb-3 text-muted">
          When the owner connects an account, the tool stores the access tokens the platform issues, the account&apos;s id,
          name and profile picture, and the posts and media the owner creates. Tokens are encrypted at rest.
        </p>
        <h2 className="mb-2 mt-6 text-base font-semibold">How it is used</h2>
        <p className="mb-3 text-muted">
          This data is used only to publish the owner&apos;s posts at the times they choose. It is not sold or shared with
          third parties. Post text may be sent to an AI provider (Anthropic) when the owner asks the tool to write or plan
          posts.
        </p>
        <h2 className="mb-2 mt-6 text-base font-semibold">Deleting data</h2>
        <p className="mb-3 text-muted">
          Disconnecting an account on the Accounts page deletes its tokens and its scheduled posts. You can also revoke
          access at any time from the platform&apos;s own settings.
        </p>
        <p className="mt-8 text-muted">Last updated: December 2026</p>
      </div>
    </main>
  );
}
