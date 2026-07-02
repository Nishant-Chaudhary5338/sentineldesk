"use client";

import { PhoneIncoming, ShieldCheck, TriangleAlert, ShieldX, Waves } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { PRESETS, type PresetId } from "@/lib/domain/presets";
import { Panel, PanelHeader } from "@/components/ui/Panel";
import { cn } from "@/lib/cn";

const PRESET_ICON: Record<PresetId, React.ReactNode> = {
  trusted: <ShieldCheck className="h-4 w-4 text-safe" />,
  elevated: <TriangleAlert className="h-4 w-4 text-caution" />,
  fraud: <ShieldX className="h-4 w-4 text-critical" />,
  deepfake: <Waves className="h-4 w-4 text-critical" />,
};

export function SimulateCallPanel() {
  const status = useCallStore((s) => s.status);
  const simulate = useCallStore((s) => s.simulateIncoming);
  const busy = status !== "idle";

  return (
    <Panel>
      <PanelHeader
        eyebrow="Demo harness"
        title="Simulate incoming call"
        action={<PhoneIncoming className="h-4 w-4 text-subtle" />}
      />
      <p className="mb-3 text-xs text-muted">
        Stand-in for the telephony + Pindrop feed. Each scenario pushes a validated call event through the pipeline.
      </p>
      <div className="grid gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => simulate(p.id)}
            disabled={busy}
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border bg-surface-2/60 px-3 py-2.5 text-left transition-all",
              "hover:border-border-strong hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40",
            )}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-3">
              {PRESET_ICON[p.id]}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">{p.label}</span>
              <span className="block truncate text-xs text-muted">{p.blurb}</span>
            </span>
          </button>
        ))}
      </div>
      {busy && (
        <p className="mt-3 text-center text-xs text-subtle">End the active call to simulate another.</p>
      )}
    </Panel>
  );
}
