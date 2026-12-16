"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import { cx } from "./ui";

const ITEMS = [
  { href: "/", label: "Dashboard", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/posts", label: "Post bank", icon: "M4 5h16v4H4zM4 11h16v8H4z" },
  { href: "/schedule", label: "Schedule", icon: "M7 3v3M17 3v3M4 8h16M5 5h14v15H5z" },
  { href: "/ai", label: "AI planner", icon: "M12 3l1.8 4.6L18 9.5l-4.2 1.9L12 16l-1.8-4.6L6 9.5l4.2-1.9zM18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" },
  { href: "/accounts", label: "Accounts", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function Nav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {/* Desktop sidebar (lg and up) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-surface px-3 py-5 lg:flex">
        <div className="mb-6 px-3">
          <p className="text-sm font-semibold">Social Media</p>
          <p className="text-xs text-muted">Automation</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium",
                active(item.href) ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-muted hover:text-text",
              )}
            >
              <Icon d={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>
        <form action={logout}>
          <button className="w-full rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-surface-muted hover:text-text">
            Log out
          </button>
        </form>
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <p className="text-sm font-semibold">Social Media Automation</p>
        <form action={logout}>
          <button className="text-sm text-muted">Log out</button>
        </form>
      </header>

      {/* Mobile / tablet bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
              active(item.href) ? "text-primary" : "text-muted",
            )}
          >
            <Icon d={item.icon} />
            {item.label.replace(" bank", "").replace("AI planner", "AI")}
          </Link>
        ))}
      </nav>
    </>
  );
}
