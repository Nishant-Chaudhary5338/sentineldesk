import { create } from "zustand";
import type { Call, CallStatus, FraudEvent, FraudEventStatus, TranscriptLine } from "@/lib/domain/types";
import { presetById, type CallPreset, type PresetId } from "@/lib/domain/presets";
import { buildIncomingCall, buildTranscriptLine } from "@/lib/domain/mockEventSource";

/**
 * The live-call state machine. Legal transitions:
 *   idle → ringing → connected ⇄ onHold → wrapUp → idle
 * Illegal transitions are ignored (guarded in each action).
 */
type CallState = {
  status: CallStatus;
  activeCall: Call | null;
  transcript: TranscriptLine[];
  muted: boolean;
  events: FraudEvent[];
  history: Call[];

  simulateIncoming: (preset: PresetId) => void;
  answer: () => void;
  hold: () => void;
  resume: () => void;
  toggleMute: () => void;
  end: () => void;
  setEventStatus: (id: string, status: FraudEventStatus) => void;
};

let scriptTimers: ReturnType<typeof setTimeout>[] = [];

function clearScriptTimers() {
  scriptTimers.forEach(clearTimeout);
  scriptTimers = [];
}

/** Stream a preset's conversation in over time to mimic a live transcript. */
function playScript(
  preset: CallPreset,
  append: (line: TranscriptLine) => void,
) {
  clearScriptTimers();
  preset.script.forEach((line, i) => {
    const t = setTimeout(() => append(buildTranscriptLine(line.speaker, line.text)), 1200 * (i + 1));
    scriptTimers.push(t);
  });
}

export const useCallStore = create<CallState>((set, get) => ({
  status: "idle",
  activeCall: null,
  transcript: [],
  muted: false,
  events: [],
  history: [],

  simulateIncoming: (presetId) => {
    if (get().status !== "idle") return;
    const preset = presetById(presetId);
    const call = buildIncomingCall(preset);
    clearScriptTimers();
    set({
      status: "ringing",
      activeCall: call,
      transcript: [buildTranscriptLine("system", `Incoming call — ${call.caller.claimedName} · ${call.caller.phone}`)],
      muted: false,
    });
  },

  answer: () => {
    const { status, activeCall } = get();
    if (status !== "ringing" || !activeCall) return;
    const preset = presetById(matchPreset(activeCall));
    set((s) => ({
      status: "connected",
      activeCall: { ...activeCall, status: "connected" },
      transcript: [...s.transcript, buildTranscriptLine("system", "Call connected")],
    }));
    playScript(preset, (line) => set((s) => ({ transcript: [...s.transcript, line] })));
  },

  hold: () => {
    const { status, activeCall } = get();
    if (status !== "connected" || !activeCall) return;
    clearScriptTimers();
    set((s) => ({
      status: "onHold",
      activeCall: { ...activeCall, status: "onHold" },
      transcript: [...s.transcript, buildTranscriptLine("system", "Call placed on hold")],
    }));
  },

  resume: () => {
    const { status, activeCall } = get();
    if (status !== "onHold" || !activeCall) return;
    set((s) => ({
      status: "connected",
      activeCall: { ...activeCall, status: "connected" },
      transcript: [...s.transcript, buildTranscriptLine("system", "Call resumed")],
    }));
  },

  toggleMute: () => {
    if (get().status !== "connected" && get().status !== "onHold") return;
    set((s) => ({ muted: !s.muted }));
  },

  end: () => {
    const { activeCall, status } = get();
    if (!activeCall || status === "idle") return;
    clearScriptTimers();
    const ended: Call = { ...activeCall, status: "wrapUp" };
    // High-risk calls raise a fraud event → the review queue (Phase 3 makes this event-driven for real).
    const raisesEvent = ended.risk.band === "danger" || ended.risk.band === "critical";
    set((s) => ({
      status: "idle",
      activeCall: null,
      transcript: [],
      muted: false,
      history: [ended, ...s.history].slice(0, 50),
      events: raisesEvent
        ? [
            {
              id: `evt_${Date.now().toString(36)}`,
              callId: ended.id,
              createdAt: Date.now(),
              status: "open",
              caller: ended.caller,
              risk: ended.risk,
            },
            ...s.events,
          ]
        : s.events,
    }));
  },

  setEventStatus: (id, status) =>
    set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, status } : e)) })),
}));

/** Resolve which preset an active call came from (for script playback). */
function matchPreset(call: Call): PresetId {
  if (call.risk.deepfakeSuspected) return "deepfake";
  if (call.risk.band === "critical" || call.risk.band === "danger") return "fraud";
  if (call.risk.band === "caution") return "elevated";
  return "trusted";
}
