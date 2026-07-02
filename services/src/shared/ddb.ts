import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

/**
 * Shared DynamoDB document client. When AWS_ENDPOINT_URL is set (LocalStack),
 * it points there; in real AWS the SDK resolves the endpoint normally.
 */
const endpoint = process.env.AWS_ENDPOINT_URL;

const base = new DynamoDBClient({
  region: process.env.AWS_REGION ?? "us-east-1",
  ...(endpoint ? { endpoint } : {}),
});

export const ddb = DynamoDBDocumentClient.from(base, {
  marshallOptions: { removeUndefinedValues: true },
});

export const TABLES = {
  calls: process.env.CALLS_TABLE ?? "sentineldesk-calls",
  fraudEvents: process.env.FRAUD_EVENTS_TABLE ?? "sentineldesk-fraud-events",
} as const;
