/** Planificateur interne : synchronise les calendriers même si personne ne visite le site. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("./lib/env");
  if (!env.internalScheduler) return;
  const { runPeriodicTasks } = await import("./services/maintenance");

  const store = globalThis as unknown as { petitParadisScheduler?: NodeJS.Timeout };
  clearInterval(store.petitParadisScheduler);
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runPeriodicTasks();
    } catch (error) {
      console.error("[planificateur]", error instanceof Error ? error.message : error);
    } finally {
      running = false;
    }
  };
  // Vérification chaque minute ; l'intervalle réel entre deux lectures se règle dans l'administration.
  store.petitParadisScheduler = setInterval(tick, 60_000);
  store.petitParadisScheduler.unref();
  setTimeout(tick, 5_000).unref();
}
