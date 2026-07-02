import type { SQSEvent, SQSBatchResponse } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { callRecordSchema, type CallRecord } from "../shared/schemas";
import { ddb, TABLES } from "../shared/ddb";

/**
 * Drains the fraud-review SQS queue (fed by EventBridge → SNS). Each message
 * wraps a high-risk CallScored event; we unwrap it and persist a fraud event
 * into the review-queue table. Returns partial batch failures so only failed
 * messages are retried.
 */
export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: { itemIdentifier: string }[] = [];

  for (const message of event.Records) {
    try {
      const record = unwrapCallRecord(message.body);
      await ddb.send(
        new PutCommand({
          TableName: TABLES.fraudEvents,
          Item: {
            id: `evt_${randomUUID()}`,
            callId: record.id,
            createdAt: record.createdAt,
            status: "open",
            signal: record.signal,
            risk: record.risk,
          },
        }),
      );
    } catch {
      batchItemFailures.push({ itemIdentifier: message.messageId });
    }
  }

  return { batchItemFailures };
};

/** Unwrap SNS envelope → EventBridge event → CallScored detail (validated). */
function unwrapCallRecord(body: string): CallRecord {
  const outer = JSON.parse(body) as Record<string, unknown>;
  const ebEvent =
    typeof outer.Message === "string" ? (JSON.parse(outer.Message) as Record<string, unknown>) : outer;
  const detail = (ebEvent.detail as unknown) ?? ebEvent;
  return callRecordSchema.parse(detail);
}
