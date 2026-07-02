"use client";

import { usePathname } from "next/navigation";
import { useCallStore } from "@/lib/store/callStore";
import { StatusBadge } from "@/components/cockpit/StatusBadge";

const TITLES: Record<string, string> = {
  "/agent": "Agent desk",
  "/queue": "Fraud review queue",
  "/analytics": "Fraud analytics",
};

export function TopBar() {
  const status = useCallStore((s) => s.status);
  const pathname = usePathname();
  const title = TITLES[Object.keys(TITLES).find((k) => pathname.startsWith(k)) ?? "/agent"] ?? "SentinelDesk";

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-bg-elevated/60 px-5 backdrop-blur-sm">
      <h1 className="text-sm font-semibold tracking-tight text-fg">{title}</h1>
      <div className="flex items-center gap-4">
        <StatusBadge status={status} />
        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-fg">Nishant C.</p>
            <p className="text-[0.65rem] text-subtle">Fraud-ops agent · #A-2049</p>
          </div>
          <div className="grid h-8 w-8 place-items-center rounded-full bg-surface-3 text-xs font-semibold text-fg">
            NC
          </div>
        </div>
      </div>
    </header>
  );
}
