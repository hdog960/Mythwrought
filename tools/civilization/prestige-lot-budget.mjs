import { performance } from 'node:perf_hooks';

export const LOT_DEADLINE_MS = 90_000;
export const PRESTIGE_SEARCH_MS = 300_000;

export function createPrestigeLotBudget(now = () => performance.now(), end = now() + PRESTIGE_SEARCH_MS) {
  const lots = new Map(), timedOut = new Set();
  return {
    overallExpired: () => now() >= end,
    timedOut,
    expired(key, phase = 'check') {
      // A ranked but queued lot must not age while another lot is inspected.
      const clockKey = phase + ':' + key;
      if (!lots.has(clockKey)) lots.set(clockKey, now() + LOT_DEADLINE_MS);
      if (now() < lots.get(clockKey)) return false;
      timedOut.add(key);
      return true;
    },
  };
}
