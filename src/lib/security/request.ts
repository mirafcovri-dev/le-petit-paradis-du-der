import { AppError } from "../errors";

/** Dernière adresse ajoutée par le proxy le plus proche ; les précédentes peuvent être forgées. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "inconnue";
}

/** Protection CSRF des routes API : la requête doit venir de notre propre site. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let valid = false;
  try {
    valid = origin !== null && new URL(origin).host === host;
  } catch {
    valid = false;
  }
  if (!valid) throw new AppError("FORBIDDEN", "Requête refusée : origine non autorisée.");
}

/** Lit un corps JSON en bornant sa taille. */
export async function readJson(request: Request, maxBytes = 20_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new AppError("VALIDATION", "Requête trop volumineuse.");
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("VALIDATION", "Requête illisible.");
  }
}
