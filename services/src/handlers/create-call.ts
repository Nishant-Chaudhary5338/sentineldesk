import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { callSignalSchema, type CallRecord } from "../shared/schemas";
import { scoreCall } from "../scoring/pindropScore";
import { ddb, TABLES } from "../shared/ddb";
import { publishCallScored } from "../shared/events";
import { created, parseBody, serverError } from "../shared/response";

/**
 * POST /calls — score a call, persist the record, and publish a CallScored
 * event. The event-driven pipeline (EventBridge rule → SNS → SQS → queue-writer)
 * owns fraud-queue persistence, so scoring stays decoupled from alerting.
 */
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const parsed = parseBody(event.body, callSignalSchema);
  if (!parsed.ok) return parsed.response;

  const signal = parsed.data;
  const risk = scoreCall(signal);
  const record: CallRecord = { id: `call_${randomUUID()}`, createdAt: Date.now(), signal, risk };

  try {
    await ddb.send(new PutCommand({ TableName: TABLES.calls, Item: record }));
    await publishCallScored(record);
    return created(record);
  } catch {
    return serverError("Failed to persist call");
  }
};
