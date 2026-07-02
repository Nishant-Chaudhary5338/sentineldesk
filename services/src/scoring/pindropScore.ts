import {
  bandForScore,
  type CallSignal,
  type FraudReason,
  type RiskAssessment,
} from "../shared/schemas";

/**
 * Pindrop-style risk scorer. Deterministic, rules-based stand-in for the real
 * voice-biometrics + anti-fraud engine. Each signal contributes points and an
 * explanation; the total is clamped to 0–100 and mapped to a band.
 *
 * The *integration shape* (call metadata in → scored assessment out) is
 * identical to a real Pindrop API call; only the scoring internals are mocked.
 */
export function scoreCall(signal: CallSignal): RiskAssessment {
  const reasons: FraudReason[] = [];
  let score = 0;

  // Voiceprint match — the dominant signal.
  if (signal.voiceMatch >= 85) {
    reasons.push({ id: "voice-match", label: "Voiceprint match", detail: `${signal.voiceMatch}% match to enrolled voice`, severity: "info" });
  } else if (signal.voiceMatch >= 60) {
    score += 18;
    reasons.push({ id: "voice-partial", label: "Partial voice match", detail: `${signal.voiceMatch}% — below 85% auto-pass threshold`, severity: "warn" });
  } else {
    score += 38;
    reasons.push({ id: "voice-mismatch", label: "Voice mismatch", detail: `${signal.voiceMatch}% match — does not match enrolled voice`, severity: "critical" });
  }

  if (signal.deepfakeSuspected) {
    score += 40;
    reasons.push({ id: "deepfake", label: "Deepfake suspected", detail: "Synthetic-speech artifacts in spectral analysis", severity: "critical" });
  }

  if (signal.trunkReputation === "flagged") {
    score += 22;
    reasons.push({ id: "trunk", label: "High-risk SIP trunk", detail: "Unverified wholesale trunk seen in prior fraud", severity: "critical" });
  } else if (signal.trunkReputation === "unknown") {
    score += 8;
    reasons.push({ id: "trunk-unknown", label: "Unrecognized trunk", detail: "SIP trunk has no reputation history", severity: "warn" });
  }

  if (!signal.aniVerified) {
    score += 18;
    reasons.push({ id: "ani-spoof", label: "ANI likely spoofed", detail: "Calling number does not trace to carrier", severity: "critical" });
  }

  if (signal.lineType === "voip") {
    score += 10;
    reasons.push({ id: "voip", label: "VoIP origin", detail: `${signal.carrier}, moderate risk`, severity: "warn" });
  }

  if (signal.geoAnomaly) {
    score += 12;
    reasons.push({ id: "geo", label: "Geo anomaly", detail: "Call origin inconsistent with account region", severity: "warn" });
  }

  if (signal.callVelocity > 3) {
    score += 10;
    reasons.push({ id: "velocity", label: "Call velocity", detail: `${signal.callVelocity} calls to this account today`, severity: "warn" });
  }

  if (signal.priorFraudFlags > 0) {
    score += 8;
    reasons.push({ id: "history", label: "Prior fraud flags", detail: `${signal.priorFraudFlags} flag(s) on file`, severity: "warn" });
  }

  const clamped = Math.max(0, Math.min(100, score));
  return {
    score: clamped,
    band: bandForScore(clamped),
    voiceMatch: signal.voiceMatch,
    deepfakeSuspected: signal.deepfakeSuspected,
    reasons,
  };
}
