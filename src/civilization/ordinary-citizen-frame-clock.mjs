import { FIXED_STEP } from '../mobs/engine.mjs';

// Supplemental real elapsed only: ordinary grounded workers can keep up with
// a slow renderer without speeding player, combat, ecology, or global physics.
// A blocked/hidden frame, session change or >=.5s gap loses its excess; bounded
// catch-up never carries full missed steps or time between gameplay sessions.
export const MAX_ORDINARY_CITIZEN_EXTRA_STEPS = 9;
export const MAX_ORDINARY_CITIZEN_FRAME_GAP = .5;
export function createOrdinaryCitizenFrameClock() {
  let previous = null, priorEpoch = null, carry = 0, wasActive = false;
  function reset() { previous = null; priorEpoch = null; carry = 0; wasActive = false; }
  return Object.freeze({reset, frame({now,baseSeconds,epoch,active}) {
    if (!Number.isFinite(now) || !Number.isFinite(baseSeconds) || baseSeconds < 0 || !epoch || active !== true) {
      reset(); return 0;
    }
    const gap = previous === null ? Infinity : (now - previous) / 1000;
    const same = wasActive && priorEpoch === epoch;
    previous = now; priorEpoch = epoch; wasActive = true;
    if (!same || gap < 0 || gap >= MAX_ORDINARY_CITIZEN_FRAME_GAP) {carry = 0; return 0;}
    const budget = carry + Math.max(0, gap - baseSeconds);
    const available = Math.floor((budget + 1e-10) / FIXED_STEP);
    // Drop whole unserved steps at the bound instead of letting queued work
    // spiral under a slow frame or borrowing time from a later frame.
    carry = Math.max(0, budget - available * FIXED_STEP);
    return Math.min(available, MAX_ORDINARY_CITIZEN_EXTRA_STEPS);
  }});
}
