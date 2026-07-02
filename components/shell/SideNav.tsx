"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headset, ShieldAlert, BarChart3, ShieldHalf } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/agent", label: "Agent desk", icon: Headset },
  { href: "/queue", label: "Fraud queue", icon: ShieldAlert },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function SideNav() {
  const pathname = usePathname();
  const openEvents = useCallStore((s) => s.events.filter((e) => e.status === "open").length);

  return (
    <nav
      aria-label="Primary"
      className="flex h-full w-16 flex-col items-center gap-1 border-r border-border bg-bg-elevated/80 py-4 backdrop-blur-sm lg:w-56 lg:items-stretch lg:px-3"
    >
      <div className="mb-6 flex items-center gap-2.5 px-2 lg:px-2">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
          <ShieldHalf className="h-5 w-5" />
        </span>
        <span className="hidden text-sm font-semibold tracking-tight text-fg lg:block">SentinelDesk</span>
      </div>

      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        const showBadge = href === "/queue" && openEvents > 0;
        return (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium transition-colors lg:px-3",
              "justify-center lg:justify-start",
              active ? "bg-accent/12 text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="hidden lg:block">{label}</span>
            {showBadge && (
              <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-[0.6rem] font-bold text-white lg:static lg:ml-auto">
                {openEvents}
              </span>
            )}
          </Link>
        );
      })}

      <div className="mt-auto hidden px-3 lg:block">
        <p className="text-[0.65rem] leading-relaxed text-subtle">
          Phase 1 · mock feed
          <br />
          Pindrop scoring simulated
        </p>
      </div>
    </nav>
  );
}
