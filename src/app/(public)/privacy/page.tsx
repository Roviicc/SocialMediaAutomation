export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-sm leading-6">
      <h1 className="mb-4 text-2xl font-semibold">Privacy Policy</h1>
      <p className="mb-3">
        This is a private, single-user tool that its owner uses to schedule and publish posts to their own social media
        accounts (Facebook Pages, Instagram, LinkedIn and TikTok). It is not offered to the public.
      </p>
      <h2 className="mb-2 mt-6 font-semibold">What we collect</h2>
      <p className="mb-3">
        When the owner connects an account, the tool stores the access tokens the platform issues, the account&apos;s id,
        name and profile picture, and the posts and media the owner creates. Tokens are encrypted at rest.
      </p>
      <h2 className="mb-2 mt-6 font-semibold">How it is used</h2>
      <p className="mb-3">
        This data is used only to publish the owner&apos;s posts at the times they choose. It is not sold or shared with
        third parties. Post text may be sent to an AI provider (Anthropic) when the owner asks the tool to write or plan
        posts.
      </p>
      <h2 className="mb-2 mt-6 font-semibold">Deleting data</h2>
      <p className="mb-3">
        Disconnecting an account on the Accounts page deletes its tokens and its scheduled posts. You can also revoke
        access at any time from the platform&apos;s own settings.
      </p>
      <p className="mt-8 text-muted">Last updated: December 2026</p>
    </main>
  );
}
