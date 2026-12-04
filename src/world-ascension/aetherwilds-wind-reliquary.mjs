import { DUNGEON_THEMES11 } from '../aetherwilds/dungeon-morphology-eleven.mjs';
import { diagnoseUnderground25 } from '../aetherwilds/underground-admission-twentyfive.mjs';
import { undergroundPuzzle27 } from '../aetherwilds/regional-underground-twentyseven.mjs';

// The seed-19 route from the original Verdant cave reaches this supported anchor.
// Only this issued placement and its original closed gate are mounted here.
const anchor = { x: -1821, y: -50, z: -2249 };
const bounds = { L: -1820, R: -1769, F: -2259, B: -2239, minY: -51, maxY: -44 };
const planId = 'aw:underground25:entry-trial:2082165618:-1821:-50:-2249:3';

export function createAetherwildsWindReliquary(composed) {
  let overlay;
  function cell(x, y, z) {
    if (x < bounds.L || x > bounds.R || z < bounds.F || z > bounds.B || y < bounds.minY || y > bounds.maxY)
      return composed.cell(x, y, z);
    if (!overlay) {
      const { plan } = diagnoseUnderground25(composed, anchor.x, anchor.y, anchor.z,
        { experimental: true, kind: 'entry-trial', rotation: 3 });
      if (plan?.id !== planId || Object.entries(bounds).some(([edge, value]) => plan.bounds[edge] !== value))
        throw Error('Original Wind Reliquary failed protected placement');
      overlay = undergroundPuzzle27(composed, plan, { experimental: true });
      if (!overlay) throw Error('Original Wind Reliquary gate is unavailable');
    }
    return overlay.cell(x, y, z);
  }
  function entranceName({ x, feet, z, onGround }) {
    return onGround && Math.abs(x - anchor.x - .5) <= 6 && Math.abs(z - anchor.z - .5) <= 2 &&
      Math.abs(feet - anchor.y) <= 1 ? DUNGEON_THEMES11[0] : null;
  }
  return Object.freeze({ metadata: composed.metadata, cell, entranceName });
}
