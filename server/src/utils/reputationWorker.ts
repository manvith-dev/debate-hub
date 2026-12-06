import { finalizePendingDebates } from "../services/finalization.service.js";

const INTERVAL = 60 * 1000;

export function startReputationWorker() {
  let running = false;

  async function run() {
    if (running) {
      return;
    }

    running = true;

    try {
      const count = await finalizePendingDebates();

      if (count > 0) {
        console.log(`[REPUTATION] Finalized ${count} debates`);
      }
    } catch (error) {
      console.error("[REPUTATION] Worker failed:", error);
    } finally {
      running = false;
    }
  }

  // Process any pending debates on startup.
  void run();

  const timer = setInterval(() => {
    void run();
  }, INTERVAL);

  timer.unref();

  return () => clearInterval(timer);
}
