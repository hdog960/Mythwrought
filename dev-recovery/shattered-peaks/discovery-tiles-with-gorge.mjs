// Sparse, resumable surveys of the existing mountain source.
import { surveyBrokenStair } from './shattered-peaks-broken-stair.mjs';
import { surveyCrystalSanctuary } from './shattered-peaks-crystal-sanctuary.mjs';
import { surveyDragonspineRidge } from './shattered-peaks-dragonspine-ridge.mjs';
import { surveyEchoingHall } from './shattered-peaks-echoing-hall.mjs';
import { surveyFrozenCascade } from './shattered-peaks-frozen-cascade.mjs';
import { surveyGlassCathedral } from './shattered-peaks-glass-cathedral.mjs';
import { surveyLostValley } from './shattered-peaks-lost-valley.mjs';
import { surveyMarbleLabyrinth } from './shattered-peaks-marble-labyrinth.mjs';
import { surveyObsidianCrown } from './shattered-peaks-obsidian-crown.mjs';
import { surveySleepingColossus } from './shattered-peaks-sleeping-colossus.mjs';
import { surveyStarwatchObservatory } from './shattered-peaks-starwatch-observatory.mjs';
import { surveyVaultOfStone } from './shattered-peaks-vault-of-stone.mjs';
import { surveyWhisperingGorge } from './shattered-peaks-whispering-gorge.mjs';
import { surveyWorldscar } from './shattered-peaks-worldscar.mjs';
import { surveyEmeraldEye } from './shattered-peaks-skywater.mjs';
import { planMountainSubregionAt } from './shattered-peaks-subregions.mjs';

const families = [
  { name: 'The Emerald Eye', region: 'skywater-basins', survey: surveyEmeraldEye,
    variants: ['x', 'z'].flatMap(axis => [-1, 0, 1].map(offset => ({ axis, offset }))) },
  { name: 'The Broken Stair', region: 'broken-ridges', survey: surveyBrokenStair,
    variants: [0, 1, 2, 3].map(turn => ({ turn })) }
];
const byRegion = new Map(families.map(recipe => [recipe.region, recipe]));
const cascade = { name: 'The Frozen Cascade', survey: surveyFrozenCascade,
  variants: [0, 1, 2, 3].map(turn => ({ turn })) };
const cathedral = { name: 'The Glass Cathedral', survey: surveyGlassCathedral,
  variants: [0, 1, 2, 3].map(turn => ({ turn, span: 6 })) };
