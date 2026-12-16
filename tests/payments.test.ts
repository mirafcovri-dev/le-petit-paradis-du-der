import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { prisma } from "@/lib/prisma";
import { changeBookingStatus, createBookingRequest } from "@/services/bookings";
import { createOwner } from "@/services/accounts";
import { createDepositCheckout } from "@/services/payments";
import { request, resetDatabase } from "./helpers";

// Valeurs factices : aucune requête ne part vers Stripe dans ces tests.
const SECRET = "whsec_valeur_de_test";
const signer = new Stripe("sk_test_factice");

async function send(event: object, secret = SECRET) {
  const payload = JSON.stringify(event);
  const signature = signer.webhooks.generateTestHeaderString({ payload, secret });
  const call = webhook as unknown as (r: Request) => Promise<Response>;
  return call(new Request("http://localhost:3000/api/stripe/webhook", { method: "POST", body: payload, headers: { "stripe-signature": signature } }));
}
const paid = (id: string, amount: number) => ({
  id, object: "event", type: "checkout.session.completed",
  data: { object: { id: "cs_test_1", object: "checkout.session", payment_status: "paid", amount_total: amount, currency: "eur", payment_intent: "pi_test_1" } },
});

async function bookingAwaitingPayment() {
  const owner = await createOwner({ name: "P", email: "p@example.com", password: "une phrase assez longue" });
  const { booking } = await createBookingRequest(request(10, 12));
  await changeBookingStatus(booking.id, "CONFIRMED", { userId: owner.id });
  const price = await prisma.bookingPrice.findUniqueOrThrow({ where: { bookingId: booking.id } });
  await prisma.payment.create({ data: { bookingId: booking.id, stripeSessionId: "cs_test_1", amountCents: price.depositCents } });
  return { id: booking.id, deposit: price.depositCents };
}
const state = async (id: string) => (await prisma.booking.findUniqueOrThrow({ where: { id } })).paymentStatus;

beforeEach(async () => {
  await resetDatabase();
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_factice");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
});
afterEach(() => vi.unstubAllEnvs());

describe("paiement de l'acompte", () => {
  it("reste désactivé tant que Stripe n'est pas configuré", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const { id } = await bookingAwaitingPayment();
    await expect(createDepositCheckout(id)).rejects.toMatchObject({ code: "CONFIG" });
  });

  it("ignore un message dont la signature est fausse", async () => {
    const { id, deposit } = await bookingAwaitingPayment();
    expect((await send(paid("evt_1", deposit), "whsec_autre")).status).toBe(400);
    expect(await state(id)).toBe("UNPAID");
  });

  it("enregistre l'acompte une seule fois, puis son remboursement", async () => {
    const { id, deposit } = await bookingAwaitingPayment();
    expect((await send(paid("evt_1", deposit))).status).toBe(200);
    expect((await send(paid("evt_1", deposit))).status).toBe(200);
    expect(await state(id)).toBe("DEPOSIT_PAID");
    expect(await prisma.auditLog.count({ where: { action: "payment.succeeded" } })).toBe(1);

    const refund = { id: "evt_2", object: "event", type: "charge.refunded", data: { object: { id: "ch_1", object: "charge", payment_intent: "pi_test_1", amount_refunded: deposit } } };
    expect((await send(refund)).status).toBe(200);
    expect(await state(id)).toBe("REFUNDED");
  });

  it("refuse un montant inattendu", async () => {
    const { id, deposit } = await bookingAwaitingPayment();
    vi.spyOn(console, "error").mockImplementationOnce(() => undefined);
    expect((await send(paid("evt_1", deposit - 1))).status).toBe(500);
    expect(await state(id)).toBe("UNPAID");
  });
});
