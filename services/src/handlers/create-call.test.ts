import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { handler } from "./create-call";
import type { CallSignal } from "../shared/schemas";

const ddbMock = mockClient(DynamoDBDocumentClient);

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
    ddbMock.on(PutCommand).resolves({});
  });

  it("persists a low-risk call without raising a fraud event", async () => {
    const res = await handler(evt({}));
    expect(res).toMatchObject({ statusCode: 201 });
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(1); // call only, no event
  });

  it("persists a high-risk call AND raises a fraud event", async () => {
    const res = await handler(
      evt({ voiceMatch: 20, aniVerified: false, trunkReputation: "flagged", lineType: "voip" }),
    );
    expect(res).toMatchObject({ statusCode: 201 });
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(2); // call + fraud event
  });

  it("rejects an invalid signal with 400", async () => {
    const res = await handler({ body: JSON.stringify({ claimedName: "x" }) } as APIGatewayProxyEventV2);
    expect(res).toMatchObject({ statusCode: 400 });
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(0);
  });

  it("returns the scored record in the response body", async () => {
    const res = await handler(evt({}));
    const body = JSON.parse((res as { body: string }).body);
    expect(body.id).toMatch(/^call_/);
    expect(body.risk.band).toBe("safe");
  });
});
