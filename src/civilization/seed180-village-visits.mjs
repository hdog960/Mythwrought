import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';

const landmarks = [
  {
    site: 'civ:surface-v1:180:2:3',
    canonicalId: 'r1:bathhouse:mountain:small:001',
    sourceVersion: '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954',
    turns: 0,
    source: { id: 'screeledge-switchback-stone-baths', label: 'Screeledge Switchback Stone Baths' },
    entryOffset: [9, 1, 2],
  },
  {
    site: 'civ:surface-v1:180:-1:3',
    canonicalId: 'r1:house:enchanted-forest:small:020',
    sourceVersion: '79133b436b479f1b5b7c7da18fa8ffcd0c4d50b289fe2a0028084cbaa54c6b92',
    turns: 2,
    source: { id: 'larkhollow-house', label: 'Larkhollow Lantern House' },
    entryOffset: [12, 1, 33],
  },
];

export async function openCombinedSeed180VillageVisits({ indexedDB, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (world?.seed !== 180 || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const available = await Promise.allSettled(landmarks.map(async ({ site, canonicalId, sourceVersion, turns, source, entryOffset }) => {
    const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator, site, verifyCurrent: current });
    if (!receipts) return null;
    const { placement } = receipts;
    const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
    const plot = plots?.find(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns);
    return plot ? { source, point: entryOffset.map((value, axis) => value + plot.origin[axis]) } : null;
  }));
  const verified = available.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
  if (!verified.length || !current()) return null;
  return { observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true) return null;
    const x = Math.floor(pose.x), z = Math.floor(pose.z);
    const landmark = verified.find(({ point }) => point[0] === x && point[2] === z);
    if (!landmark) return null;
    const { point, source } = landmark;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor: BLOCK.STONE,
      source })?.read() ?? null;
  } };
}
