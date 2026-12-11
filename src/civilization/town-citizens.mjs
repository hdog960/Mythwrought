import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { openCinnabarWorker, readCinnabarMarket, readCinnabarWorkday } from './cinnabar-citizen.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { openRedwashCitizen, readRedwashWorkday } from './redwash-citizen.mjs';
import { openPrivateRedwashCounter } from './redwash-counter.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { openSunshaleAttendant, readSunshaleCourt } from './sunshale-citizen.mjs';

export async function openCombinedSeed19TownCitizens({ indexedDB, storage, getWorld, readPlayer, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (world?.seed !== 19 || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator, verifyCurrent: current });
  if (!receipts) return null;
  return openReviewedTownServices({ indexedDB, storage, getWorld, readPlayer, isCurrent: current }, receipts);
}

export async function openReviewedTownServices({ indexedDB, storage, getWorld, readPlayer, isCurrent }, receipts) {
  const { scope, placement: placementReceipt } = receipts;
  const ports = { indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, placementReceipt, isCurrent };
  const redwash = readRedwashWorkday(placementReceipt, ports.scope);
  const court = readSunshaleCourt(placementReceipt);
  const cinnabar = readCinnabarWorkday(placementReceipt);
  const market = cinnabar && readCinnabarMarket(cinnabar);
  const [merchant, attendant, worker] = await Promise.all([
    redwash ? openRedwashCitizen({ ...ports, registryGeneration: 'civ-stock-redwash-merchant' }).catch(() => null) : null,
    court ? openSunshaleAttendant({ ...ports, registryGeneration: 'civ-stock-sunshale-attendant' }).catch(() => null) : null,
    cinnabar ? openCinnabarWorker(ports, { ...cinnabar, registryGeneration: 'civ-stock-cinnabar-worker' }).catch(() => null) : null,
  ]);
  const citizens = [merchant, attendant, worker].filter(Boolean);
  if (!citizens.length || !isCurrent()) return null;
  const landmarks = [court, market].filter(Boolean);

  function onTile([x, , z]) {
    const pose = readPlayer();
    return pose?.onGround === true && Math.floor(pose.x) === x && Math.floor(pose.z) === z;
  }
  function readCounter() {
    if (!merchant || !onTile(redwash.placement.point)) return null;
    return openPrivateRedwashCounter({ getWorld, readPlayer, verifyLease: isCurrent, placementReceipt })?.read() ?? null;
  }
  function observe() {
    const landmark = landmarks.find(({ point }) => onTile(point));
    if (!landmark) return null;
    const { id, label, point, floor = BLOCK.WOOD } = landmark;
    return observeGroundedService({ getWorld, readPlayer, isCurrent, point, floor,
      source: { id, label } })?.read() ?? null;
  }
  return { citizens, observe, readCounter };
}
