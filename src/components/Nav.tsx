"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import { Icon, type IconName } from "./icons";
import { AppLogo, cx, iconButtonClass } from "./ui";

const ITEMS: { href: string; label: string; tab: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", tab: "Home", icon: "dashboard" },
  { href: "/posts", label: "Post bank", tab: "Posts", icon: "layers" },
  { href: "/schedule", label: "Schedule", tab: "Schedule", icon: "calendar" },
  { href: "/ai", label: "AI planner", tab: "Planner", icon: "sparkles" },
  { href: "/accounts", label: "Accounts", tab: "Accounts", icon: "users" },
];

function pageTitle(pathname: string) {
  if (pathname === "/posts/new") return "New post";
  if (pathname.startsWith("/posts/")) return "Edit post";
  return ITEMS.find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)))?.label ?? "Social Media";
}

export function Nav({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {/* Desktop sidebar (lg and up) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[var(--sidebar-width)] flex-col gap-1 border-r border-border bg-surface px-4 py-5 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <AppLogo />
          <div className="leading-tight">
            <p className="text-sm font-semibold">Social Media</p>
            <p className="text-xs text-muted">Automation</p>
          </div>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {ITEMS.map((item) => {
            const on = active(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  on ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-muted hover:text-text",
                )}
              >
                <Icon name={item.icon} />
                <span className="flex-1">{item.label}</span>
                {item.href === "/" && pendingCount > 0 && (
                  <span
                    className="rounded-full bg-warning-soft px-2 text-xs font-semibold leading-4 text-warning"
                    aria-label={`${pendingCount} need approval`}
                  >
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="my-1 h-px bg-border" />
        <form action={logout}>
          <button className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Icon name="logout" />
            Log out
          </button>
        </form>
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-[var(--topbar-height)] items-center gap-3 border-b border-border bg-surface px-4 lg:hidden">
        <Link href="/" aria-label="Dashboard" className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <AppLogo />
        </Link>
        <p className="min-w-0 flex-1 truncate text-lg font-semibold">{pageTitle(pathname)}</p>
        <details className="group relative">
          <summary className={cx(iconButtonClass("ghost"), "cursor-pointer list-none")}>
            <Icon name="menu" />
            <span className="sr-only">Menu</span>
          </summary>
          <div className="absolute right-0 top-full z-40 mt-1 w-44 rounded-md border border-border bg-surface p-1 shadow-lg">
            <form action={logout}>
              <button className="flex h-10 w-full items-center gap-3 rounded-sm px-3 text-sm font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary">
                <Icon name="logout" />
                Log out
              </button>
            </form>
          </div>
        </details>
      </header>

      {/* Mobile / tablet bottom tabs */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface px-2 pb-[calc(env(safe-area-inset-bottom)+4px)] pt-1 lg:hidden"
      >
        {ITEMS.map((item) => {
          const on = active(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={cx(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-primary",
                on ? "text-primary" : "text-muted",
              )}
            >
              <Icon name={item.icon} />
              {item.tab}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
