import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { SQSEvent } from "aws-lambda";
import { handler } from "./queue-writer";
import type { CallRecord } from "../shared/schemas";

const ddbMock = mockClient(DynamoDBDocumentClient);

const callRecord: CallRecord = {
  id: "call_abc",
  createdAt: 1_700_000_000_000,
  signal: {
    claimedName: "Amelia Hart",
    ani: "14155550142",
    dnis: "18005550000",
    sipTrunk: "unverified-wholesale-07",
    carrier: "Unknown",
    lineType: "voip",
    region: "masked",
    voiceMatch: 22,
    deepfakeSuspected: false,
    aniVerified: false,
    trunkReputation: "flagged",
    geoAnomaly: false,
    callVelocity: 4,
    priorFraudFlags: 2,
  },
  risk: { score: 100, band: "critical", voiceMatch: 22, deepfakeSuspected: false, reasons: [] },
};

// SQS body as delivered by SNS wrapping an EventBridge event.
const snsWrappedRecord = (record: CallRecord) =>
  JSON.stringify({ Type: "Notification", Message: JSON.stringify({ detail: record }) });

const sqsEvent = (bodies: string[]): SQSEvent =>
  ({ Records: bodies.map((body, i) => ({ messageId: `m${i}`, body })) }) as SQSEvent;

describe("queue-writer handler", () => {
  beforeEach(() => {
    ddbMock.reset();
    ddbMock.on(PutCommand).resolves({});
  });

  it("writes an open fraud event from an SNS-wrapped EventBridge message", async () => {
    const res = await handler(sqsEvent([snsWrappedRecord(callRecord)]));
    expect(res.batchItemFailures).toHaveLength(0);
    const put = ddbMock.commandCalls(PutCommand)[0]!;
    const item = put.args[0].input.Item!;
    expect(item.callId).toBe("call_abc");
    expect(item.status).toBe("open");
    expect(item.risk.band).toBe("critical");
  });

  it("reports a batch failure for a malformed message without dropping the batch", async () => {
    const res = await handler(sqsEvent([snsWrappedRecord(callRecord), "not-json"]));
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(1); // the valid one still wrote
    expect(res.batchItemFailures).toEqual([{ itemIdentifier: "m1" }]);
  });
});
