import { TimeZoneProvider } from "@/components/client";
import { Nav } from "@/components/Nav";
import { appTimeZone } from "@/lib/appTime";
import { countSchedules } from "@/lib/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Sidebar badge; never let it break the page
  const pending = await countSchedules(["pending_approval"]).catch(() => 0);
  return (
    <div className="min-h-screen">
      <Nav pendingCount={pending} />
      <main className="px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-5 md:px-6 lg:ml-[var(--sidebar-width)] lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 lg:max-w-[var(--content-max)] lg:gap-8">
          <TimeZoneProvider timeZone={appTimeZone()}>{children}</TimeZoneProvider>
        </div>
      </main>
    </div>
  );
}
