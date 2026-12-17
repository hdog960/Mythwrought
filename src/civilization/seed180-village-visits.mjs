import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';

const pearvesperId = 'pearvesper-orchard-door-shrine';
// Pearvesper is a garden shrine. Use the existing covenant for cultivation and restoration.
const pearvesperTemple = Object.freeze({ actorId: 'player:divinity', claim: 'civ:pearvesper-inscription',
  religionScope: 'world:180:divinity-v1', covenant: 'divinity:covenant:verdant-covenant',
  mappingRevision: 'civ:pearvesper:1', discoveryKey: 'pearvesper', hasCourt: false });

const villages = [
  {
    site: 'civ:surface-v1:180:2:3',
    landmarks: [{
      canonicalId: 'r1:bathhouse:mountain:small:001',
      sourceVersion: '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954',
      turns: 0,
      source: { id: 'screeledge-switchback-stone-baths', label: 'Screeledge Switchback Stone Baths' },
      entryOffset: [9, 1, 2],
      floor: BLOCK.STONE,
    }],
  },
  {
    site: 'civ:surface-v1:180:-1:3',
    landmarks: [{
      canonicalId: 'r1:house:enchanted-forest:small:020',
      sourceVersion: '79133b436b479f1b5b7c7da18fa8ffcd0c4d50b289fe2a0028084cbaa54c6b92',
      turns: 2,
      source: { id: 'larkhollow-house', label: 'Larkhollow Lantern House' },
      entryOffset: [12, 1, 33],
      floor: BLOCK.STONE,
    }],
  },
  {
    site: 'civ:surface-v1:180:4:-2',
    landmarks: [
      {
        canonicalId: 'r1:house:temperate:small:009',
        sourceVersion: 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d',
        turns: 0,
        source: { id: 'brookmere-house', label: 'Brookmere Forked Eave House' },
        entryOffset: [12, 1, 2],
        floor: BLOCK.STONE,
      },
      {
        canonicalId: 'r2:temple:temperate:small:03',
        sourceVersion: '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1',
        turns: 2,
        source: { id: pearvesperId, label: 'Pearvesper Orchard Door Shrine' },
        entryOffset: [23, 2, 24],
        floor: BLOCK.WOOD,
      },
      {
        canonicalId: 'r2:theater:temperate:small:02',
        sourceVersion: '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b',
        turns: 2,
        source: { id: 'brookmere-willowcue-theater', label: 'Willowcue Lantern Playhouse' },
        entryOffset: [27, 2, 32],
        floor: BLOCK.WOOD,
      },
    ],
  },
];

export async function openCombinedSeed180VillageVisits({ indexedDB, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  const currentBrookmere = generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR;
  if (world?.seed !== 180 || !currentBrookmere && generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR ||
      !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const candidates = currentBrookmere ? villages.filter(({ site }) => site === 'civ:surface-v1:180:4:-2') : villages;
  const available = await Promise.allSettled(candidates.map(async ({ site, landmarks }) => {
    const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator, site, verifyCurrent: current });
    if (!receipts) return [];
    const { placement } = receipts;
    const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
    if (!plots) return [];
    const { digest } = JSON.parse(placement.request.evidence);
    return landmarks.flatMap(({ canonicalId, sourceVersion, turns, source, entryOffset, floor }) => {
      if (currentBrookmere && source.id !== 'brookmere-willowcue-theater') return [];
      const plot = plots.find(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === turns);
      return plot ? [{ source, floor, canonicalId, sourceVersion, digest,
        point: entryOffset.map((value, axis) => value + plot.origin[axis]) }] : [];
    });
  }));
  const verified = available.flatMap(result => result.status === 'fulfilled' ? result.value : []);
  if (!verified.length || !current()) return null;
  function observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true) return null;
    const x = Math.floor(pose.x), z = Math.floor(pose.z);
    const landmark = verified.find(({ point }) => point[0] === x && point[2] === z);
    if (!landmark) return null;
    const { point, source, floor } = landmark;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor, source })?.read() ?? null;
  }
  const shrine = verified.find(landmark => landmark.source.id === pearvesperId);
  if (!shrine) return { observe };
  const { canonicalId, sourceVersion, digest, point, floor, source } = shrine;
  const placement = { canonicalId, sourceVersion, digest, point };
  const read = () => {
    const pose = readPlayer();
    if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor, source })?.read() ?? null;
  };
  return { observe, temple: {
    read,
    async connect(verifyLease) {
      const { openPrivateTempleDiscovery, stockTempleDiscoveryKeys } = await import('../age-of-integration/private-temple-discovery.mjs');
      return openPrivateTempleDiscovery({ indexedDB: mountainV8DatabaseFactory(indexedDB),
        scope: { worldId: 'world:180', profileId: generator, generation: 'divinity-v1' },
        placement, temple: pearvesperTemple, discoveryKeys: stockTempleDiscoveryKeys,
        verifyLease: () => current() && verifyLease(),
        readVisit: () => {
          const visit = read();
          return visit ? { ...visit, canonicalId, sourceVersion, placementDigest: digest } : null;
        } });
    },
  } };
}
