import { json, route } from "@/lib/api";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, clientIp, readJson } from "@/lib/security/request";
import { quoteSchema } from "@/lib/validation/booking";
import { parseOrThrow } from "@/lib/validation/common";
import { quoteStay } from "@/services/bookings";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await enforceRateLimit("quote", clientIp(request.headers));
  return json(await quoteStay(parseOrThrow(quoteSchema, await readJson(request))));
});
