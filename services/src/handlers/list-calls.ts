import type { APIGatewayProxyResultV2 } from "aws-lambda";
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES } from "../shared/ddb";
import { ok, serverError } from "../shared/response";
import type { CallRecord } from "../shared/schemas";

/** GET /calls — recent scored calls, newest first. */
export const handler = async (): Promise<APIGatewayProxyResultV2> => {
  try {
    const res = await ddb.send(new ScanCommand({ TableName: TABLES.calls, Limit: 50 }));
    const items = ((res.Items ?? []) as CallRecord[]).sort((a, b) => b.createdAt - a.createdAt);
    return ok({ items, count: items.length });
  } catch {
    return serverError("Failed to list calls");
  }
};
