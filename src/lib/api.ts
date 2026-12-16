import { toPublicError } from "./errors";

const NO_STORE = { "Cache-Control": "no-store" };
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: NO_STORE });

/** Enveloppe commune des routes API : toute erreur devient une réponse JSON sans détail interne. */
export function route<C>(handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      const { code, message, status } = toPublicError(error);
      return json({ code, message }, status);
    }
  };
}
