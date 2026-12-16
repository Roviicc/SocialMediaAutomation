import { AppLogo } from "@/components/ui";

export const metadata = { title: "Data deletion" };

export default function DataDeletion() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-sm leading-6 lg:py-16">
      <div className="rounded-lg border border-border bg-surface p-6 lg:p-10">
        <div className="mb-6 flex items-center gap-3">
          <AppLogo />
          <span className="text-sm font-semibold">Social Media Automation</span>
        </div>
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">Data deletion instructions</h1>
        <p className="mb-3 text-muted">
          This is a private tool used only by its owner. It stores the access tokens of the accounts the owner connects,
          and the posts the owner writes.
        </p>
        <p className="mb-3 text-muted">To delete your data:</p>
        <ol className="mb-3 list-decimal space-y-1 pl-5 text-muted">
          <li>In the app, open Accounts and choose Disconnect on each account. Its stored tokens are deleted.</li>
          <li>
            On Facebook, open Settings &amp; privacy, then Settings, then Business integrations, and remove this app to
            revoke its access.
          </li>
        </ol>
        <p className="mt-8 text-muted">Last updated: December 2026</p>
      </div>
    </main>
  );
}
