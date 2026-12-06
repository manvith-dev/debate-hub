import { finalizePendingDebates } from "../services/finalization.service.js";

const INTERVAL = 60 * 1000;

export function startReputationWorker() {
  let active: Promise<void> | null = null;
  let stopped = false;

  async function run() {
    try {
      const count = await finalizePendingDebates();

      if (count > 0) {
        console.log(`[REPUTATION] Finalized ${count} debates`);
      }
    } catch (error) {
      console.error("[REPUTATION] Worker failed:", error);
    }
  }

  function tick() {
    if (stopped || active) {
      return;
    }

    active = run().finally(() => {
      active = null;
    });
  }

  // Process pending debates immediately.
  tick();

  const timer = setInterval(tick, INTERVAL);

  timer.unref();

  return async function stop() {
    stopped = true;
    clearInterval(timer);

    // Wait for any active finalization operation.
    await active;
  };
}
