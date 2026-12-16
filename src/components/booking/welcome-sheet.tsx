import type { WelcomeSheet } from "@/services/welcome";

export function WelcomeSheetView({ sheet }: { sheet: WelcomeSheet }) {
  const codes = [
    ["Code de la boîte à clés", sheet.keyBoxCode],
    ["Réseau Wi-Fi", sheet.wifiName],
    ["Mot de passe Wi-Fi", sheet.wifiPassword],
  ].filter((c): c is [string, string] => Boolean(c[1]));
  const sections = [
    ["Adresse et itinéraire", sheet.address],
    ["Votre arrivée", sheet.arrival],
    ["Règlement du PRL", sheet.rules],
    ["Avant de partir", sheet.departure],
    ["Contacts utiles", sheet.contacts],
  ].filter((s): s is [string, string] => Boolean(s[1]));
  return (
    <div className="space-y-6">
      <p className="text-lg">Arrivée à partir de <strong>{sheet.checkInTime}</strong>, départ avant <strong>{sheet.checkOutTime}</strong>.</p>
      {codes.length > 0 && (
        <dl className="grid gap-4 rounded-xl bg-forest-soft p-5 sm:grid-cols-2">
          {codes.map(([label, value]) => (
            <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-mono text-xl font-semibold break-all">{value}</dd></div>
          ))}
        </dl>
      )}
      {sections.map(([title, text]) => (
        <section key={title}><h3 className="font-serif text-lg text-forest-deep">{title}</h3><p className="mt-1 break-words whitespace-pre-wrap">{text}</p></section>
      ))}
    </div>
  );
}
