import type { APIGatewayProxyResultV2 } from "aws-lambda";
import { z } from "zod";

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

function json(statusCode: number, body: unknown): APIGatewayProxyResultV2 {
  return { statusCode, headers: CORS, body: JSON.stringify(body) };
}

export const ok = (body: unknown) => json(200, body);
export const created = (body: unknown) => json(201, body);
export const badRequest = (message: string, issues?: unknown) => json(400, { message, issues });
export const notFound = (message = "Not found") => json(404, { message });
export const serverError = (message = "Internal error") => json(500, { message });

/** Parse + Zod-validate a request body at the boundary. */
export function parseBody<T>(raw: string | undefined, schema: z.ZodType<T>):
  | { ok: true; data: T }
  | { ok: false; response: APIGatewayProxyResultV2 } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw ?? "{}");
  } catch {
    return { ok: false, response: badRequest("Invalid JSON body") };
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, response: badRequest("Validation failed", result.error.issues) };
  }
  return { ok: true, data: result.data };
}
