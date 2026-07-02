import type { CallStatus } from "@/lib/domain/types";
import { cn } from "@/lib/cn";

const STATUS_META: Record<CallStatus, { label: string; dot: string; text: string; bg: string }> = {
  idle: { label: "Available", dot: "bg-safe", text: "text-safe", bg: "bg-safe/10" },
  ringing: { label: "Incoming", dot: "bg-accent", text: "text-accent", bg: "bg-accent/10" },
  connected: { label: "On call", dot: "bg-accent", text: "text-accent", bg: "bg-accent/10" },
  onHold: { label: "On hold", dot: "bg-caution", text: "text-caution", bg: "bg-caution/10" },
  wrapUp: { label: "Wrap-up", dot: "bg-muted", text: "text-muted", bg: "bg-surface-2" },
};

export function StatusBadge({ status, className }: { status: CallStatus; className?: string }) {
  const m = STATUS_META[status];
  const live = status === "ringing" || status === "connected";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold",
        m.bg,
        m.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot, live && "animate-pulse-ring")} />
      {m.label}
    </span>
  );
}
