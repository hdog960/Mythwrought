// Negative-only memo for a single ranked Mountain survey. A missing, stale or
// ambiguous witness leaves the complete stock hill proof in charge of the pose.
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { inspectTemperateGrove } from '../../src/civilization/terrain-preparation-protection.mjs';
import { readOrdinaryInstitutionHillTreeProbe } from '../../src/civilization/ordinary-theater-hill.mjs';

const point = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger);
const same = (a, b) => point(a) && a.every((v, i) => v === b[i]);

// Include exactly the one-cell compulsory platform. Never infer a compulsory
// cut or fill from a decorative slope, an approach or a neighboring parcel.
function core(contract, pose, [a,,c]) {
  if (!point(pose?.origin) || !contract.orientations.includes(pose.turns)) return false;
  const [x,,z] = pose.origin, [w,,d] = contract.dimensions;
  const [width, depth] = pose.turns % 2 ? [d,w] : [w,d];
  return a >= x - 1 && a <= x + width && c >= z - 1 && c <= z + depth;
}

export function protectedHillContacts(context) {
  const { world, site, contract, current, outsideSearch, reservedAt } = context;
  if (site.biome !== 'mountain') return;
  const revision = createMobSourceRevision(world), epoch = revision();
  const scope = () => JSON.stringify([world.seed, world.base.generationProfile.generator, site, contract]);
  const initial = scope(), refusals = [];
  let stale = false;
  function fresh() {
    if (stale) return false;
    stale = context.world !== world || context.site !== site || context.contract !== contract ||
      context.reservedAt !== reservedAt || context.outsideSearch !== outsideSearch || current() !== true ||
      revision() !== epoch || scope() !== initial;
    return !stale;
  }

  // The legacy whole-grove rejection may point to a protected face neighbor,
  // not the tree probe. Locate the exact live contact and independently replay
  // its stock owner check once before remembering this contact.
  function exposed(pose, probe) {
    const [x,,z] = probe;
    return core(contract, pose, probe) && outsideSearch(x,z) === false &&
      same(readOrdinaryInstitutionHillTreeProbe(world, site.biome, contract, pose, x, z), probe);
  }
  function protectedPad(pose, at) {
    // Only a directly reserved cap at the same level. Deeper fills can depend
    // on a projected tree or cave and cannot safely exclude the next center.
    return core(contract, pose, at) && at[1] === pose.origin[1] - 1 && reservedAt(...at) === true;
  }
  return {
    remember(failure, pose, probes) {
      const { reason, at } = failure;
      if (failure.ok !== false || !point(at) || !['protected-grove-source', 'protected-fill'].includes(reason) || !fresh()) return;
      if (reason === 'protected-fill') {
        if (protectedPad(pose, at)) refusals.push({ reason, at: [...at] });
        return;
      }
      const [a,b,c] = at, district = world.base.liveDistrictAt(a,c);
      if (!district?.trees || !Array.isArray(probes)) return;
      const adjacent = district.trees.filter(t => t.cells.some(([x,y,z]) =>
        Math.abs(x-a) + Math.abs(y-b) + Math.abs(z-c) <= 1));
      for (const tree of adjacent) {
        const probe = probes.find(p => point(p) && tree.cells.some(cell =>
          same(p,cell) && world.get(...p) === cell[3]) && exposed(pose,p));
        if (!probe) continue;
        const check = inspectTemperateGrove(world, site, probe, reservedAt);
        if (check.reason === reason && same(check.at,at) && fresh()) {
          refusals.push({ reason, at: [...at], probe: [...probe] });
          return;
        }
      }
    },
    blocked(pose) {
      if (!refusals.length || !fresh()) return;
      const hit = refusals.find(r => r.probe ? exposed(pose,r.probe) : protectedPad(pose,r.at));
      if (hit && fresh()) return structuredClone(hit);
    },
  };
}
