import { Info, TriangleAlert, ShieldAlert } from "lucide-react";
import type { FraudReason } from "@/lib/domain/types";
import { cn } from "@/lib/cn";

const SEVERITY_META: Record<
  FraudReason["severity"],
  { icon: React.ReactNode; text: string; ring: string }
> = {
  info: { icon: <Info className="h-4 w-4" />, text: "text-muted", ring: "border-border" },
  warn: { icon: <TriangleAlert className="h-4 w-4" />, text: "text-caution", ring: "border-caution/25" },
  critical: { icon: <ShieldAlert className="h-4 w-4" />, text: "text-critical", ring: "border-critical/30" },
};

export function FraudReasonList({ reasons }: { reasons: FraudReason[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {reasons.map((r) => {
        const m = SEVERITY_META[r.severity];
        return (
          <li
            key={r.id}
            className={cn("flex items-start gap-3 rounded-lg border bg-surface-2/60 px-3 py-2.5", m.ring)}
          >
            <span className={cn("mt-0.5 shrink-0", m.text)}>{m.icon}</span>
            <div className="min-w-0">
              <p className={cn("text-sm font-medium", r.severity === "info" ? "text-fg" : m.text)}>{r.label}</p>
              <p className="text-xs text-muted">{r.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
