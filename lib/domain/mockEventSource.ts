import { callSchema, type Call, type TranscriptLine } from "./types";
import type { CallPreset } from "./presets";

/**
 * Stand-in for the Phase-4 WebSocket feed. Turns a scenario preset into a
 * validated Call event exactly as a real telephony + scorer push would arrive.
 * Everything returned here has passed Zod validation at the boundary.
 */
export function buildIncomingCall(preset: CallPreset): Call {
  const call: Call = {
    id: `call_${Date.now().toString(36)}`,
    startedAt: Date.now(),
    status: "ringing",
    caller: preset.caller,
    customer: preset.customer,
    risk: preset.risk,
  };
  return callSchema.parse(call);
}

export function buildTranscriptLine(
  speaker: TranscriptLine["speaker"],
  text: string,
): TranscriptLine {
  return {
    id: `ln_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e4)}`,
    speaker,
    text,
    at: Date.now(),
  };
}
