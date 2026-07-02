import { describe, it, expect } from "vitest";
import { bandForScore, callSchema } from "./types";
import { buildIncomingCall } from "./mockEventSource";
import { presetById } from "./presets";

describe("bandForScore", () => {
  it.each([
    [0, "safe"],
    [29, "safe"],
    [30, "caution"],
    [59, "caution"],
    [60, "danger"],
    [84, "danger"],
    [85, "critical"],
    [100, "critical"],
  ])("maps score %i to band %s", (score, band) => {
    expect(bandForScore(score)).toBe(band);
  });
});

describe("callSchema (Zod boundary)", () => {
  it("accepts a call built from a preset", () => {
    const call = buildIncomingCall(presetById("trusted"));
    expect(() => callSchema.parse(call)).not.toThrow();
  });

  it("rejects an out-of-range risk score", () => {
    const call = buildIncomingCall(presetById("fraud"));
    const bad = { ...call, risk: { ...call.risk, score: 200 } };
    expect(() => callSchema.parse(bad)).toThrow();
  });
});
