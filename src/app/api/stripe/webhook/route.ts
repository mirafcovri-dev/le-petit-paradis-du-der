import type Stripe from "stripe";
import { json, route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { getStripe } from "@/lib/stripe/client";
import { handleStripeEvent } from "@/services/payments";

/** Appelée par Stripe. La signature prouve l'origine : pas de contrôle de session ici. */
export const POST = route(async (request) => {
  const { stripe, webhookSecret } = getStripe();
  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, request.headers.get("stripe-signature") ?? "", webhookSecret);
  } catch {
    throw new AppError("VALIDATION", "Signature Stripe invalide.");
  }
  await handleStripeEvent(event);
  return json({ received: true });
});
