import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { formatDateShort, nightsBetween } from "@/lib/dates";
import { guestsLabel, plural } from "@/lib/labels";
import { formatCents } from "@/lib/money";
import type { BookingWithDetails } from "@/services/bookings";
import { DemoBadge, StatusBadge } from "./ui";

export function BookingCard({ booking: b }: { booking: BookingWithDetails }) {
  return (
    <Link href={`/admin/reservations/${b.id}`} className="card flex items-center gap-4 p-4 transition-colors hover:border-forest/50 sm:p-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={b.status} />
          {b.isDemo && <DemoBadge />}
        </div>
        <p className="mt-2 text-lg font-semibold break-words">{b.guest.firstName} {b.guest.lastName}</p>
        <p className="text-muted">
          {formatDateShort(b.arrival)} → {formatDateShort(b.departure)} {b.departure.slice(0, 4)}, {plural(nightsBetween(b.arrival, b.departure), "nuit")}
        </p>
        <p className="text-muted">{guestsLabel(b)}{b.price ? `, ${formatCents(b.price.totalCents)}` : ""}</p>
      </div>
      <ChevronRight aria-hidden className="shrink-0 text-muted" />
    </Link>
  );
}
