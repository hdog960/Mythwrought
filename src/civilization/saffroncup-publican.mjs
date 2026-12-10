import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const canonicalId = 'r1:tavern:desert:medium:001';
const sourceVersion = '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9';
const regionId = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/;
const title = 'Saffroncup Shade Tavern';
const supperHallToTaproom = Object.freeze([
  [15.5, 1, 28.5], [15.5, 1, 27.5], [15.5, 1, 26.5], [15.5, 1, 25.5],
  [15.6, 1, 24.5], [15.5, 1, 23.5], [15.5, 1, 22.5], [15.5, 1, 21.5],
  [15.5, 1, 20.5], [15.5, 1, 19.5], [15.5, 1, 18.5],
].map(Object.freeze));

export function readSaffroncupWorkday(receipt) {
  const reference = receipt?.request?.evidence;
  if (receipt?.request?.source !== 'civ:placement' || typeof reference !== 'string') return null;
  const plots = readVillageCohortPlacements(reference, receipt.outcome);
  if (!plots || plots.length < 20) return null;
  const tavern = plots.find(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === 0);
  if (!tavern) return null;
  const { site, seed, generator, digest } = JSON.parse(reference);
  const match = regionId.exec(site);
  if (!match || receipt.claim !== site || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR) return null;
  const [siteSeed, rx, rz] = match.slice(1).map(Number);
  if (siteSeed !== seed || seed !== (seed | 0) || Math.max(Math.abs(rx), Math.abs(rz)) > 1000000 ||
      site !== 'civ:surface-v1:' + [seed, rx, rz].join(':') || settlementClassAtRegion(seed, rx, rz) !== 'city') return null;
  const scope = Object.freeze({ site, seed, generator });
  if (reference !== villagePlacementReceiptReference(scope, digest)) return null;

  const at = point => Object.freeze(point.map((coordinate, axis) => coordinate + tavern.origin[axis]));
  const region = [seed, rx, rz];
  return Object.freeze({
    citizenId: 'citizen:saffroncup:' + region.join(':') + ':publican',
    workplace: 'saffroncup:' + [rx, rz].join(':'),
    landmark: Object.freeze({ id: 'saffroncup-shade-tavern-' + region.join('-'), label: title, point: at([13, 1, 2]), floor: BLOCK.STONE }),
    course: Object.freeze(supperHallToTaproom.map(at)),
    ledgerWorker: at([13.5, 1, 15.5]),
    sourceVersion: tavern.sourceVersion,
    placement: Object.freeze({ scope, digest }),
    reference,
  });
}

export function openSaffroncupPublican(ports, { citizenId, workplace, course, placement, reference }) {
  return openWorkplaceCitizen({ ...ports, placement, reference,
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    displayName: 'Saffroncup Publican', appearance: 'aw:seed-trader', biome: 'desert', workplace,
    registryGeneration: ports.registryGeneration ?? 'civ-' + workplace,
    assignment: { id: citizenId, occupation: 'publican', home: course[0], counter: course.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-taproom', 'walk-to-supper-hall'], rest: ['serve-in-taproom', 'rest-in-supper-hall'] },
  });
}

export async function openCombinedSaffroncupPublican({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (world?.seed !== 42 || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator, verifyCurrent: current });
  const workday = readSaffroncupWorkday(receipts?.placement);
  if (!workday || !current()) return null;

  const citizen = await openSaffroncupPublican({ indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + world.seed, profileId: generator }, placementReceipt: receipts.placement,
    isCurrent: current, registryGeneration: 'civ-stock-saffroncup-publican' }, workday).catch(() => null);
  if (!current()) return null;
  const { id, label, point, floor } = workday.landmark;
  return { citizens: citizen ? [citizen] : [], observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor,
      source: { id, label } })?.read() ?? null;
  } };
}
