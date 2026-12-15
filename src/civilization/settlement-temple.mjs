import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';

export const pearvesperTemple = Object.freeze({
  canonicalId: 'r2:temple:temperate:small:03',
  sourceVersion: '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1',
  turns: 2, extents: { x: 40, z: 27 }, altar: [31, 2, 22], floor: BLOCK.WOOD,
  fitting: { point: [31, 2, 23], block: BLOCK.STONE },
  landmark: { id: 'pearvesper-orchard-door-shrine', label: 'Pearvesper Orchard Door Shrine' },
  temple: { actorId: 'player:divinity', claim: 'civ:pearvesper-inscription', covenant: 'divinity:covenant:verdant-covenant',
    mappingRevision: 'civ:pearvesper:1', discoveryKey: 'pearvesper', hasCourt: false },
});

function findTemplePlot(plots, { canonicalId, sourceVersion, turns }) {
  return plots?.find(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion &&
    (turns === undefined || plot.turns === turns));
}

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
  Object.freeze({ canonicalId: 'r2:temple:desert:large:03',
    sourceVersion: '15fbeb615e6638d55c6abfd36296919b0bd53113942836b2ea383f04044b5493',
    extents: { x: 50, z: 42 }, altar: [24, 2, 34], floor: BLOCK.WOOD,
    fitting: { point: [24, 2, 36], block: BLOCK.STONE },
    landmark: { id: 'sunlintel-procession-altar', label: 'Sunlintel Temple of the Procession' },
    // The original noon procession and sunlit ceremony reuse the celestial tradition.
    temple: { actorId: 'player:divinity', claim: 'civ:sunlintel-inscription', covenant: 'divinity:covenant:astral-communion',
      mappingRevision: 'civ:sunlintel:1', discoveryKey: 'sunlintel', hasCourt: false },
  }),
  Object.freeze({ canonicalId: 'r2:temple:desert:large:04',
    sourceVersion: '3002d5d788310287caee644606e14bb334d82e89e46e3abb3ac8b704776e4972',
    extents: { x: 55, z: 43 }, altar: [29, 2, 36], floor: BLOCK.WOOD,
    fitting: { point: [29, 2, 37], block: BLOCK.STONE },
    landmark: { id: 'emberdune-horizon-altar', label: 'Emberdune Long Horizon Temple' },
    // The authored Ember procession and altar reuse the existing fire covenant.
    temple: { actorId: 'player:divinity', claim: 'civ:emberdune-inscription', covenant: 'divinity:covenant:eternal-flame',
      mappingRevision: 'civ:emberdune:1', discoveryKey: 'emberdune', hasCourt: false },
  }),
]);

export function inspectPlacedSettlementTemple(world, plots, contract) {
  const { extents, altar, floor, fitting } = contract;
  const plot = findTemplePlot(plots, contract);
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

export function openOriginalTemperateVillageTemple(ports, receipts, plots) {
  if (settlementClassForSite(receipts.scope.site) !== 'village' || !findTemplePlot(plots, pearvesperTemple)) return null;
  const landmark = { ...pearvesperTemple.landmark,
    id: settlementLandmarkId(receipts.scope.site, pearvesperTemple.landmark.id) };
  return openPlacedSettlementTemple(ports, receipts, { ...pearvesperTemple, landmark });
}

export function openPlacedSettlementTemple({ indexedDB, getWorld, readPlayer, isCurrent }, { scope, placement }, contract) {
  const { canonicalId, sourceVersion, extents, altar, floor, landmark, temple } = contract;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const plot = findTemplePlot(plots, contract);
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
