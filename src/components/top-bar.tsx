"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText } from "lucide-react";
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
      <div className="flex h-full flex-wrap items-center gap-x-6 gap-y-1 px-4">
        <h1 className="py-2 text-base leading-tight font-semibold tracking-tight lg:py-0">
          <Link href="/" className="inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <span aria-hidden className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground"><FileText className="size-4" /></span>
            RedReports
          </Link>
        </h1>
        <nav aria-label="Main" className="h-full">
          <ul className="flex h-full items-center sm:gap-1">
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
