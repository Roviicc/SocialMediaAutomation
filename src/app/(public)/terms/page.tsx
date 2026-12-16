import { AppLogo } from "@/components/ui";

export const metadata = { title: "Terms of Service" };

export default function Terms() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-sm leading-6 lg:py-16">
      <div className="rounded-lg border border-border bg-surface p-6 lg:p-10">
        <div className="mb-6 flex items-center gap-3">
          <AppLogo />
          <span className="text-sm font-semibold">Social Media Automation</span>
        </div>
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">Terms of Service</h1>
        <p className="mb-3 text-muted">
          This tool is private software used by its owner to manage their own social media accounts. Access is limited to
          the owner. Content published through it must follow each platform&apos;s terms and community guidelines.
        </p>
        <p className="mb-3 text-muted">
          The tool is provided as is, without warranty. The owner is responsible for the content they publish.
        </p>
        <p className="mt-8 text-muted">Last updated: December 2026</p>
      </div>
    </main>
  );
}
