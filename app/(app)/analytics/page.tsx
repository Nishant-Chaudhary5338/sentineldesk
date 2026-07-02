"use client";

import { useMemo } from "react";
import { Phone, ShieldAlert, Activity, Waves } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { RISK_BANDS, BAND_LABEL, type RiskBand } from "@/lib/domain/types";
import { Panel, PanelHeader } from "@/components/ui/Panel";
import { cn } from "@/lib/cn";

const BAND_BAR: Record<RiskBand, string> = {
  safe: "bg-safe",
  caution: "bg-caution",
  danger: "bg-danger",
  critical: "bg-critical",
};

function Kpi({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Panel className="flex items-center gap-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-3 text-accent">{icon}</span>
      <div className="min-w-0">
        <p className="text-[0.65rem] uppercase tracking-wider text-subtle">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-fg">{value}</p>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
    </Panel>
  );
}

export default function AnalyticsPage() {
  const history = useCallStore((s) => s.history);

  const stats = useMemo(() => {
    const total = history.length;
    const flagged = history.filter((c) => c.risk.band === "danger" || c.risk.band === "critical").length;
    const deepfakes = history.filter((c) => c.risk.deepfakeSuspected).length;
    const dist = RISK_BANDS.reduce(
      (acc, b) => ({ ...acc, [b]: history.filter((c) => c.risk.band === b).length }),
      {} as Record<RiskBand, number>,
    );
    const fraudRate = total ? Math.round((flagged / total) * 100) : 0;
    return { total, flagged, deepfakes, dist, fraudRate };
  }, [history]);

  const maxBand = Math.max(1, ...RISK_BANDS.map((b) => stats.dist[b]));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={<Phone className="h-5 w-5" />} label="Calls handled" value={String(stats.total)} sub="this session" />
        <Kpi icon={<ShieldAlert className="h-5 w-5" />} label="Flagged" value={String(stats.flagged)} sub="high + critical" />
        <Kpi icon={<Activity className="h-5 w-5" />} label="Fraud rate" value={`${stats.fraudRate}%`} sub="of handled calls" />
        <Kpi icon={<Waves className="h-5 w-5" />} label="Synthetic voice" value={String(stats.deepfakes)} sub="deepfake suspected" />
      </div>

      <Panel>
        <PanelHeader eyebrow="Distribution" title="Risk band breakdown" />
        {stats.total === 0 ? (
          <p className="py-6 text-center text-sm text-subtle">
            No calls handled yet. Head to the agent desk, simulate a few calls, and end them to build session analytics.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {RISK_BANDS.map((b) => (
              <div key={b} className="flex items-center gap-3">
                <span className="w-20 text-xs text-muted">{BAND_LABEL[b]}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className={cn("h-full rounded-full transition-all", BAND_BAR[b])}
                    style={{ width: `${(stats.dist[b] / maxBand) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-xs tabular-nums text-fg">{stats.dist[b]}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel className="text-xs text-subtle">
        Session-scoped metrics. Phase 4 wires this to a CloudWatch-backed feed with historical trend lines and a fraud-rate alarm.
      </Panel>
    </div>
  );
}
