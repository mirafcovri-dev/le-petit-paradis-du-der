import { json, route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin, clientIp, readJson } from "@/lib/security/request";
import { findBookingByToken } from "@/services/guest-access";
import { createDepositCheckout } from "@/services/payments";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await enforceRateLimit("checkout", clientIp(request.headers));
  const body = (await readJson(request)) as { token?: unknown } | null;
  const booking = typeof body?.token === "string" ? await findBookingByToken(body.token) : null;
  if (!booking) throw new AppError("NOT_FOUND", "Ce séjour n'existe pas.");
  return json({ url: await createDepositCheckout(booking.id) });
});
