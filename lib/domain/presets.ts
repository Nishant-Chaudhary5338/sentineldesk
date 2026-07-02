import type { Caller, Customer, FraudReason, RiskAssessment } from "./types";
import { bandForScore } from "./types";

/**
 * Scenario presets that drive the "Simulate call" panel. Each preset stands in
 * for what a real Pindrop scorer + telephony feed would deliver, so the whole
 * UI + event pipeline can be exercised without a phone.
 */
export type PresetId = "trusted" | "elevated" | "fraud" | "deepfake";

export type CallPreset = {
  id: PresetId;
  label: string;
  blurb: string;
  caller: Caller;
  customer: Customer;
  risk: RiskAssessment;
  script: { speaker: "caller" | "agent"; text: string }[];
};

function assess(
  score: number,
  voiceMatch: number,
  deepfakeSuspected: boolean,
  reasons: FraudReason[],
): RiskAssessment {
  return { score, band: bandForScore(score), voiceMatch, deepfakeSuspected, reasons };
}

export const PRESETS: CallPreset[] = [
  {
    id: "trusted",
    label: "Trusted caller",
    blurb: "Enrolled voice matches, mobile line, clean history.",
    caller: {
      claimedName: "Amelia Hart",
      phone: "+1 (415) 555-0142",
      ani: "14155550142",
      dnis: "18005550000",
      sipTrunk: "twilio-us-west-2",
      carrier: "Verizon Wireless",
      lineType: "mobile",
      region: "San Francisco, CA",
    },
    customer: {
      accountId: "ACT-88213",
      name: "Amelia Hart",
      tenureYears: 6,
      lastVerifiedAt: "2 days ago",
      openDisputes: 0,
      priorFraudFlags: 0,
    },
    risk: assess(11, 97, false, [
      { id: "voice-match", label: "Voiceprint match", detail: "97% match to enrolled voice", severity: "info" },
      { id: "line", label: "Mobile line", detail: "Verizon Wireless, low-risk carrier", severity: "info" },
      { id: "history", label: "Clean history", detail: "No prior fraud flags in 6 years", severity: "info" },
    ]),
    script: [
      { speaker: "caller", text: "Hi, this is Amelia — I wanted to check a charge on my account." },
      { speaker: "agent", text: "Happy to help, Amelia. I can see your account is verified." },
      { speaker: "caller", text: "Great, it's the pending one from yesterday." },
    ],
  },
  {
    id: "elevated",
    label: "Elevated risk",
    blurb: "New device, partial voice match — verify before acting.",
    caller: {
      claimedName: "Daniel Okonkwo",
      phone: "+1 (312) 555-0197",
      ani: "13125550197",
      dnis: "18005550000",
      sipTrunk: "bandwidth-us-central",
      carrier: "Google Voice",
      lineType: "voip",
      region: "Chicago, IL",
    },
    customer: {
      accountId: "ACT-40912",
      name: "Daniel Okonkwo",
      tenureYears: 3,
      lastVerifiedAt: "3 weeks ago",
      openDisputes: 1,
      priorFraudFlags: 0,
    },
    risk: assess(48, 71, false, [
      { id: "voice-partial", label: "Partial voice match", detail: "71% — below 85% auto-pass threshold", severity: "warn" },
      { id: "voip", label: "VoIP origin", detail: "Google Voice number, moderate risk", severity: "warn" },
      { id: "dispute", label: "Open dispute", detail: "1 unresolved dispute on file", severity: "info" },
    ]),
    script: [
      { speaker: "caller", text: "Yeah hi, I need to reset my password and update my email." },
      { speaker: "agent", text: "I can help with that after a couple of security questions." },
    ],
  },
  {
    id: "fraud",
    label: "Likely fraud",
    blurb: "Voice mismatch, spoofed ANI, high-risk trunk.",
    caller: {
      claimedName: "Amelia Hart",
      phone: "+1 (415) 555-0142",
      ani: "14155550142",
      dnis: "18005550000",
      sipTrunk: "unverified-wholesale-07",
      carrier: "Unknown (wholesale)",
      lineType: "voip",
      region: "Origin masked",
    },
    customer: {
      accountId: "ACT-88213",
      name: "Amelia Hart",
      tenureYears: 6,
      lastVerifiedAt: "2 days ago",
      openDisputes: 0,
      priorFraudFlags: 2,
    },
    risk: assess(88, 22, false, [
      { id: "voice-mismatch", label: "Voice mismatch", detail: "22% match — does not match enrolled voice", severity: "critical" },
      { id: "ani-spoof", label: "ANI likely spoofed", detail: "Calling number does not trace to carrier", severity: "critical" },
      { id: "trunk", label: "High-risk SIP trunk", detail: "Unverified wholesale trunk, seen in prior fraud", severity: "critical" },
      { id: "velocity", label: "Call velocity", detail: "4th call to this account today", severity: "warn" },
    ]),
    script: [
      { speaker: "caller", text: "Hi, I'm Amelia Hart. I forgot my password, can you reset it and wire my balance out?" },
      { speaker: "agent", text: "I'll need to verify a few details before any changes." },
      { speaker: "caller", text: "I don't have time for that, just do it please." },
    ],
  },
  {
    id: "deepfake",
    label: "Synthetic voice",
    blurb: "Deepfake / TTS artifacts detected in the audio.",
    caller: {
      claimedName: "Robert Vance",
      phone: "+1 (206) 555-0175",
      ani: "12065550175",
      dnis: "18005550000",
      sipTrunk: "sip-gateway-eu-03",
      carrier: "Unknown",
      lineType: "voip",
      region: "Routed via EU gateway",
    },
    customer: {
      accountId: "ACT-55107",
      name: "Robert Vance",
      tenureYears: 9,
      lastVerifiedAt: "5 months ago",
      openDisputes: 0,
      priorFraudFlags: 1,
    },
    risk: assess(93, 34, true, [
      { id: "deepfake", label: "Deepfake suspected", detail: "Synthetic-speech artifacts in spectral analysis", severity: "critical" },
      { id: "voice-mismatch", label: "Voice mismatch", detail: "34% match to enrolled voice", severity: "critical" },
      { id: "geo", label: "Geo anomaly", detail: "Routed through EU gateway, account is US-based", severity: "warn" },
    ]),
    script: [
      { speaker: "caller", text: "This is Robert Vance. I authorize a transfer to a new external account." },
      { speaker: "agent", text: "Thank you. One moment while I confirm the request." },
    ],
  },
];

export function presetById(id: PresetId): CallPreset {
  const found = PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown preset: ${id}`);
  return found;
}
