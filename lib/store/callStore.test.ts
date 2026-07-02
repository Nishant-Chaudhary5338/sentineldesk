import { describe, it, expect, beforeEach } from "vitest";
import { useCallStore } from "./callStore";

const reset = () =>
  useCallStore.setState({
    status: "idle",
    activeCall: null,
    transcript: [],
    muted: false,
    events: [],
    history: [],
  });

const s = () => useCallStore.getState();

describe("call state machine", () => {
  beforeEach(reset);

  it("rings on an incoming simulated call", () => {
    s().simulateIncoming("trusted");
    expect(s().status).toBe("ringing");
    expect(s().activeCall?.caller.claimedName).toBe("Amelia Hart");
  });

  it("ignores a second incoming call while one is active", () => {
    s().simulateIncoming("trusted");
    s().simulateIncoming("fraud");
    expect(s().activeCall?.risk.band).toBe("safe"); // still the first call
  });

  it("transitions ringing → connected → onHold → connected", () => {
    s().simulateIncoming("elevated");
    s().answer();
    expect(s().status).toBe("connected");
    s().hold();
    expect(s().status).toBe("onHold");
    s().resume();
    expect(s().status).toBe("connected");
  });

  it("ignores illegal transitions (hold before answer)", () => {
    s().simulateIncoming("trusted");
    s().hold();
    expect(s().status).toBe("ringing"); // hold only valid when connected
  });

  it("raises a fraud event when a high-risk call ends", () => {
    s().simulateIncoming("fraud");
    s().answer();
    s().end();
    expect(s().status).toBe("idle");
    expect(s().events).toHaveLength(1);
    expect(s().events[0].status).toBe("open");
    expect(s().history).toHaveLength(1);
  });

  it("does NOT raise an event for a low-risk call", () => {
    s().simulateIncoming("trusted");
    s().answer();
    s().end();
    expect(s().events).toHaveLength(0);
    expect(s().history).toHaveLength(1);
  });

  it("toggles mute only while on a live call", () => {
    s().toggleMute();
    expect(s().muted).toBe(false); // idle → no-op
    s().simulateIncoming("trusted");
    s().answer();
    s().toggleMute();
    expect(s().muted).toBe(true);
  });

  it("updates a fraud event status via setEventStatus", () => {
    s().simulateIncoming("deepfake");
    s().answer();
    s().end();
    const id = s().events[0].id;
    s().setEventStatus(id, "confirmed");
    expect(s().events[0].status).toBe("confirmed");
  });
});