const echoingHall = { name: 'The Echoing Hall', survey: surveyEchoingHall,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const obsidianCrown = { name: 'The Obsidian Crown', survey: surveyObsidianCrown,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const crystalSanctuary = { name: 'The Crystal Sanctuary', survey: surveyCrystalSanctuary,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const stoneVault = { name: 'The Vault of Stone', survey: surveyVaultOfStone,
  variants: [0, 1, 2, 3].map(turn => ({ turn })) };
const dragonspineRidge = { name: 'Dragonspine Ridge', survey: surveyDragonspineRidge,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const sleepingColossus = { name: 'The Sleeping Colossus', survey: surveySleepingColossus,
  variants: ['x', 'z'].flatMap(axis => [-1, 1].map(direction => ({ axis, direction }))) };
const worldscar = { name: 'The Worldscar', survey: surveyWorldscar,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const starwatchObservatory = { name: 'The Starwatch Observatory', survey: surveyStarwatchObservatory,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const lostValley = { name: 'The Lost Valley', survey: surveyLostValley,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const marbleLabyrinth = { name: 'The Marble Labyrinth', survey: surveyMarbleLabyrinth,
  variants: [0, 1, 2, 3].map(turn => ({ turn })) };
const whisperingGorge = { name: 'The Whispering Gorge', survey: surveyWhisperingGorge,
  variants: ['x', 'z'].map(axis => ({ axis })) };
const variantsPerSite = Math.max(...families.map(recipe => recipe.variants.length));
const size = 128, margin = 3, width = size - margin * 2, maxProbes = 8192;

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function surveyShatteredPeaksDiscoveryTile(world, tx, tz, { cursor = null, limit = 32, version = 1 } = {}) {
  if (![tx, tz].every(Number.isSafeInteger) || Math.max(Math.abs(tx), Math.abs(tz)) > 78000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 64 || !Number.isInteger(version) || version < 1 || version > 14 ||
      typeof world?.terraceSourceVersion !== 'string' ||
      world.edits.size) throw TypeError('Expected an unedited mountain source and bounded tile survey');
  const roll = tileHash(world.seed, tx, tz);
  const identity = [`shattered-peaks-discovery-tile-v${version}`, world.terraceSourceVersion, world.seed, tx, tz].join(':');
  const start = cursor?.next ?? 0;
  const assigned = ((roll >>> 20) & 3) === 0;
  if (cursor && (!assigned || cursor.identity !== identity || !Number.isInteger(start) || start < 1 || start >= maxProbes)) {
    throw TypeError('Stale Shattered Peaks discovery cursor');
  }
  if (!assigned) return { state: 'empty', identity, probes: 0, cursor: null };
  const end = Math.min(start + limit, maxProbes);
  const crownTerritory = version >= 5 && (roll & 7) === 7;
  const sanctuaryTerritory = version >= 6 && (roll & 7) === 2;
  const colossusTerritory = version >= 9 && (roll & 15) === 8;
  const worldscarTerritory = version >= 10 && (roll & 15) === 9;
  const observatoryTerritory = version >= 11 && (roll & 15) === 11;
  const valleyTerritory = version >= 12 && (roll & 15) === 12;
  const labyrinthTerritory = version >= 13 && (roll & 15) === 4;
  const gorgeTerritory = version >= 14 && (roll & 15) === 13;
  const inside = (x, z) => Math.floor(x / size) === tx && Math.floor(z / size) === tz;
  for (let probe = start; probe < end; probe++) {
    const slot = Math.floor(probe / variantsPerSite);
    // A coprime stride visits each interior coordinate once.
    const index = (roll + slot * 191) % (width * width);
    const x = tx * size + margin + index % width, z = tz * size + margin + Math.floor(index / width);
    const region = planMountainSubregionAt(x, z, world.seed);
    const frozen = version >= 2 && (region === 'crown-peaks' || (region === 'broken-ridges' && (roll & 1) === 1));
    let recipe = byRegion.get(region);
    if (frozen) recipe = cascade;
    if (version >= 3 && region === 'crystal-escarpments') recipe = cathedral;
    if (version >= 4 && region === 'broken-ridges' && (roll & 3) === 2) recipe = echoingHall;
    if (crownTerritory) recipe = region === 'crown-peaks' ? obsidianCrown : undefined;
    if (sanctuaryTerritory) recipe = region === 'crystal-escarpments' ? crystalSanctuary : undefined;
    if (version >= 7 && region === 'broken-ridges' && (roll & 3) === 2) recipe = stoneVault;
    if (version >= 8 && (roll & 7) === 6 && (region === 'crown-peaks' || region === 'broken-ridges')) recipe = dragonspineRidge;
    if (colossusTerritory) recipe = sleepingColossus;
    if (worldscarTerritory) recipe = worldscar;
    if (observatoryTerritory) recipe = starwatchObservatory;
    if (valleyTerritory) recipe = lostValley;
    if (labyrinthTerritory) recipe = marbleLabyrinth;
    if (gorgeTerritory) recipe = whisperingGorge;
    const variant = recipe?.variants[(probe + (roll >>> 13)) % variantsPerSite];
    if (!variant) continue;
    const discovery = recipe.survey(world, { x, z, ...variant });
    if (!discovery) continue;
    const cells = [...discovery.cells, ...(discovery.cuts ?? []), ...(discovery.sill ?? []),
      ...(discovery.footings ?? []), ...(discovery.roof ?? []), ...(discovery.rim ?? [])];
    if (!cells.every(([x, , z]) => inside(x, z)) ||
      !(discovery.route ?? []).every(point => Array.isArray(point) ? inside(point[0], point[2]) : inside(point.x, point.z)) ||
      !(discovery.shores ?? []).every(([x, z]) => inside(x, z))) continue;
    return { state: 'admitted', family: recipe.name, identity, probes: probe - start + 1, discovery, cursor: null };
  }
  const pending = end < maxProbes;
  return { state: pending ? 'pending' : 'empty', identity, probes: end - start,
    cursor: pending ? { identity, next: end } : null };
}
