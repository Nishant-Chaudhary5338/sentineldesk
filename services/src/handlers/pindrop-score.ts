import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { callSignalSchema } from "../shared/schemas";
import { scoreCall } from "../scoring/pindropScore";
import { ok, parseBody, serverError } from "../shared/response";

/** POST /score — Pindrop-style risk assessment for a call. Stateless. */
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const parsed = parseBody(event.body, callSignalSchema);
  if (!parsed.ok) return parsed.response;
  try {
    return ok(scoreCall(parsed.data));
  } catch {
    return serverError("Scoring failed");
  }
};
