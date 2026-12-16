"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/admin-action";
import { endSession, writeSessionCookie } from "@/lib/auth";
import { toPublicError } from "@/lib/errors";
import { clientIp } from "@/lib/security/request";
import { login } from "@/services/accounts";

/** Seules actions de /admin accessibles sans session : se connecter et se déconnecter. */
export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const email = String(form.get("email") ?? "").slice(0, 254);
    const password = String(form.get("password") ?? "").slice(0, 200);
    const { token, expiresAt } = await login({ email, password, ip: clientIp(await headers()) });
    await writeSessionCookie(token, expiresAt);
  } catch (error) {
    return { ok: false, message: toPublicError(error).message };
  }
  redirect("/admin/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
