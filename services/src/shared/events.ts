import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import type { CallRecord } from "./schemas";

const endpoint = process.env.AWS_ENDPOINT_URL;

export const eventBridge = new EventBridgeClient({
  region: process.env.AWS_REGION ?? "us-east-1",
  ...(endpoint ? { endpoint } : {}),
});

export const EVENT_BUS = process.env.EVENT_BUS ?? "default";
export const EVENT_SOURCE = "sentineldesk.calls";
export const EVENT_DETAIL_TYPE = "CallScored";

/**
 * Publish a CallScored event. An EventBridge rule filters high-risk bands
 * (danger|critical) and fans them out to SNS → SQS → the queue-writer Lambda,
 * decoupling scoring from fraud-queue persistence.
 */
export async function publishCallScored(record: CallRecord): Promise<void> {
  await eventBridge.send(
    new PutEventsCommand({
      Entries: [
        {
          EventBusName: EVENT_BUS,
          Source: EVENT_SOURCE,
          DetailType: EVENT_DETAIL_TYPE,
          Detail: JSON.stringify(record),
        },
      ],
    }),
  );
}
