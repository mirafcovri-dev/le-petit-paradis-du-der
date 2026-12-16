import type { BookingStatus, PaymentStatus } from "@/generated/prisma/enums";

export const STATUS: Record<BookingStatus, { label: string; className: string }> = {
  PENDING: { label: "En attente", className: "bg-amber-soft text-amber-ink" },
  CONFIRMED: { label: "Confirmée", className: "bg-forest-soft text-forest-deep" },
  CANCELLED: { label: "Annulée", className: "bg-sand text-muted" },
  REFUSED: { label: "Refusée", className: "bg-danger-soft text-danger" },
  EXPIRED: { label: "Expirée", className: "bg-sand text-muted" },
};

export const PAYMENT: Record<PaymentStatus, string> = {
  UNPAID: "Acompte non réglé",
  PROCESSING: "Paiement commencé, non finalisé",
  DEPOSIT_PAID: "Acompte reçu",
  FAILED: "Paiement échoué",
  REFUNDED: "Acompte remboursé",
};

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
export const guestsLabel = (b: { adults: number; children: number }) => `${plural(b.adults, "adulte")}${b.children ? `, ${plural(b.children, "enfant")}` : ""}`;
