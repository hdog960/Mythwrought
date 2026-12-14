import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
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

export const desertTempleServices = Object.freeze([saffronvaultTemple,
  Object.freeze({ canonicalId: 'r2:temple:desert:medium:03',
    sourceVersion: '02915ecd13b4a53e0048f1f0b67128841a5c19e243cd0107adc0c42abece9f98',
    extents: { x: 44, z: 38 }, altar: [24, 2, 32], floor: BLOCK.WOOD,
    fitting: { point: [25, 2, 33], block: BLOCK.STONE },
    landmark: { id: 'azurarch-noon-altar', label: 'Azurarch Court of Noon' },
    // The authored noon procession and time-of-day records fit the original celestial tradition.
    temple: { actorId: 'player:divinity', claim: 'civ:azurarch-inscription', covenant: 'divinity:covenant:astral-communion',
      mappingRevision: 'civ:azurarch:1', discoveryKey: 'azurarch', hasCourt: false },
  }),
  Object.freeze({ canonicalId: 'r2:temple:desert:medium:05',
    sourceVersion: '3dc5c88696c9a730225ab9363068de75a5e4f8dd500741b9db9677a214f6b513',
    extents: { x: 43, z: 40 }, altar: [21, 2, 34], floor: BLOCK.WOOD,
    fitting: { point: [21, 2, 35], block: BLOCK.STONE },
    landmark: { id: 'duskglass-altar', label: 'Duskglass Double Court Sanctuary' },
    // The authored reading gallery and secluded altar fit the original archivist tradition.
    temple: { actorId: 'player:divinity', claim: 'civ:duskglass-inscription', covenant: 'divinity:covenant:veiled-order',
      mappingRevision: 'civ:duskglass:1', discoveryKey: 'duskglass', hasCourt: false },
  }),
]);

export function inspectPlacedSettlementTemple(world, plots, { canonicalId, sourceVersion, extents, altar, floor, fitting }) {
  const plot = plots.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
  if (!plot) return null;
  const at = tradePlacementTransform({ extents }, plot);
  if (fitting && world.get(...at(fitting.point)) !== fitting.block) return null;
  const point = at(altar);
  const [x, feet, z] = point;
  return matchesServiceFloor(world, point, floor) && !collides(world, x + .5, feet, z + .5) &&
    collides(world, x + .5, feet - .002, z + .5) ? point : null;
}

export function openOriginalDesertTemple(ports, receipts, plots) {
  const contract = desertTempleServices.find(service => plots.some(({ canonicalId, sourceVersion }) =>
    service.canonicalId === canonicalId && service.sourceVersion === sourceVersion));
  if (!contract) return null;
  const landmark = { ...contract.landmark, id: settlementLandmarkId(receipts.scope.site, contract.landmark.id) };
  return openPlacedSettlementTemple(ports, receipts, { ...contract, landmark });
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
    if (contract.fitting && !inspectPlacedSettlementTemple(world, [plot], contract)) return null;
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
