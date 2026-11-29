// Detached Frostbound landmark survey with bounded, resumable tile probes.
import { glacierlandsWeight } from './s4-glacierlands.mjs';
import { silverwoodWeight } from './s4-silverwood-barrens.mjs';
import { whiteExpanseWeight } from './s4-white-expanse.mjs';
import { inspectFrostboundFormationWalk, surveyGlacierBridge } from './s7-glacier-bridge.mjs';
import { surveyWhisperingStones } from './s6-whispering-stones.mjs';
import { surveyFrozenWorldwyrm } from './s8-frozen-worldwyrm.mjs';
import { surveyCrownOfWinter } from './s8-crown-of-winter.mjs';
import { surveySleepingTitan } from './s8-sleeping-titan.mjs';
import { surveyFrostfireShrine } from './s7-frostfire-shrine.mjs';
import { surveyFrostfatherGrove } from './s7-frostfather-grove.mjs';
import { surveyBrokenCrown } from './s7-broken-crown.mjs';
import { surveyEverfrozenFalls } from './s5-everfrozen-falls.mjs';
import { surveyMammothGraveyard } from './s6-mammoth-graveyard.mjs';
import { surveyFrostboundGateway } from './s7-frostbound-gateway.mjs';
import { surveyGiantsStairway } from './s7-giants-stairway.mjs';
import { surveyCrystalLabyrinth } from './s7-crystal-labyrinth.mjs';
import { surveyShatteredSpire } from './s7-shattered-spire.mjs';
import { surveyWinterKingsTomb } from './s7-winter-kings-tomb.mjs';
import { surveyIceboundFortress } from './s7-icebound-fortress.mjs';
import { surveyCathedralOfEternalWinter } from './s8-cathedral-of-eternal-winter.mjs';
import { surveySunkenTemple } from './s7-sunken-temple.mjs';
import { mirrorfrostWeight } from './s4-mirrorfrost-basin.mjs';
import { surveyHollowGlacier } from './s8-hollow-glacier.mjs';
import { frozenLeviathanWeight, surveyFrozenLeviathan } from './s8-frozen-leviathan.mjs';

const size = 128, margin = 16, width = size - 2 * margin, area = width * width;
const axes = [{ axis: 'x' }, { axis: 'z' }];
const turns = [0, 1, 2, 3].map(turn => ({ turn }));
const bridge = { name: 'Glacier Bridge', weight: glacierlandsWeight, survey: surveyGlacierBridge,
  variants: [7, 9, 11, 5].flatMap(span => axes.map(({ axis }) => ({ axis, span }))) };
const catalog = [bridge,
  { name: 'Whispering Stones', weight: silverwoodWeight, survey: surveyWhisperingStones, variants: axes },
  { name: 'Frozen Worldwyrm', weight: glacierlandsWeight, survey: surveyFrozenWorldwyrm, variants: axes },
  { name: 'Crown of Winter', weight: whiteExpanseWeight, survey: surveyCrownOfWinter, variants: turns }];
const extended = [...catalog,
  { name: 'Sleeping Titan', weight: whiteExpanseWeight, survey: surveySleepingTitan, variants: turns },
  { name: 'Frostfire Shrine', weight: whiteExpanseWeight, survey: surveyFrostfireShrine, variants: turns }];
const grove = { name: 'Frostfather Grove', survey: surveyFrostfatherGrove };
const groveCatalog = [...extended, grove];
const crownCatalog = [...groveCatalog, { name: 'Broken Crown', weight: whiteExpanseWeight, survey: surveyBrokenCrown, variants: turns }];
const fallsCatalog = [...crownCatalog,
  { name: 'Everfrozen Falls', weight: glacierlandsWeight, survey: surveyEverfrozenFalls, variants: turns }];
const mammothCatalog = [...fallsCatalog,
  { name: 'Mammoth Graveyard', weight: whiteExpanseWeight, survey: surveyMammothGraveyard, variants: turns }];
const gatewayCatalog = [...mammothCatalog,
  { name: 'Frostbound Gateway', weight: glacierlandsWeight, survey: surveyFrostboundGateway, variants: turns }];
const leviathanCatalog = [...gatewayCatalog,
  { name: 'Frozen Leviathan', weight: frozenLeviathanWeight, survey: surveyFrozenLeviathan, variants: turns }];
const stairwayCatalog = [...leviathanCatalog,
  { name: "Giant's Stairway", weight: glacierlandsWeight, survey: surveyGiantsStairway, variants: turns }];
const labyrinthCatalog = [...stairwayCatalog,
  { name: 'Crystal Labyrinth', weight: glacierlandsWeight, survey: surveyCrystalLabyrinth, variants: turns }];
const spireCatalog = [...labyrinthCatalog,
  { name: 'Shattered Spire', weight: glacierlandsWeight, survey: surveyShatteredSpire, variants: turns }];
const tombCatalog = [...spireCatalog,
  { name: "Winter King's Tomb", weight: whiteExpanseWeight, survey: surveyWinterKingsTomb, variants: turns }];
