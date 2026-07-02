"use client";

import { useEffect, useState } from "react";
import { Phone, MapPin, Radio } from "lucide-react";
import type { Call } from "@/lib/domain/types";
import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "./StatusBadge";
import { cn } from "@/lib/cn";

function useElapsed(startedAt: number, active: boolean): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  const secs = Math.max(0, Math.floor((now - startedAt) / 1000));
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[0.65rem] uppercase tracking-wider text-subtle">{label}</dt>
      <dd className={cn("truncate text-sm text-fg", mono && "font-mono")}>{value}</dd>
    </div>
  );
}

export function CallCard({ call }: { call: Call }) {
  const active = call.status === "connected" || call.status === "onHold" || call.status === "ringing";
  const elapsed = useElapsed(call.startedAt, active);
  const initials = call.caller.claimedName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  return (
    <Panel className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-surface-3 text-sm font-semibold text-fg">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-[0.65rem] uppercase tracking-wider text-subtle">Claims to be</p>
            <p className="truncate text-lg font-semibold text-fg">{call.caller.claimedName}</p>
            <p className="flex items-center gap-1.5 font-mono text-xs text-muted">
              <Phone className="h-3 w-3" /> {call.caller.phone}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={call.status} />
          <span className="font-mono text-sm tabular-nums text-muted">{elapsed}</span>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4">
        <Meta label="ANI" value={call.caller.ani} mono />
        <Meta label="DNIS" value={call.caller.dnis} mono />
        <Meta label="Carrier" value={call.caller.carrier} />
        <Meta label="Line type" value={call.caller.lineType.toUpperCase()} />
        <div className="col-span-2 flex items-center gap-2 text-xs text-muted">
          <Radio className="h-3.5 w-3.5 shrink-0 text-subtle" />
          <span className="font-mono">{call.caller.sipTrunk}</span>
        </div>
        <div className="col-span-2 flex items-center gap-2 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-subtle" />
          {call.caller.region}
        </div>
      </dl>
    </Panel>
  );
}
