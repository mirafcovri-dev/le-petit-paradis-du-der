import { json, route } from "@/lib/api";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { safeEqual } from "@/lib/security/crypto";
import { runPeriodicTasks } from "@/services/maintenance";

export const dynamic = "force-dynamic";

/** Pour un planificateur externe. Inutile si le serveur Node tourne en continu. */
export const GET = route(async (request) => {
  const provided = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!env.cronSecret || !safeEqual(provided, env.cronSecret)) throw new AppError("UNAUTHORIZED", "Accès refusé.");
  return json(await runPeriodicTasks());
});
