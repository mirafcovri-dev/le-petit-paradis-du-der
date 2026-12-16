import { json, route } from "@/lib/api";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, clientIp, readJson } from "@/lib/security/request";
import { bookingRequestSchema } from "@/lib/validation/booking";
import { parseOrThrow } from "@/lib/validation/common";
import { createBookingRequest } from "@/services/bookings";
import { guestToken } from "@/services/guest-access";

/** Dépôt d'une demande. Elle reste « en attente » jusqu'à la réponse des propriétaires. */
export const POST = route(async (request) => {
  assertSameOrigin(request);
  const input = parseOrThrow(bookingRequestSchema, await readJson(request));
  await enforceRateLimit("booking", clientIp(request.headers));
  const { booking } = await createBookingRequest(input);
  return json({ reference: booking.reference, status: booking.status, url: `/mon-sejour/${guestToken(booking)}` }, 201);
});
