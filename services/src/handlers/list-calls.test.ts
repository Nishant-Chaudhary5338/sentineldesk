import { describe, it, expect, beforeEach } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { handler } from "./list-calls";

const ddbMock = mockClient(DynamoDBDocumentClient);

describe("list-calls handler", () => {
  beforeEach(() => ddbMock.reset());

  it("returns calls newest-first", async () => {
    ddbMock.on(ScanCommand).resolves({
      Items: [
        { id: "call_a", createdAt: 100 },
        { id: "call_b", createdAt: 300 },
        { id: "call_c", createdAt: 200 },
      ],
    });
    const res = await handler();
    const body = JSON.parse((res as { body: string }).body);
    expect(body.count).toBe(3);
    expect(body.items.map((i: { id: string }) => i.id)).toEqual(["call_b", "call_c", "call_a"]);
  });

  it("returns an empty list when the table is empty", async () => {
    ddbMock.on(ScanCommand).resolves({ Items: [] });
    const res = await handler();
    const body = JSON.parse((res as { body: string }).body);
    expect(body).toEqual({ items: [], count: 0 });
  });

  it("returns 500 when the scan fails", async () => {
    ddbMock.on(ScanCommand).rejects(new Error("ddb down"));
    const res = await handler();
    expect(res).toMatchObject({ statusCode: 500 });
  });
});
