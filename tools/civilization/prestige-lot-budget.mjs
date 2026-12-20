import { performance } from 'node:perf_hooks';

export const LOT_DEADLINE_MS = 90_000;
export const PRESTIGE_SEARCH_MS = 300_000;

export function createPrestigeLotBudget(now = () => performance.now(), end = now() + PRESTIGE_SEARCH_MS) {
  const lots = new Map(), timedOut = new Set();
  return {
    overallExpired: () => now() >= end,
    timedOut,
    expired(key) {
      if (!lots.has(key)) lots.set(key, now() + LOT_DEADLINE_MS);
      if (now() < lots.get(key)) return false;
      timedOut.add(key);
      return true;
    },
  };
}
