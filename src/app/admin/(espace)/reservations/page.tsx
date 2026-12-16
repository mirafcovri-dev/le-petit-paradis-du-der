import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { BookingCard } from "@/components/admin/booking-card";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { today } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { bookingInclude, expireStaleBookings } from "@/services/bookings";

export const metadata: Metadata = { title: "Réservations" };

const FILTERS = [
  { key: "attente", label: "En attente" },
  { key: "avenir", label: "À venir" },
  { key: "passees", label: "Passées" },
  { key: "closes", label: "Annulées et refusées" },
] as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  await requireAdmin();
  await expireStaleBookings();
  const now = today();
  const pendingCount = await prisma.booking.count({ where: { status: "PENDING" } });
  const { filtre } = await searchParams;
  const active = FILTERS.find((f) => f.key === filtre)?.key ?? (pendingCount ? "attente" : "avenir");
  const where: Record<(typeof FILTERS)[number]["key"], Prisma.BookingWhereInput> = {
    attente: { status: "PENDING" },
    avenir: { status: "CONFIRMED", departure: { gte: now } },
    passees: { status: "CONFIRMED", departure: { lt: now } },
    closes: { status: { in: ["CANCELLED", "REFUSED", "EXPIRED"] } },
  };
  const bookings = await prisma.booking.findMany({
    where: where[active],
    orderBy: { arrival: active === "passees" || active === "closes" ? "desc" : "asc" },
    include: bookingInclude,
    take: 100,
  });

  return (
    <>
      <PageTitle title="Réservations">
        <Link href="/admin/reservations/nouvelle" className="btn btn-primary max-sm:w-full">Ajouter une réservation</Link>
      </PageTitle>
      <nav aria-label="Filtrer les réservations" className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.key} href={`?filtre=${f.key}`} aria-current={f.key === active ? "page" : undefined} className="btn btn-outline btn-sm aria-[current=page]:bg-forest aria-[current=page]:text-white">
            {f.label}{f.key === "attente" && pendingCount > 0 ? ` (${pendingCount})` : ""}
          </Link>
        ))}
      </nav>
      {bookings.length ? <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{bookings.map((b) => <BookingCard key={b.id} booking={b} />)}</div> : <p className="card p-8 text-center text-muted">Aucune réservation dans cette liste.</p>}
      <p className="mt-6 text-sm text-muted">Les séjours réservés sur Airbnb se consultent dans le planning : Airbnb ne transmet que leurs dates.</p>
    </>
  );
}
