"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, ShieldAlert, ArrowRight } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { BAND_LABEL, type RiskBand } from "@/lib/domain/types";
import { Panel, PanelHeader } from "@/components/ui/Panel";
import { RiskGauge } from "@/components/cockpit/RiskGauge";
import { VoiceMatchMeter } from "@/components/cockpit/VoiceMatchMeter";
import { FraudReasonList } from "@/components/cockpit/FraudReasonList";
import { CallCard } from "@/components/cockpit/CallCard";
import { CallControls } from "@/components/cockpit/CallControls";
import { CustomerPanel } from "@/components/cockpit/CustomerPanel";
import { LiveTranscript } from "@/components/cockpit/LiveTranscript";
import { SimulateCallPanel } from "@/components/cockpit/SimulateCallPanel";
import { cn } from "@/lib/cn";

const ACTION_BY_BAND: Record<RiskBand, { title: string; detail: string; tone: string }> = {
  safe: { title: "Proceed normally", detail: "Identity confidence is high. Continue with the request.", tone: "text-safe" },
  caution: { title: "Step-up verification", detail: "Ask 2 knowledge-based questions before any account change.", tone: "text-caution" },
  danger: { title: "Do not action changes", detail: "Escalate to fraud team. No resets, transfers, or PII disclosure.", tone: "text-danger" },
  critical: { title: "Block & escalate now", detail: "Likely fraud. End with a callback to the number on file.", tone: "text-critical" },
};

function RecommendedAction({ band }: { band: RiskBand }) {
  const a = ACTION_BY_BAND[band];
  const safe = band === "safe";
  return (
    <div className={cn("flex items-start gap-3 rounded-lg border px-4 py-3", safe ? "border-safe/25 bg-safe/8" : "border-critical/25 bg-critical/8")}>
      <span className={cn("mt-0.5 shrink-0", a.tone)}>
        {safe ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
      </span>
      <div>
        <p className={cn("text-sm font-semibold", a.tone)}>{a.title}</p>
        <p className="text-xs text-muted">{a.detail}</p>
      </div>
    </div>
  );
}

function IdleState() {
  const history = useCallStore((s) => s.history);
  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.2fr_1fr]">
      <Panel className="flex flex-col items-center justify-center gap-4 py-14 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent/12 text-accent">
          <ShieldCheck className="h-8 w-8" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-fg">Ready for the next caller</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            You&apos;re available. Incoming calls are screened for voice-fraud before you answer.
          </p>
        </div>
        {history.length > 0 && (
          <p className="text-xs text-subtle">
            {history.length} call{history.length > 1 ? "s" : ""} handled this session ·{" "}
            {history.filter((c) => c.risk.band === "danger" || c.risk.band === "critical").length} flagged
          </p>
        )}
      </Panel>
      <SimulateCallPanel />
    </div>
  );
}

function ActiveCockpit() {
  const call = useCallStore((s) => s.activeCall);
  const transcript = useCallStore((s) => s.transcript);

  // During the AnimatePresence exit transition this stays mounted for a frame
  // after the call is cleared — guard against the momentarily-null call.
  if (!call) return null;

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      {/* Left — caller + controls */}
      <div className="flex flex-col gap-4 xl:col-span-3">
        <CallCard call={call} />
        <Panel>
          <PanelHeader eyebrow="Live handling" title="Call controls" />
          <CallControls />
        </Panel>
      </div>

      {/* Center — the hero risk panel */}
      <div className="xl:col-span-5">
        <Panel className="flex h-full flex-col gap-5">
          <PanelHeader
            eyebrow="Pindrop-style assessment"
            title="Voice-fraud risk"
            action={
              <span className="rounded-full bg-surface-2 px-2.5 py-1 font-mono text-xs text-muted">
                {BAND_LABEL[call.risk.band]}
              </span>
            }
          />
          <RiskGauge score={call.risk.score} deepfakeSuspected={call.risk.deepfakeSuspected} className="mt-2" />
          <VoiceMatchMeter value={call.risk.voiceMatch} />
          <RecommendedAction band={call.risk.band} />
          <div>
            <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-wider text-subtle">Signals</p>
            <FraudReasonList reasons={call.risk.reasons} />
          </div>
        </Panel>
      </div>

      {/* Right — customer + next */}
      <div className="flex flex-col gap-4 xl:col-span-4">
        <CustomerPanel customer={call.customer} />
        <Panel className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-fg">AI call summary</p>
            <p className="text-xs text-muted">Plain-English risk explanation — arrives in Phase 5.</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-subtle" />
        </Panel>
        <Panel className="flex-1" inset>
          <div className="border-b border-border px-5 py-3">
            <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-subtle">Live transcript</p>
          </div>
          <div className="p-4">
            <LiveTranscript lines={transcript} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function AgentPage() {
  const status = useCallStore((s) => s.status);
  const active = status !== "idle";

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={active ? "active" : "idle"}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
      >
        {active ? <ActiveCockpit /> : <IdleState />}
      </motion.div>
    </AnimatePresence>
  );
}
