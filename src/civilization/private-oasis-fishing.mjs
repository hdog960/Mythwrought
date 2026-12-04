import { createHarvestActivity } from '../age-of-harvest/activity.mjs';
import { createHarvestFishingObserver } from '../age-of-harvest/fishing-owner-observer.mjs';
import { privateCivilizationActor as actor } from '../age-of-integration/private-inventory-ports.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { openOasisShoreAccess, readOasisShoreTarget } from './oasis-shore-access.mjs';
import { settlementCellProtected } from './site-discovery.mjs';

const toolId = 'artifice:tool:reed-fishing-rod';
const baitId = 'artifice:consumable:fiber-lure';
export const hasPrivateFishingKit = inventory => inventory?.stock[toolId] === 1 && inventory.stock[baitId] > 0;

// This closed-game activity yields the original Harvest request. The GI2
// writer still needs the approved stock/wear/catch settlement policy.
export function openPrivateOasisFishing({ scope, getWorld, readPlayer, readInventory, isEquipped, verifyLease, isResident }) {
  let activity = null;
  const { worldId: world, profileId: profile, generation } = scope;
  const canFish = () => verifyLease() && isEquipped() && hasPrivateFishingKit(readInventory());
  function cancel() {
    if (!activity) return false;
    activity.cancel();
    activity = null;
    return true;
  }
  function start(now) {
    const worldRef = getWorld();
    const current = canFish() && readPlayer();
    const target = readOasisShoreTarget(worldRef, current || null);
    if (!target) return { ok: false, reason: 'ineligible-shore' };
    const shore = [Math.floor(current.x), Math.round(current.feet), Math.floor(current.z)];
    const inventory = readInventory(), revision = createMobSourceRevision(worldRef);
    let distance = null;
    const observeWater = openOasisShoreAccess({
      getWorld, readPlayer: () => canFish() && readInventory() === inventory ? readPlayer() : null, shore,
      readAuthority(cell, rayDistance) {
        distance = rayDistance;
        return { worldRef, world, profile, generation, cell, revision: revision(),
          resident: isResident(cell), allowed: verifyLease(), protected: settlementCellProtected(worldRef, ...cell) };
      },
    });
    const source = observeWater({ world, profile, cell: target.hit });
    if (!source.eligible) return { ok: false, reason: source.reason };
    const observe = createHarvestFishingObserver({
      observeWater,
      readActor: (action, water) => ({
        ...action, generation, sourceRevision: water.revision, authorized: canFish(), toolId, baitId,
        toolEligible: true, baitEligible: true, creative: false, obstructed: false, distance, biteDelayMs: 500,
      }),
    });
    const attempt = 'private-fishing:' + crypto.randomUUID();
    const candidate = createHarvestActivity({ observe, submit: () => undefined });
    const result = candidate.start({ world, profile, actor, kind: 'fishing', source: source.source, cell: source.cell, attempt }, now);
    if (result.ok) activity = candidate;
    return result;
  }
  function action(now) {
    if (!activity) return start(now);
    const result = activity.reel(now);
    activity = null;
    return result;
  }
  function advance(now) {
    if (!activity) return null;
    const stage = activity.snapshot().stage;
    const result = activity.advance(now);
    if (!result.ok) {
      activity = null;
      return result;
    }
    return result.stage === stage ? null : result;
  }
  return { action, advance, cancel };
}
