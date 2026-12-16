import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { closeSession, findSessionUser } from "@/services/accounts";
import { env } from "./env";
import { SESSION_COOKIE } from "./session-cookie";

export const readSessionToken = async () => (await cookies()).get(SESSION_COOKIE)?.value;

export async function writeSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: env.isProduction, sameSite: "lax", path: "/", expires: expiresAt });
}

export async function endSession() {
  const token = await readSessionToken();
  if (token) await closeSession(token);
  (await cookies()).delete(SESSION_COOKIE);
}

/** Propriétaire connecté, ou null. Mémorisé le temps d'une requête. */
export const getCurrentUser = cache(async () => findSessionUser(await readSessionToken()));

/** À appeler en tête de chaque page et de chaque action de l'administration. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}
