import { WATER_CANDIDATE_ID } from '../block-packs/pack-2/water.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { readSettlementBearingColumn, settlementBiomeAt, settlementCellProtected, settlementClassAtRegion }
  from './site-discovery.mjs';

const maxSpan = 8;
const point = value => Array.isArray(value) && value.length === 3 && value.every(Number.isSafeInteger);

/** Plan a level timber footbridge with its ends supported by original dry banks. */
export function prepareVillageBridge(world, { site, start, end, reserved }) {
  const base = world?.base;
  if (!isWorldAscensionGenerator(base?.generationProfile?.generator) || site?.classification !== 'village' ||
      typeof site.biome !== 'string' || !(world.pack2Cells instanceof Map) || typeof reserved !== 'function' ||
      !point(start) || !point(end) || start[1] !== end[1]) return null;
  const prefix = 'civ:surface-v1:' + base.seed + ':';
  if (typeof site.id !== 'string' || !site.id.startsWith(prefix)) return null;
  const [regionX, regionZ, ...extra] = site.id.slice(prefix.length).split(':').map(Number);
  if (extra.length || ![regionX, regionZ].every(Number.isSafeInteger) || site.id !== prefix + regionX + ':' + regionZ ||
      settlementClassAtRegion(base.seed, regionX, regionZ) !== 'village') return null;

  const [x, feet, z] = start;
  const deckY = feet - 1, waterY = feet - 2;
  const dx = end[0] - x, dz = end[2] - z;
  const span = Math.abs(dx) + Math.abs(dz) - 1;
  if (dx && dz || span < 1 || span > maxSpan) return null;
  const route = Object.freeze(Array.from({ length: span + 2 }, (_, i) =>
    Object.freeze([x + i * Math.sign(dx), feet, z + i * Math.sign(dz)])));
  const revision = createMobSourceRevision(world), openedAt = revision();
  const sameRevision = () => revision() === openedAt;
  const sameBiome = (px, pz) => settlementBiomeAt(px, pz, base.seed) === site.biome;
  function supportedBank([px, , pz]) {
    return sameBiome(px, pz) && readSettlementBearingColumn(world, px, pz)?.topY === deckY;
  }
  function hasNativeWater(px, pz) {
    const key = worldKey(px, waterY, pz);
    const water = base.environmentWaterState?.(px, waterY, pz);
    return water?.id === WATER_CANDIDATE_ID && water.source === true &&
      !base.edits.has(key) && !world.pack2Cells.has(key) &&
      world.get(px, waterY, pz) === water.id && world.getPack2State(px, waterY, pz) === water;
  }
  function isCurrent() {
    return sameRevision() && supportedBank(route[0]) && supportedBank(route.at(-1)) &&
      route.slice(1, -1).every(([px, , pz]) =>
        sameBiome(px, pz) && !reserved(px, pz) && hasNativeWater(px, pz) &&
        world.get(px, deckY, pz) === BLOCK.AIR && !settlementCellProtected(world, px, deckY, pz) &&
        !collides(world, px + .5, feet, pz + .5)) && sameRevision();
  }
  if (!isCurrent()) return null;
  const deck = Object.freeze(route.slice(1, -1).map(([px, , pz]) => Object.freeze([px, deckY, pz])));
  const water = Object.freeze(deck.map(([px, , pz]) => Object.freeze([px, waterY, pz])));
  return Object.freeze({ route, deck, water, material: BLOCK.WOOD, isCurrent });
}
