import { z } from "zod";

/**
 * Domain contracts for a call flowing through SentinelDesk.
 * Zod is the source of truth — every event crossing the (mock, later real)
 * network boundary is validated against these schemas before it touches state.
 */

export const RISK_BANDS = ["safe", "caution", "danger", "critical"] as const;
export const riskBandSchema = z.enum(RISK_BANDS);
export type RiskBand = z.infer<typeof riskBandSchema>;

export const CALL_STATUSES = ["idle", "ringing", "connected", "onHold", "wrapUp"] as const;
export const callStatusSchema = z.enum(CALL_STATUSES);
export type CallStatus = z.infer<typeof callStatusSchema>;

export const lineTypeSchema = z.enum(["mobile", "landline", "voip", "unknown"]);
export type LineType = z.infer<typeof lineTypeSchema>;

/** A single signal explaining why a call scored the way it did. */
export const fraudReasonSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  severity: z.enum(["info", "warn", "critical"]),
});
export type FraudReason = z.infer<typeof fraudReasonSchema>;

/** The Pindrop-style assessment. In Phase 1 this is mocked; the shape matches a real scorer. */
export const riskAssessmentSchema = z.object({
  score: z.number().min(0).max(100),
  band: riskBandSchema,
  voiceMatch: z.number().min(0).max(100), // % confidence caller voice matches enrolled print
  deepfakeSuspected: z.boolean(),
  reasons: z.array(fraudReasonSchema),
});
export type RiskAssessment = z.infer<typeof riskAssessmentSchema>;

/** Telephony + caller-claim metadata (ANI/DNIS/SIP model the JD's "SIP trunking" bullet). */
export const callerSchema = z.object({
  claimedName: z.string(),
  phone: z.string(),
  ani: z.string(), // Automatic Number Identification — the calling number
  dnis: z.string(), // Dialed Number Identification Service — the number dialed
  sipTrunk: z.string(),
  carrier: z.string(),
  lineType: lineTypeSchema,
  region: z.string(),
});
export type Caller = z.infer<typeof callerSchema>;

export const customerSchema = z.object({
  accountId: z.string(),
  name: z.string(),
  tenureYears: z.number(),
  lastVerifiedAt: z.string(),
  openDisputes: z.number(),
  priorFraudFlags: z.number(),
});
export type Customer = z.infer<typeof customerSchema>;

export const transcriptLineSchema = z.object({
  id: z.string(),
  speaker: z.enum(["caller", "agent", "system"]),
  text: z.string(),
  at: z.number(),
});
export type TranscriptLine = z.infer<typeof transcriptLineSchema>;

export const callSchema = z.object({
  id: z.string(),
  startedAt: z.number(),
  status: callStatusSchema,
  caller: callerSchema,
  customer: customerSchema,
  risk: riskAssessmentSchema,
});
export type Call = z.infer<typeof callSchema>;

export const fraudEventStatusSchema = z.enum(["open", "reviewing", "cleared", "confirmed"]);
export type FraudEventStatus = z.infer<typeof fraudEventStatusSchema>;

export const fraudEventSchema = z.object({
  id: z.string(),
  callId: z.string(),
  createdAt: z.number(),
  status: fraudEventStatusSchema,
  caller: callerSchema,
  risk: riskAssessmentSchema,
});
export type FraudEvent = z.infer<typeof fraudEventSchema>;

export function bandForScore(score: number): RiskBand {
  if (score >= 85) return "critical";
  if (score >= 60) return "danger";
  if (score >= 30) return "caution";
  return "safe";
}

export const BAND_LABEL: Record<RiskBand, string> = {
  safe: "Low risk",
  caution: "Elevated",
  danger: "High risk",
  critical: "Critical",
};
