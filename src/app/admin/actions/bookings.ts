"use server";

import { redirect } from "next/navigation";
import { runAdmin, type ActionState } from "@/lib/admin-action";
import { formatCents } from "@/lib/money";
import { blockSchema, idSchema, notesSchema, reasonSchema } from "@/lib/validation/admin";
import { manualBookingSchema } from "@/lib/validation/booking";
import { parseOrThrow } from "@/lib/validation/common";
import { createBlock, deleteBlock } from "@/services/blocks";
import { changeBookingStatus, createManualBooking, updateInternalNotes } from "@/services/bookings";
import { refundDeposit, setDepositReceived } from "@/services/payments";

const read = (form: FormData) => Object.fromEntries(form);
const mailNote = (sent: boolean) => (sent ? " Le voyageur a été prévenu par e-mail." : " Aucun e-mail n'est parti : pensez à prévenir le voyageur vous-même.");

export async function confirmBooking(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { id } = parseOrThrow(idSchema, read(form));
    const { emailSent } = await changeBookingStatus(id, "CONFIRMED", { userId: user.id });
    return `Réservation confirmée.${mailNote(emailSent)}`;
  });
}

export async function refuseBooking(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { id, reason } = parseOrThrow(reasonSchema, read(form));
    const { emailSent } = await changeBookingStatus(id, "REFUSED", { userId: user.id, reason });
    return `Demande refusée, les dates sont de nouveau libres.${mailNote(emailSent)}`;
  });
}

export async function cancelBooking(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { id, reason } = parseOrThrow(reasonSchema, read(form));
    const { emailSent } = await changeBookingStatus(id, "CANCELLED", { userId: user.id, reason });
    return `Réservation annulée, les dates sont de nouveau libres.${mailNote(emailSent)}`;
  });
}

export async function saveNotes(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const { id, notes } = parseOrThrow(notesSchema, read(form));
    await updateInternalNotes(id, notes, user.id);
    return "Notes enregistrées.";
  });
}

export async function addManualBooking(_: ActionState, form: FormData) {
  let createdId = "";
  const result = await runAdmin(async (user) => {
    const f = read(form);
    const guest = { firstName: f.firstName, lastName: f.lastName, email: f.email, phone: f.phone };
    const input = parseOrThrow(manualBookingSchema, { ...f, guest, withCleaning: f.withCleaning === "on" });
    const booking = await createManualBooking(input, user.id);
    createdId = booking.id;
    return `Réservation ajoutée (${formatCents(booking.price?.totalCents ?? 0)}).`;
  });
  if (createdId) redirect(`/admin/reservations/${createdId}`);
  return result;
}

export async function markDepositReceived(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    const received = form.get("received") === "true";
    await setDepositReceived(parseOrThrow(idSchema, read(form)).id, received, user.id);
    return received ? "Acompte noté comme reçu." : "Acompte noté comme non réglé.";
  });
}

export async function refundBookingDeposit(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await refundDeposit(parseOrThrow(idSchema, read(form)).id, user.id);
    return "Remboursement demandé à Stripe. L'état se mettra à jour dès sa confirmation.";
  });
}

export async function addBlock(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await createBlock(parseOrThrow(blockSchema, read(form)), user.id);
    return "Dates bloquées.";
  });
}

export async function removeBlock(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await deleteBlock(parseOrThrow(idSchema, read(form)).id, user.id);
    return "Blocage supprimé, les dates sont de nouveau libres.";
  });
}
