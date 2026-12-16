/**
 * Crée un compte propriétaire. Le mot de passe se tape sans s'afficher et n'apparaît jamais
 * dans l'historique du terminal. Usage : npm run admin:create
 */
import "./load-env";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

async function main() {
  const { env } = await import("../src/lib/env");
  const { safeEqual } = await import("../src/lib/security/crypto");
  const { createOwner } = await import("../src/services/accounts");
  const { prisma } = await import("../src/lib/prisma");
  const { email } = await import("../src/lib/validation/common");

  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  const askHidden = async (question: string) => {
    process.stdout.write(question);
    muted = true;
    const answer = await rl.question("");
    muted = false;
    process.stdout.write("\n");
    return answer;
  };

  try {
    if (!safeEqual(await askHidden("ADMIN_SETUP_SECRET (voir le fichier .env) : "), env.adminSetupSecret)) throw new Error("Secret d'installation incorrect.");
    const name = (await rl.question("Nom affiché : ")).trim();
    if (!name) throw new Error("Le nom est obligatoire.");
    const address = email.safeParse(await rl.question("Adresse e-mail : "));
    if (!address.success) throw new Error("Cette adresse e-mail n'est pas valide.");
    const password = await askHidden("Mot de passe (12 caractères minimum) : ");
    if (password !== (await askHidden("Confirmez le mot de passe : "))) throw new Error("Les deux mots de passe sont différents.");
    const user = await createOwner({ name, email: address.data, password });
    console.log(`Compte créé pour ${user.name}. Connexion : ${env.appUrl}/admin`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
