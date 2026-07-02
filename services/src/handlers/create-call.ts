import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { callSignalSchema, type CallRecord } from "../shared/schemas";
import { scoreCall } from "../scoring/pindropScore";
import { ddb, TABLES } from "../shared/ddb";
import { created, parseBody, serverError } from "../shared/response";

/**
 * POST /calls — score a call, persist it, and (for high-risk calls) raise a
 * fraud event into the review-queue table. Phase 3 makes the event fan-out
 * fully event-driven via EventBridge → SNS/SQS; this is the synchronous seed.
 */
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const parsed = parseBody(event.body, callSignalSchema);
  if (!parsed.ok) return parsed.response;

  const signal = parsed.data;
  const risk = scoreCall(signal);
  const record: CallRecord = { id: `call_${randomUUID()}`, createdAt: Date.now(), signal, risk };

  try {
    await ddb.send(new PutCommand({ TableName: TABLES.calls, Item: record }));

    if (risk.band === "danger" || risk.band === "critical") {
      await ddb.send(
        new PutCommand({
          TableName: TABLES.fraudEvents,
          Item: {
            id: `evt_${randomUUID()}`,
            callId: record.id,
            createdAt: record.createdAt,
            status: "open",
            signal,
            risk,
          },
        }),
      );
    }

    return created(record);
  } catch {
    return serverError("Failed to persist call");
  }
};
