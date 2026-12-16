import { Nav } from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pl-[17rem] lg:pr-8 lg:pt-10 xl:max-w-none xl:pr-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
