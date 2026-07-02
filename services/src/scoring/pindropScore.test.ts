import { describe, it, expect } from "vitest";
import { scoreCall } from "./pindropScore";
import type { CallSignal } from "../shared/schemas";

const base: CallSignal = {
  claimedName: "Test Caller",
  ani: "14155550142",
  dnis: "18005550000",
  sipTrunk: "twilio-us-west-2",
  carrier: "Verizon",
  lineType: "mobile",
  region: "SF, CA",
  voiceMatch: 97,
  deepfakeSuspected: false,
  aniVerified: true,
  trunkReputation: "trusted",
  geoAnomaly: false,
  callVelocity: 1,
  priorFraudFlags: 0,
};

const signal = (over: Partial<CallSignal>): CallSignal => ({ ...base, ...over });

describe("scoreCall", () => {
  it("scores a trusted caller as low risk", () => {
    const r = scoreCall(base);
    expect(r.band).toBe("safe");
    expect(r.score).toBeLessThan(30);
    expect(r.reasons.some((x) => x.id === "voice-match")).toBe(true);
  });

  it("scores a voice-mismatch + spoofed + flagged-trunk call as critical", () => {
    const r = scoreCall(
      signal({ voiceMatch: 22, aniVerified: false, trunkReputation: "flagged", lineType: "voip", callVelocity: 4, priorFraudFlags: 2 }),
    );
    expect(r.band).toBe("critical");
    expect(r.score).toBeGreaterThanOrEqual(85);
    const ids = r.reasons.map((x) => x.id);
    expect(ids).toContain("voice-mismatch");
    expect(ids).toContain("ani-spoof");
    expect(ids).toContain("trunk");
  });

  it("flags a synthetic voice as critical with a deepfake reason", () => {
    const r = scoreCall(signal({ deepfakeSuspected: true, voiceMatch: 34, geoAnomaly: true, lineType: "voip", trunkReputation: "unknown" }));
    expect(r.deepfakeSuspected).toBe(true);
    expect(r.reasons.some((x) => x.id === "deepfake")).toBe(true);
    expect(r.band).toBe("critical");
  });

  it("scores a partial-match VoIP call as elevated (caution)", () => {
    const r = scoreCall(signal({ voiceMatch: 71, lineType: "voip", trunkReputation: "unknown" }));
    expect(r.band).toBe("caution");
    expect(r.reasons.some((x) => x.id === "voice-partial")).toBe(true);
  });

  it("clamps the score to 100", () => {
    const r = scoreCall(
      signal({ voiceMatch: 5, deepfakeSuspected: true, aniVerified: false, trunkReputation: "flagged", lineType: "voip", geoAnomaly: true, callVelocity: 9, priorFraudFlags: 5 }),
    );
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.band).toBe("critical");
  });

  it("preserves the raw voiceMatch in the assessment", () => {
    expect(scoreCall(signal({ voiceMatch: 63 })).voiceMatch).toBe(63);
  });
});
