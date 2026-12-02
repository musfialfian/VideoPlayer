"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/search", label: "Cari", icon: Search },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface-2/95 backdrop-blur safe-bottom">
      <div className="mx-auto flex h-14 max-w-[640px] items-stretch">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                active ? "text-accent-text" : "text-text-muted hover:text-text"
              )}
            >
              <Icon
                className={cn("size-5", active && "text-accent")}
                strokeWidth={active ? 2.4 : 1.9}
              />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
