"use client";

import { ShieldAlert, Check, X, Eye } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { BAND_LABEL, type FraudEvent, type FraudEventStatus } from "@/lib/domain/types";
import { Panel } from "@/components/ui/Panel";
import { FraudReasonList } from "@/components/cockpit/FraudReasonList";
import { cn } from "@/lib/cn";

const STATUS_STYLE: Record<FraudEventStatus, string> = {
  open: "bg-critical/10 text-critical",
  reviewing: "bg-caution/10 text-caution",
  cleared: "bg-safe/10 text-safe",
  confirmed: "bg-critical/20 text-critical",
};

function relTime(ts: number): string {
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

function EventRow({ event }: { event: FraudEvent }) {
  const setStatus = useCallStore((s) => s.setEventStatus);
  const critical = event.risk.band === "critical";
  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cn("grid h-10 w-10 place-items-center rounded-full", critical ? "bg-critical/12 text-critical" : "bg-danger/12 text-danger")}>
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-fg">{event.caller.claimedName}</p>
            <p className="font-mono text-xs text-muted">{event.caller.phone} · {relTime(event.createdAt)}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="font-mono text-2xl font-semibold tabular-nums text-fg">{event.risk.score}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider", STATUS_STYLE[event.status])}>
            {event.status === "open" ? BAND_LABEL[event.risk.band] : event.status}
          </span>
        </div>
      </div>

      <FraudReasonList reasons={event.risk.reasons} />

      <div className="flex gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setStatus(event.id, "reviewing")}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-fg"
        >
          <Eye className="h-3.5 w-3.5" /> Review
        </button>
        <button
          type="button"
          onClick={() => setStatus(event.id, "cleared")}
          className="flex items-center gap-1.5 rounded-lg border border-safe/30 bg-safe/10 px-3 py-1.5 text-xs font-medium text-safe transition-colors hover:bg-safe/20"
        >
          <Check className="h-3.5 w-3.5" /> Clear
        </button>
        <button
          type="button"
          onClick={() => setStatus(event.id, "confirmed")}
          className="flex items-center gap-1.5 rounded-lg border border-critical/30 bg-critical/10 px-3 py-1.5 text-xs font-medium text-critical transition-colors hover:bg-critical/20"
        >
          <X className="h-3.5 w-3.5" /> Confirm fraud
        </button>
      </div>
    </Panel>
  );
}

export default function QueuePage() {
  const events = useCallStore((s) => s.events);

  if (events.length === 0) {
    return (
      <Panel className="mx-auto max-w-md py-14 text-center">
        <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-safe/12 text-safe">
          <Check className="h-7 w-7" />
        </span>
        <h2 className="text-base font-semibold text-fg">Queue is clear</h2>
        <p className="mt-1 text-sm text-muted">
          High-risk calls you end on the agent desk land here automatically. Simulate a fraud or synthetic-voice call to populate it.
        </p>
      </Panel>
    );
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      {events.map((e) => (
        <EventRow key={e.id} event={e} />
      ))}
    </div>
  );
}
