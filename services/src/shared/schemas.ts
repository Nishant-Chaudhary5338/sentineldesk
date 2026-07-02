import { z } from "zod";

/**
 * Backend contracts. These mirror the frontend's `lib/domain/types.ts`.
 * NOTE: duplicated by hand across the two package roots — this is exactly the
 * gap the proposed `zod-schema-generator` toolkit tool would close (one shared
 * contract for producer Lambda, consumer Lambda, and the React client).
 */

export const RISK_BANDS = ["safe", "caution", "danger", "critical"] as const;
export const riskBandSchema = z.enum(RISK_BANDS);
export type RiskBand = z.infer<typeof riskBandSchema>;

export const lineTypeSchema = z.enum(["mobile", "landline", "voip", "unknown"]);
export const trunkReputationSchema = z.enum(["trusted", "unknown", "flagged"]);

/** What a real telephony + voice-biometrics feed delivers about a call. */
export const callSignalSchema = z.object({
  claimedName: z.string().min(1),
  ani: z.string().min(1),
  dnis: z.string().min(1),
  sipTrunk: z.string().min(1),
  carrier: z.string().min(1),
  lineType: lineTypeSchema,
  region: z.string().min(1),
  voiceMatch: z.number().min(0).max(100),
  deepfakeSuspected: z.boolean(),
  aniVerified: z.boolean(),
  trunkReputation: trunkReputationSchema,
  geoAnomaly: z.boolean(),
  callVelocity: z.number().int().min(0),
  priorFraudFlags: z.number().int().min(0),
});
export type CallSignal = z.infer<typeof callSignalSchema>;

export const fraudReasonSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  severity: z.enum(["info", "warn", "critical"]),
});
export type FraudReason = z.infer<typeof fraudReasonSchema>;

export const riskAssessmentSchema = z.object({
  score: z.number().min(0).max(100),
  band: riskBandSchema,
  voiceMatch: z.number().min(0).max(100),
  deepfakeSuspected: z.boolean(),
  reasons: z.array(fraudReasonSchema),
});
export type RiskAssessment = z.infer<typeof riskAssessmentSchema>;

export const callRecordSchema = z.object({
  id: z.string(),
  createdAt: z.number(),
  signal: callSignalSchema,
  risk: riskAssessmentSchema,
});
export type CallRecord = z.infer<typeof callRecordSchema>;

export function bandForScore(score: number): RiskBand {
  if (score >= 85) return "critical";
  if (score >= 60) return "danger";
  if (score >= 30) return "caution";
  return "safe";
}
