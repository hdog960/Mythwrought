import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

export const saffronvaultTemple = Object.freeze({
  canonicalId: 'r2:temple:desert:medium:04',
  sourceVersion: 'ffd45cc0a978f879c9009ff5a78a1ccf072fe60b7b1f2e101142c9b5fe62a637',
  extents: { x: 37, z: 43 }, altar: [24, 2, 37], floor: BLOCK.WOOD,
  landmark: { id: 'saffronvault-hall-of-quiet', label: 'Saffronvault Hall of Quiet' },
  // The original copying hall, sealed texts and quiet nave fit the existing archivist covenant.
  temple: { actorId: 'player:divinity', claim: 'civ:saffronvault-inscription', covenant: 'divinity:covenant:veiled-order',
    mappingRevision: 'civ:saffronvault:1', discoveryKey: 'saffronvault', hasCourt: false },
});

export function inspectPlacedSettlementTemple(world, plots, { canonicalId, sourceVersion, extents, altar, floor }) {
  const plot = plots.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  if (!plot) return null;
  const point = tradePlacementTransform({ extents }, plot)(altar);
  const [x, feet, z] = point;
  return matchesServiceFloor(world, point, floor) && !collides(world, x + .5, feet, z + .5) &&
    collides(world, x + .5, feet - .002, z + .5) ? point : null;
}

export function openPlacedSettlementTemple({ indexedDB, getWorld, readPlayer, isCurrent }, { scope, placement }, contract) {
  const { canonicalId, sourceVersion, extents, altar, floor, landmark, temple } = contract;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const plot = plots?.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  if (!plot || !isCurrent()) return null;
  const point = tradePlacementTransform({ extents }, plot)(altar);
  const world = getWorld();
  const current = () => getWorld() === world && isCurrent();
  const { digest } = JSON.parse(placement.request.evidence);
  function read() {
    const pose = readPlayer();
    if (!current() || pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor, source: landmark })?.read() ?? null;
  }
  return { read, async connect(available) {
    const { openPrivateTempleDiscovery, stockTempleDiscoveryKeys } = await import('../age-of-integration/private-temple-discovery.mjs');
    return openPrivateTempleDiscovery({ indexedDB: mountainV8DatabaseFactory(indexedDB),
      scope: { worldId: 'world:' + scope.seed, profileId: scope.generator, generation: 'divinity-v1' },
      placement: { canonicalId, sourceVersion, digest, point },
      temple: { ...temple, religionScope: 'world:' + scope.seed + ':divinity-v1' },
      discoveryKeys: stockTempleDiscoveryKeys,
      verifyLease: () => current() && available(),
      readVisit: () => {
        const visit = read();
        return visit ? { ...visit, canonicalId, sourceVersion, placementDigest: digest } : null;
      },
    });
  } };
}
