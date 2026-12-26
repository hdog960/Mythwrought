// Runs inside the existing page, one closure per meet. A result is a refusal only.
// Scope the watch to observed travel. Rest, distant work and registration waits are unbounded here.
export function clerkTravelWatch({ workerId, travel, route }) {
  let span;
  return (clerk, pose) => {
    const actor = clerk?.actor, p = actor?.position;
    if (document.hidden || clerk?.id !== workerId || clerk.registrationRevision !== 1 ||
        clerk.placementRevision !== 1 || clerk.distant || !travel.includes(clerk.intent) ||
        !actor?.id || !actor.grounded || !['active', 'idle', 'dormant'].includes(actor.state) ||
        !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) {
      span = null;
      return false;
    }
    const t = window.__mythwroughtTest, mob = t.mobStatus(), settlement = t.ordinarySettlementStatus();
    const frame = Number(document.querySelector('#scene').dataset.renderedFrames);
    const elapsed = mob?.elapsed, ms = performance.now();
    if (!settlement.saveLease || !Number.isSafeInteger(frame) || !Number.isFinite(elapsed)) {
      span = null;
      return false;
    }
    const key = JSON.stringify([actor.id, clerk.intent, actor.state, ...p]);
    if (!span || span.key !== key || frame < span.last.frame || elapsed < span.last.elapsed ||
        ms - span.last.ms > 2000) {
      span = { key, first: { frame, elapsed, ms }, last: { frame, elapsed, ms }, samples: 1 };
      return false;
    }
    if (frame === span.last.frame) return false;
    span.last = { frame, elapsed, ms };
    span.samples++;
    const seconds = elapsed - span.first.elapsed, wall = ms - span.first.ms;
    // A slow clock or a single delayed callback is insufficient. Distinguish a
    // completely frozen mob clock while frames continue from a stationary actor.
    const stopped = seconds === 0 && wall >= 40000;
    if (span.samples < 30 || wall < 20000 || (!stopped && seconds < 3)) return false;
    const cells = [p, ...route].map(v => v.map(Math.floor));
    const [body, ...lane] = t.frontierFormationResidency(cells);
    const reason = stopped ? 'mob-clock-stopped' : 'stationary-travel-' + actor.state;
    return { refusal: { reason, clerk, pose, mob, settlement, first: span.first, last: span.last,
      samples: span.samples, body, lane, status: document.querySelector('#mobInfo')?.textContent } };
  };
}
