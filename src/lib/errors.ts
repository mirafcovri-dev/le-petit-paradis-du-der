export type ErrorCode =
  | "VALIDATION"
  | "UNAVAILABLE"
  | "PRICE_CHANGED"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "CONFLICT"
  | "CONFIG"
  | "EXTERNAL";

const HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  UNAVAILABLE: 409,
  PRICE_CHANGED: 409,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  CONFIG: 503,
  EXTERNAL: 502,
};

/** Erreur dont le message peut être montré tel quel à l'utilisateur. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
  get status() {
    return HTTP_STATUS[this.code];
  }
}

export const GENERIC_ERROR = "Une erreur inattendue est survenue. Réessayez dans quelques instants.";

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

/** Message public d'une erreur ; les erreurs imprévues sont journalisées côté serveur. */
export function toPublicError(error: unknown): { code: ErrorCode | "INTERNAL"; message: string; status: number } {
  if (error instanceof AppError) return { code: error.code, message: error.message, status: error.status };
  console.error("[erreur]", error);
  return { code: "INTERNAL", message: GENERIC_ERROR, status: 500 };
}
