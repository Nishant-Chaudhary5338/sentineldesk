import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { handler } from "./create-call";
import type { CallSignal } from "../shared/schemas";

const ddbMock = mockClient(DynamoDBDocumentClient);
const ebMock = mockClient(EventBridgeClient);

const base: CallSignal = {
  claimedName: "Amelia Hart",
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

const evt = (signal: Partial<CallSignal>): APIGatewayProxyEventV2 =>
  ({ body: JSON.stringify({ ...base, ...signal }) }) as APIGatewayProxyEventV2;

describe("create-call handler", () => {
  beforeEach(() => {
    ddbMock.reset();
    ebMock.reset();
    ddbMock.on(PutCommand).resolves({});
    ebMock.on(PutEventsCommand).resolves({ FailedEntryCount: 0 });
  });

  it("persists the call record and publishes a CallScored event", async () => {
    const res = await handler(evt({}));
    expect(res).toMatchObject({ statusCode: 201 });
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(1); // call record only
    expect(ebMock.commandCalls(PutEventsCommand)).toHaveLength(1); // fan-out handled downstream
  });

  it("publishes the scored record in the event detail", async () => {
    await handler(evt({ voiceMatch: 20, aniVerified: false, trunkReputation: "flagged", lineType: "voip" }));
    const call = ebMock.commandCalls(PutEventsCommand)[0]!;
    const detail = JSON.parse(call.args[0].input.Entries![0]!.Detail!);
    expect(detail.risk.band).toBe("critical");
    expect(detail.id).toMatch(/^call_/);
  });

  it("rejects an invalid signal with 400 and publishes nothing", async () => {
    const res = await handler({ body: JSON.stringify({ claimedName: "x" }) } as APIGatewayProxyEventV2);
    expect(res).toMatchObject({ statusCode: 400 });
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
    expect(ebMock.commandCalls(PutEventsCommand)).toHaveLength(0);
  });
});
