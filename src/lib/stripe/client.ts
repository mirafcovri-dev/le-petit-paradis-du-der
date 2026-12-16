import Stripe from "stripe";
import { env } from "../env";
import { AppError } from "../errors";

let client: Stripe | undefined;

export function getStripe() {
  const config = env.stripe;
  if (!config) throw new AppError("CONFIG", "Le paiement en ligne n'est pas activé.");
  return { stripe: (client ??= new Stripe(config.secretKey)), webhookSecret: config.webhookSecret };
}
