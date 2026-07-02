import { z } from "zod";
import { riskAssessmentSchema, type RiskAssessment } from "@/lib/domain/types";

/**
 * Typed client for the SentinelDesk serverless backend (Phase 2).
 * Responses are Zod-validated at the boundary. Config via env:
 *   NEXT_PUBLIC_SOURCE   "mock" | "api"   (default "mock")
 *   NEXT_PUBLIC_API_URL  base URL of the HTTP API (LocalStack or real AWS)
 */
export const API_SOURCE = (process.env.NEXT_PUBLIC_SOURCE ?? "mock") as "mock" | "api";
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export const isApiEnabled = API_SOURCE === "api" && API_URL.length > 0;

/** Mirrors services/ callSignalSchema — the request contract for scoring. */
export const callSignalSchema = z.object({
  claimedName: z.string(),
  ani: z.string(),
  dnis: z.string(),
  sipTrunk: z.string(),
  carrier: z.string(),
  lineType: z.enum(["mobile", "landline", "voip", "unknown"]),
  region: z.string(),
  voiceMatch: z.number(),
  deepfakeSuspected: z.boolean(),
  aniVerified: z.boolean(),
  trunkReputation: z.enum(["trusted", "unknown", "flagged"]),
  geoAnomaly: z.boolean(),
  callVelocity: z.number(),
  priorFraudFlags: z.number(),
});
export type CallSignal = z.infer<typeof callSignalSchema>;

async function post<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return schema.parse(await res.json());
}

/** POST /score — Pindrop-style assessment. */
export function scoreCall(signal: CallSignal): Promise<RiskAssessment> {
  return post("/score", signal, riskAssessmentSchema);
}
