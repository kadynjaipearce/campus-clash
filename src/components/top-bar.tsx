"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Inbox" },
  { href: "/review", label: "Review" },
  { href: "/patients", label: "Patients" },
  { href: "/summary", label: "Summary" },
  { href: "/upload", label: "Upload" },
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
      <div className="flex h-full flex-wrap items-center gap-x-6 gap-y-1 px-4">
        <h1 className="py-2 text-base leading-tight font-semibold tracking-tight lg:py-0">
          <Link href="/" className="inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <svg aria-hidden viewBox="0 0 100 100" className="size-7 shrink-0"><rect width="100" height="100" rx="22" fill="var(--brand)" /><path d="M24 22H60C72 22 78 30 78 39C78 46 75 51 70 54C75 57 78 62 78 68V78H60V68C60 63 57 60 52 60H44V78H24ZM44 37H57C60 37 62 39 62 41C62 43 60 45 57 45H44Z" fill="#fff" fillRule="evenodd" transform="translate(50 50) scale(1.18) translate(-51 -50)" /></svg>
            RedReports
          </Link>
        </h1>
        <nav aria-label="Main" className="h-full">
          <ul className="flex h-full flex-wrap items-center sm:gap-1">
            {links.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium sm:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="ml-auto hidden rounded-full border px-2.5 py-1 text-xs font-medium text-muted-foreground sm:block">Synthetic data · Simulated suggestions</p>
      </div>
    </header>
  );
}
