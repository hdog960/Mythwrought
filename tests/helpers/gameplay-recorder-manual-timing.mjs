// Browser-test timing only. The separate Recorder startup/automatic-stop contracts are unchanged.
export const recorderManualLimits = Object.freeze({
  startupMs: 6000,
  targetActiveMs: 3150,
  maximumActiveMs: 4500,
  minimumActiveMs: 2450,
  pointerLeadMs: 150,
});

// Kept standalone so Playwright can install the same function in an offline page.
export function recorderManualWindow(requestedAtMs, activatedAtMs, requestCapMs, limits) {
  if (![requestedAtMs, activatedAtMs, requestCapMs].every(Number.isFinite) ||
      requestedAtMs < 0 || activatedAtMs < requestedAtMs || requestCapMs <= 0) return { ok: false, reason: 'invalid-clock' };
  const startupMs = activatedAtMs - requestedAtMs;
  if (startupMs >= limits.startupMs) return { ok: false, reason: 'startup-expired' };
  const latestStopAtMs = Math.min(activatedAtMs + limits.maximumActiveMs,
    requestedAtMs + requestCapMs - limits.pointerLeadMs);
  const targetAtMs = Math.min(activatedAtMs + limits.targetActiveMs, latestStopAtMs - limits.pointerLeadMs);
  if (targetAtMs < activatedAtMs + limits.minimumActiveMs) return { ok: false, reason: 'no-feasible-active-window' };
  return { ok: true, activatedAtMs, startupMs, targetAtMs, latestStopAtMs };
}
