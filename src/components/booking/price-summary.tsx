import { formatCents } from "@/lib/money";
import type { Quote } from "@/lib/pricing/quote";

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "text-lg font-semibold text-forest-deep" : ""}`}>
      <dt>{label}</dt>
      <dd className="text-right whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );
}

export function PriceSummary({ quote, demo }: { quote: Quote; demo: boolean }) {
  return (
    <div>
      <dl className="space-y-2">
        {quote.breakdown.length === 0 && <Row label={`Hébergement, ${quote.nights} nuit${quote.nights > 1 ? "s" : ""}`} value={formatCents(quote.accommodationCents)} />}
        {quote.breakdown.map((line) => (
          <Row key={line.label} label={`${line.nights} nuit${line.nights > 1 ? "s" : ""} × ${formatCents(line.pricePerNightCents)}, ${line.label.toLowerCase()}`} value={formatCents(line.totalCents)} />
        ))}
        <Row label="Ménage de fin de séjour" value={quote.cleaningCents ? formatCents(quote.cleaningCents) : "Non inclus"} />
        <Row label="Taxe de séjour" value={formatCents(quote.touristTaxCents)} />
        <div className="border-t border-sand-deep pt-3">
          <Row strong label="Total" value={formatCents(quote.totalCents)} />
        </div>
        <Row label={`Acompte (${quote.depositPercent} %)`} value={formatCents(quote.depositCents)} />
        <Row label="Solde restant" value={formatCents(quote.balanceCents)} />
      </dl>
      {demo && <DemoPricingNote className="mt-4" />}
    </div>
  );
}

export function DemoPricingNote({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-xl bg-amber-soft px-4 py-3 text-sm text-amber-ink ${className}`}>
      <strong>Tarifs de démonstration.</strong> Ces montants sont fictifs et n&apos;engagent pas les propriétaires.
    </p>
  );
}
