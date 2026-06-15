"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface TabDef {
  href: string;
  label: string;
}

export function ProfileTabs({ baseHref, tabs }: { baseHref: string; tabs: TabDef[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 border-b border-border overflow-x-auto no-print">
      {tabs.map((t) => {
        const href = baseHref + t.href;
        const active = t.href === "" ? pathname === baseHref : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={t.href}
            href={href}
            className={`whitespace-nowrap px-3 py-2 text-sm border-b-2 -mb-px transition-colors ${
              active
                ? "border-primary text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
