import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireAdmin } from "./auth";
import { toPublicError } from "./errors";

export type ActionState = { ok: boolean; message: string } | null;
type Owner = Awaited<ReturnType<typeof requireAdmin>>;

/** Enveloppe obligatoire des actions de l'administration : session vérifiée, erreurs lisibles, pages rafraîchies. */
export async function runAdmin(task: (user: Owner) => Promise<string>): Promise<ActionState> {
  const user = await requireAdmin();
  try {
    const message = await task(user);
    revalidatePath("/admin", "layout");
    return { ok: true, message };
  } catch (error) {
    unstable_rethrow(error);
    const { message } = toPublicError(error);
    // Une action peut échouer après avoir enregistré quelque chose (adresse Airbnb sauvée, lecture en échec).
    revalidatePath("/admin", "layout");
    return { ok: false, message };
  }
}
