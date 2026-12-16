/** Les montants sont des entiers en centimes : aucun calcul en virgule flottante. */
const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const euroRound = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatCents = (cents: number) => (cents % 100 === 0 ? euroRound : euro).format(cents / 100);

/** "89,90" ou "89.9" → 8990. Renvoie null si la saisie n'est pas un montant positif valide. */
export function parseEuros(input: string): number | null {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(input.replace(/[\s€]/g, ""));
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export const centsToInput = (cents: number) => `${Math.floor(cents / 100)}${cents % 100 ? `,${String(cents % 100).padStart(2, "0")}` : ""}`;

/** Pourcentage entier d'un montant, arrondi au centime le plus proche. */
export const percentOf = (cents: number, percent: number) => Math.floor((cents * percent + 50) / 100);
