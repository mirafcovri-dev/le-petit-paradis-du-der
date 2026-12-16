import { AppError, isUniqueViolation } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { randomToken, sha256 } from "@/lib/security/crypto";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyAgainstDecoy, verifyPassword } from "@/lib/security/password";
import { clearRateLimit, enforceRateLimit } from "@/lib/security/rate-limit";
import { logAudit } from "./audit";

export const SESSION_DAYS = 14;

function assertStrongPassword(password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) throw new AppError("VALIDATION", `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`);
  if (password.length > 200) throw new AppError("VALIDATION", "Le mot de passe est trop long.");
  if (new Set(password).size < 5) throw new AppError("VALIDATION", "Ce mot de passe est trop simple.");
}

export async function createOwner(input: { email: string; name: string; password: string }) {
  assertStrongPassword(input.password);
  try {
    const user = await prisma.user.create({
      data: { email: input.email.trim().toLowerCase(), name: input.name.trim(), passwordHash: await hashPassword(input.password) },
    });
    await logAudit({ action: "user.created", entity: "User", entityId: user.id, userId: user.id });
    return user;
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("CONFLICT", "Un compte existe déjà avec cette adresse.");
    throw error;
  }
}

/** Vérifie les identifiants et ouvre une session. Renvoie le jeton à placer dans le cookie. */
export async function login(input: { email: string; password: string; ip: string }) {
  const email = input.email.trim().toLowerCase();
  await enforceRateLimit("loginPerIp", input.ip);
  await enforceRateLimit("loginPerAccount", email);

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user ? await verifyPassword(input.password, user.passwordHash) : await verifyAgainstDecoy(input.password);
  if (!user || !valid) {
    await logAudit({ action: "login.failed", entity: "User", entityId: user?.id });
    throw new AppError("UNAUTHORIZED", "Adresse e-mail ou mot de passe incorrect.");
  }
  await clearRateLimit("loginPerAccount", email);

  // Seule l'empreinte du jeton est stockée : une fuite de la base ne donne aucune session.
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await prisma.session.create({ data: { tokenHash: sha256(token), userId: user.id, expiresAt } });
  await logAudit({ action: "login.succeeded", entity: "User", entityId: user.id, userId: user.id });
  return { token, expiresAt };
}

export async function findSessionUser(token: string | undefined) {
  if (!token) return null;
  const session = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt <= new Date()) return null;
  const { id, email, name, role } = session.user;
  return { id, email, name, role };
}

export const closeSession = (token: string) => prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });

/** Change le mot de passe et ferme toutes les autres sessions. */
export async function changePassword(userId: string, current: string, next: string, keepToken?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  await enforceRateLimit("loginPerAccount", user.email);
  if (!(await verifyPassword(current, user.passwordHash))) throw new AppError("VALIDATION", "Le mot de passe actuel est incorrect.");
  assertStrongPassword(next);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
  await prisma.session.deleteMany({ where: { userId, ...(keepToken ? { tokenHash: { not: sha256(keepToken) } } : {}) } });
  await clearRateLimit("loginPerAccount", user.email);
  await logAudit({ action: "user.password_changed", entity: "User", entityId: userId, userId });
}