const fortressCatalog = [...tombCatalog,
  { name: 'Icebound Fortress', weight: whiteExpanseWeight, survey: surveyIceboundFortress, variants: turns }];
const cathedralCatalog = [...fortressCatalog,
  { name: 'Cathedral of Eternal Winter', weight: whiteExpanseWeight, survey: surveyCathedralOfEternalWinter, variants: turns }];
const sunkenCatalog = [...cathedralCatalog,
  { name: 'Sunken Temple', weight: mirrorfrostWeight, survey: surveySunkenTemple, variants: axes }];
const catalogs = new Map([
  [2, catalog],
  [3, extended],
  [4, groveCatalog],
  [5, crownCatalog],
  [6, fallsCatalog],
  [7, mammothCatalog],
  [8, gatewayCatalog],
  [9, leviathanCatalog],
  [10, stairwayCatalog],
  [11, labyrinthCatalog],
  [12, spireCatalog],
  [13, tombCatalog],
  [14, fortressCatalog],
  [15, cathedralCatalog],
  [16, sunkenCatalog],
  [17, [...sunkenCatalog,
    { name: 'Hollow Glacier', weight: glacierlandsWeight, survey: surveyHollowGlacier, variants: turns }]]
]);

function tileHash(seed, x, z) {
  let n = Math.imul(seed, 0x9e3779b1) ^ Math.imul(x, 0x7feb352d) ^ Math.imul(z, 0x846ca68b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

export function surveyGlacierBridgeTile(world, tx, tz, { cursor = null, limit = 32 } = {}) {
  return surveyTile(world, tx, tz, cursor, limit, 1);
}

export function surveyFrostboundLandmarkTile(world, tx, tz, { cursor = null, limit = 32, version = 2 } = {}) {
  if (!catalogs.has(version)) throw new TypeError('Unknown Frostbound landmark catalog version');
  return surveyTile(world, tx, tz, cursor, limit, version);
}

function surveyTile(world, tx, tz, cursor, limit, version) {
  if (![tx, tz].every(Number.isSafeInteger) || Math.max(Math.abs(tx), Math.abs(tz)) > 78_000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 64 ||
      typeof world.forestSourceVersion !== 'string' || world.edits.size !== 0) {
    throw new TypeError('Landmark survey needs a bounded unedited Frostbound source');
  }
  const start = cursor?.next ?? 0, offset = tileHash(world.seed, tx, tz);
  const families = catalogs.get(version), useCatalog = Boolean(families);
  const identity = [useCatalog ? 'frostbound-landmark-tile-v' + version : 'glacier-bridge-tile-v1',
    world.forestSourceVersion, world.seed, tx, tz].join(':');
  const source = useCatalog ? families[(offset >>> 20) % families.length] : bridge;
  const { variants } = source;
  const endOfTile = source === grove ? 64 : useCatalog ? 4096 : area * variants.length;
  const family = useCatalog ? { family: source.name } : {};
  if (cursor && (cursor.identity !== identity || !Number.isInteger(start) || start < 0 || start >= endOfTile || offset % 4 !== 0)) {
    throw new TypeError('Stale Frostbound landmark survey cursor');
  }
  if (offset % 4 !== 0) return { state: 'empty', identity, probes: 0, cursor: null, ...family };
  const end = Math.min(start + limit, endOfTile);
  for (let probe = start; probe < end; probe++) {
    const formation = source === grove ? surveyGroveChunk(world, tx, tz, offset, probe) :
      surveyFormation(world, tx, tz, offset, probe, source);
    const walk = formation?.walk ?? (formation ? inspectFrostboundFormationWalk(world, formation) : null);
    if (walk) return { state: 'admitted', identity, probes: probe - start + 1,
      ...(useCatalog ? { formation, ...family } : { bridge: formation }), walk };
  }
  const pending = end < endOfTile;
  return { state: pending ? 'pending' : 'empty', identity, probes: end - start,
    cursor: pending ? Object.freeze({ identity, next: end }) : null, ...family };
}

function surveyFormation(world, tx, tz, offset, probe, source) {
  const { variants } = source;
  const slot = Math.floor(probe / variants.length), variant = (probe + (offset >>> 8)) % variants.length;
  // 191 is coprime to the 96×96 interior, so every coordinate occurs once.
  const cell = (offset + slot * 191) % area;
  const x = tx * size + margin + cell % width, z = tz * size + margin + Math.floor(cell / width);
  return source.weight(x, z, world.seed) >= .72 ? source.survey(world, { x, z, ...variants[variant] }) : null;
}

function surveyGroveChunk(world, tx, tz, offset, probe) {
  // An ancient root already belongs to a forest chunk. Visit each chunk once.
  const slot = (offset + probe * 19) % 64;
  const formation = grove.survey(world, tx * 8 + slot % 8, tz * 8 + Math.floor(slot / 8));
  if (!formation || [...formation.cells, ...formation.route].some(([x, , z]) =>
    Math.floor(x / size) !== tx || Math.floor(z / size) !== tz)) return null;
  return formation;
}
