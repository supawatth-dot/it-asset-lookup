"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, LogOut, Menu, X } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { cn } from "@/lib/utils";
import { USER_ROLE } from "@/lib/constants";
import { initials } from "@/lib/format";
import { NAV_SECTIONS, navItemsForRole } from "./nav-config";

export function AppShell({
  user,
  children,
}: {
  user: { fullName: string; email: string; role: UserRole };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = navItemsForRole(user.role);

  const nav = (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV_SECTIONS.map((section) => {
        const sectionItems = items.filter((item) => item.section === section);
        if (sectionItems.length === 0) return null;
        return (
          <div key={section} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-navy-400">{section}</p>
            {sectionItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-navy-700 text-white" : "text-navy-200 hover:bg-navy-800 hover:text-white",
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex h-14 items-center gap-2.5 border-b border-navy-700 px-4">
      <span className="grid h-8 w-8 place-items-center rounded-md bg-white/10 text-white">
        <Boxes className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">HAT Asset Hub</p>
        <p className="truncate text-[11px] text-navy-300">Asset Lifecycle</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-navy-900 lg:flex">
        {brand}
        {nav}
        <SidebarFooter user={user} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-navy-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-navy-900">
            <div className="flex items-center justify-between border-b border-navy-700 pr-2">
              <div className="flex-1">{brand}</div>
              <button onClick={() => setMobileOpen(false)} className="p-2 text-navy-200" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            <SidebarFooter user={user} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur">
          <button
            className="rounded-md p-2 text-navy-700 hover:bg-muted lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-navy-800">
              {items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ?? "HAT Asset Lifecycle Hub"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-navy-900">{user.fullName}</p>
              <p className="text-xs leading-tight text-muted-foreground">{USER_ROLE[user.role].label}</p>
            </div>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-navy-800 text-xs font-semibold text-white">
              {initials(user.fullName)}
            </span>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-navy-800"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

function SidebarFooter({ user }: { user: { fullName: string; role: UserRole } }) {
  return (
    <div className="border-t border-navy-700 px-4 py-3">
      <p className="truncate text-xs font-medium text-white">{user.fullName}</p>
      <p className="text-[11px] text-navy-300">{USER_ROLE[user.role].label}</p>
    </div>
  );
}
