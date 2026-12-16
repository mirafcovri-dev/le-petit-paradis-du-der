import { renderFeed } from "@/services/ical-feed";

export const dynamic = "force-dynamic";

/** Flux iCal lu par Airbnb. Adresse secrète, révocable dans l'administration. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const calendar = await renderFeed(token.replace(/\.ics$/, ""));
  if (!calendar) return new Response("Calendrier introuvable", { status: 404 });
  return new Response(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="petit-paradis-du-der.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
