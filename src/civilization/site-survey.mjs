import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { findVillageOasisWalk, surveyVillageOases } from './settlement-oasis-access.mjs';
import { discoverSettlementSite } from './site-discovery.mjs';

const maxSide = 25;
const maxBatch = 16;
const regionLimit = 1_000_000;

/** Read consecutive natural site candidates against one existing source revision. */
export function openSettlementSiteSurvey(getWorld, bounds) {
  if (typeof getWorld !== 'function') return null;
  const { minX, maxX, minZ, maxZ } = bounds ?? {};
  if (![minX, maxX, minZ, maxZ].every(value => Number.isSafeInteger(value) && Math.abs(value) <= regionLimit)) return null;
  const width = maxX - minX + 1, depth = maxZ - minZ + 1;
  if (width < 1 || depth < 1 || width > maxSide || depth > maxSide) return null;
  const world = getWorld(), base = world?.base ?? world;
  if (!isWorldAscensionGenerator(base?.generationProfile?.generator) || typeof world.get !== 'function') return null;
  const readRevision = createMobSourceRevision(world), revision = readRevision(), total = width * depth;
  let nextIndex = 0, revoked = false;
  function isCurrent() {
    revoked ||= getWorld() !== world || readRevision() !== revision;
    return !revoked;
  }

  return Object.freeze({ total,
    read(limit = maxBatch) {
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > maxBatch) throw new RangeError('Invalid settlement survey batch');
      if (!isCurrent()) return { ok: false, reason: 'stale-source' };
      const sites = [];
      const end = Math.min(nextIndex + limit, total);
      for (let i = nextIndex; i < end; i++) {
        const regionX = minX + i % width, regionZ = minZ + Math.floor(i / width);
        const site = discoverSettlementSite(world, regionX, regionZ);
        if (site) sites.push(site);
      }
      if (!isCurrent()) return { ok: false, reason: 'stale-source' };
      const surveyed = end - nextIndex;
      nextIndex = end;
      return { ok: true, sites, surveyed, remaining: total - end };
    },
    readOasisAccess(regionX, regionZ) {
      if (!Number.isSafeInteger(regionX) || regionX < minX || regionX > maxX ||
          !Number.isSafeInteger(regionZ) || regionZ < minZ || regionZ > maxZ) throw new RangeError('Settlement site outside survey bounds');
      if (!isCurrent()) return { ok: false, reason: 'stale-source' };
      const site = discoverSettlementSite(world, regionX, regionZ);
      if (!isCurrent()) return { ok: false, reason: 'stale-source' };
      if (site?.biome !== 'desert' || typeof world.getPack2State !== 'function' || typeof world.base?._oasisNear !== 'function')
        return { ok: false, reason: 'oasis-site-unavailable' };
      const { oases } = surveyVillageOases(world, site.center);
      for (const oasis of oases) {
        const walk = findVillageOasisWalk(world, site, site.center, oasis, () => false, { isCurrent });
        if (!isCurrent()) return { ok: false, reason: 'stale-source' };
        if (walk) return { ok: true, site: site.id, oasis: { center: oasis.center, sourceCells: oasis.water.length,
          shore: walk.route.at(-1), ...walk } };
      }
      return isCurrent() ? { ok: true, site: site.id, oasis: null } : { ok: false, reason: 'stale-source' };
    },
  });
}
