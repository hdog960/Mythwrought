import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';

const site = 'civ:surface-v1:180:2:3';
const canonicalId = 'r1:bathhouse:mountain:small:001';
const sourceVersion = '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954';

export async function openCombinedMountainVillageVisits({ indexedDB, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (world?.seed !== 180 || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator, site, verifyCurrent: current });
  if (!receipts) return null;
  const { placement } = receipts;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const baths = plots?.find(plot => plot.canonicalId === canonicalId);
  if (baths?.sourceVersion !== sourceVersion || baths.turns !== 0) return null;
  // The original entrance crosses [9, 1, 1] into the stone room at [9, 1, 2].
  const point = [9, 1, 2].map((value, axis) => value + baths.origin[axis]);
  const source = { id: 'screeledge-switchback-stone-baths', label: 'Screeledge Switchback Stone Baths' };
  return { observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor: BLOCK.STONE, source })?.read() ?? null;
  } };
}
