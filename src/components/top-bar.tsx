"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Inbox" },
  { href: "/review", label: "Review" },
  { href: "/patients", label: "Patients" },
  { href: "/summary", label: "Summary" },
] as const;

export function TopBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card lg:h-14">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="flex h-full flex-wrap items-center gap-x-8 gap-y-1 px-4">
        <div className="flex items-baseline gap-2 py-2 lg:py-0">
          <h1 className="text-base leading-tight font-bold tracking-tight">
            <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              Campus Clash
            </Link>
          </h1>
          <p className="text-xs text-muted-foreground">Humans in the loop</p>
        </div>
        <nav aria-label="Main" className="h-full">
          <ul className="flex h-full items-stretch gap-2 sm:gap-4">
            {links.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-full min-h-11 items-center border-b-2 px-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="ml-auto hidden text-xs text-muted-foreground sm:block">Synthetic data · Simulated suggestions</p>
      </div>
    </header>
  );
}
