import { glacierlandsWeight, mirrorfrostWeight, silverwoodWeight, whiteExpanseWeight } from '../frostbound/mirrorfrost-weight.mjs';
import { surveyGlacierBridge, surveyWhisperingStones, surveyFrozenWorldwyrm, surveyCrownOfWinter } from '../frostbound/landmark-formations.mjs';
import { surveySleepingTitan } from '../frostbound/sleeping-titan.mjs';
import { surveyFrostfireShrine } from '../frostbound/frostfire-shrine.mjs';
import { surveyBrokenCrown } from '../frostbound/broken-crown.mjs';
import { surveyEverfrozenFalls } from '../frostbound/everfrozen-falls.mjs';
import { surveyFrostboundGateway } from '../frostbound/frostbound-gateway.mjs';
import { surveyMammothGraveyard } from '../frostbound/mammoth-graveyard.mjs';
import { surveyGiantsStairway } from '../frostbound/giants-stairway.mjs';
import { surveyCrystalLabyrinth } from '../frostbound/crystal-labyrinth.mjs';
import { surveyShatteredSpire } from '../frostbound/shattered-spire.mjs';
import { frozenLeviathanWeight, surveyFrozenLeviathan } from '../frostbound/frozen-leviathan.mjs';
import { surveyWinterKingsTomb } from '../frostbound/winter-kings-tomb.mjs';
import { surveyIceboundFortress } from '../frostbound/icebound-fortress.mjs';
import { surveyCathedralOfEternalWinter } from '../frostbound/cathedral-of-eternal-winter.mjs';
import { SUNKEN_TEMPLE_WATER, surveySunkenTemple } from '../frostbound/sunken-temple.mjs';
import { FROSTFATHER_MAX_Y, surveyFrostfatherGrove } from '../frostbound/frostfather-grove.mjs';
import { surveyHollowGlacier } from '../frostbound/hollow-glacier.mjs';
import { stepPlayer } from '../physics.mjs';
import { BLOCK, chunkCoord, collides, worldKey } from '../voxel.mjs';
import { physicalRegionAt } from '../world-height.mjs';

// The first four-family tile catalog from Frostbound 9546093f7.
const tileSize = 128, margin = 16, width = tileSize - 2 * margin, area = width * width;
const maxProbes = 4096, cacheLimit = 32, maxLandmarkY = 27;
const effectRange = 24;
const axes = [{ axis: 'x' }, { axis: 'z' }];
const turns = [0, 1, 2, 3].map(turn => ({ turn }));
const catalog = [
  { weight: glacierlandsWeight, survey: surveyGlacierBridge,
    variants: [7, 9, 11, 5].flatMap(span => axes.map(({ axis }) => ({ axis, span }))) },
  { weight: silverwoodWeight, survey: surveyWhisperingStones, variants: axes },
  { weight: glacierlandsWeight, survey: surveyFrozenWorldwyrm, variants: axes },
  { weight: whiteExpanseWeight, survey: surveyCrownOfWinter, variants: turns },
];
const additionalFamilies = [
  { weight: whiteExpanseWeight, survey: surveySleepingTitan, variants: turns },
  { weight: whiteExpanseWeight, survey: surveyFrostfireShrine, variants: turns },
];
const brokenCrown = { weight: whiteExpanseWeight, survey: surveyBrokenCrown, variants: turns };
const falls = { weight: glacierlandsWeight, survey: surveyEverfrozenFalls, variants: turns };
const gateway = { weight: glacierlandsWeight, survey: surveyFrostboundGateway, variants: turns };
const mammoth = { weight: whiteExpanseWeight, survey: surveyMammothGraveyard, variants: turns };
const stairway = { weight: glacierlandsWeight, survey: surveyGiantsStairway, variants: turns };
const labyrinth = { weight: glacierlandsWeight, survey: surveyCrystalLabyrinth, variants: turns };
const spire = { weight: glacierlandsWeight, survey: surveyShatteredSpire, variants: turns };
const leviathan = { weight: frozenLeviathanWeight, survey: surveyFrozenLeviathan, variants: turns };
const tomb = { weight: whiteExpanseWeight, survey: surveyWinterKingsTomb, variants: turns };
const fortress = { weight: whiteExpanseWeight, survey: surveyIceboundFortress, variants: turns };
const cathedral = { weight: whiteExpanseWeight, survey: surveyCathedralOfEternalWinter, variants: turns };
const temple = { weight: mirrorfrostWeight, survey: surveySunkenTemple, variants: axes };
const glacier = { weight: glacierlandsWeight, survey: surveyHollowGlacier, variants: turns };
const grove = { survey: surveyFrostfatherGrove };
const passLayers = ['baseline', 'expanded', 'crown', 'falls', 'gateway'];
const relicLayers = [...passLayers, 'mammoth', 'stairway'];
const labyrinthLayers = [...relicLayers, 'labyrinth', 'spire'];
const tombLayers = [...labyrinthLayers, 'leviathan', 'tomb'];
const cathedralLayers = [...tombLayers, 'fortress', 'cathedral'];
const groveLayers = [...cathedralLayers, 'temple', 'glacier', 'grove'];
const maxYByLayer = { spire: 28, cathedral: 31, grove: FROSTFATHER_MAX_Y };

function tileHash(seed, x, z) {
  let n = Math.imul(seed, 0x9e3779b1) ^ Math.imul(x, 0x7feb352d) ^ Math.imul(z, 0x846ca68b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

function inspectFormationWalk(world, formation, cells) {
  const view = formationView(world, cells);
  const xAxis = formation.axis === 'x';
  function walk(route) {
    const [x, feet, z] = route[0], end = route.at(-1), component = xAxis ? 0 : 2;
    const direction = Math.sign(end[component] - route[0][component]);
    const yaw = xAxis ? direction * Math.PI / 2 : direction === 1 ? 0 : Math.PI;
    const player = { x: x + .5, z: z + .5, feet, yaw, vX: 0, vZ: 0, vY: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
    const along = () => xAxis ? player.x : player.z;
    let frames = 0;
    while ((end[component] + .5 - along()) * direction > .1 && frames < 300) {
      const step = stepPlayer(view, player, { forward: 1 }, 1 / 60);
      if (step.hitWall || collides(view, player.x, player.feet, player.z)) return 0;
      frames++;
    }
    for (let tick = 0; tick < 25; tick++) stepPlayer(view, player, {}, 1 / 60);
    return frames > 0 && frames < 300 && player.onGround && Math.abs(player.feet - end[1]) < .16 &&
      Math.abs(end[component] + .5 - along()) < .5 ? frames : 0;
  }
  const forward = walk(formation.route), reverse = forward && walk(formation.route.toReversed());
  return reverse ? { forward, reverse } : null;
}

const formationCells = formation => new Map(formation.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
const formationView = (world, cells) => ({ get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? world.get(x, y, z) });

export function createAscensionFrostboundLandmarks(world, readNatural, {
  readExpansion, readBrokenCrown, readPasses, readRelics, readLabyrinthAndSpire, readTombAndLeviathan,
  readFortressAndCathedral, readTempleAndGlacier, readGrove,
} = {}) {
  const { seed } = world;
  const source = { seed, get: readNatural, edits: new Map(), _columnPlan: world._columnPlan.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z)
      ? BLOCK.AIR : world.environmentCaves.get(x, y, z) } };
  const expanded = readExpansion && { ...source, get: readExpansion };
  const crownSource = readBrokenCrown && { ...source, get: readBrokenCrown };
  const fallsSource = readPasses && { ...source, get: readPasses };
  const gatewaySource = readPasses && { ...source, get: (x, y, z) => readCell(x, y, z, 'falls') ?? readPasses(x, y, z) };
  const mammothSource = readRelics && { ...source, get: readRelics };
  const stairwaySource = readRelics && { ...source, get: (x, y, z) => readCell(x, y, z, 'mammoth') ?? readRelics(x, y, z) };
  const labyrinthSource = readLabyrinthAndSpire && { ...source, get: readLabyrinthAndSpire };
  const spireSource = readLabyrinthAndSpire && { ...source, get: (x, y, z) =>
    readCell(x, y, z, 'labyrinth') ?? readLabyrinthAndSpire(x, y, z) };
  const leviathanSource = readTombAndLeviathan && { ...source, get: readTombAndLeviathan };
  const tombSource = readTombAndLeviathan && { ...source, get: (x, y, z) =>
    readCell(x, y, z, 'leviathan') ?? readTombAndLeviathan(x, y, z) };
  const fortressSource = readFortressAndCathedral && { ...source, get: readFortressAndCathedral };
  const cathedralSource = readFortressAndCathedral && { ...source, get: (x, y, z) =>
    readCell(x, y, z, 'fortress') ?? readFortressAndCathedral(x, y, z) };
  const templeSource = readTempleAndGlacier && { ...source, get: readTempleAndGlacier };
  const glacierSource = readTempleAndGlacier && { ...source, get: (x, y, z) =>
    readCell(x, y, z, 'temple') ?? readTempleAndGlacier(x, y, z) };
  const groveSource = readGrove && { ...source, get: readGrove };
  // Each successor keeps its authored family index in the original atlas.
  const layers = {
    baseline: { terrain: source, select: roll => catalog[roll % catalog.length], prior: [] },
    expanded: { terrain: expanded, select: roll => additionalFamilies[roll % (catalog.length + additionalFamilies.length) - catalog.length], prior: [] },
    crown: { terrain: crownSource, select: roll => roll % 8 === 7 ? brokenCrown : null, prior: [] },
    falls: { terrain: fallsSource, select: roll => roll % 9 === 8 ? falls : null, prior: ['baseline', 'expanded', 'crown'] },
    gateway: { terrain: gatewaySource, select: roll => roll % 11 === 10 ? gateway : null, prior: ['baseline', 'expanded', 'crown', 'falls'] },
    mammoth: { terrain: mammothSource, select: roll => roll % 10 === 9 ? mammoth : null, prior: passLayers },
    stairway: { terrain: stairwaySource, select: roll => roll % 13 === 12 ? stairway : null, prior: [...passLayers, 'mammoth'] },
    labyrinth: { terrain: labyrinthSource, select: roll => roll % 14 === 13 ? labyrinth : null, prior: relicLayers },
    spire: { terrain: spireSource, select: roll => roll % 15 === 14 ? spire : null, prior: [...relicLayers, 'labyrinth'] },
    leviathan: { terrain: leviathanSource, select: roll => roll % 12 === 11 ? leviathan : null, prior: labyrinthLayers },
    tomb: { terrain: tombSource, select: roll => roll % 16 === 15 ? tomb : null, prior: [...labyrinthLayers, 'leviathan'] },
    fortress: { terrain: fortressSource, select: roll => roll % 17 === 16 ? fortress : null, prior: tombLayers },
    cathedral: { terrain: cathedralSource, select: roll => roll % 18 === 17 ? cathedral : null, prior: [...tombLayers, 'fortress'] },
    temple: { terrain: templeSource, select: roll => roll % 19 === 18 ? temple : null, prior: cathedralLayers },
    glacier: { terrain: glacierSource, select: roll => roll % 20 === 19 ? glacier : null, prior: [...cathedralLayers, 'temple'] },
    grove: { terrain: groveSource, select: roll => roll % 7 === 6 ? grove : null, prior: [...cathedralLayers, 'temple', 'glacier'] },
  };
  const tiles = new Map();
  let activeTile;

  function* formationCandidates(tx, tz, offset, terrain, candidate, options) {
    const { weight, survey, variants } = candidate;
    if (candidate === grove) {
      for (let probe = 0; probe < 64; probe++) {
        const slot = (offset + probe * 19) % 64;
        const formation = survey(terrain, tx * 8 + slot % 8, tz * 8 + Math.floor(slot / 8), options);
        if (formation && [...formation.cells, ...formation.route].every(([x, , z]) =>
          Math.floor(x / tileSize) === tx && Math.floor(z / tileSize) === tz)) yield formation;
      }
      return;
    }
    for (let start = 0; start < maxProbes; start += variants.length) {
      // All original variants at this slot share the same immutable weight.
      const cell = (offset + start / variants.length * 191) % area;
      const x = tx * tileSize + margin + cell % width;
      const z = tz * tileSize + margin + Math.floor(cell / width);
      if (weight(x, z, seed) < .72) continue;
      for (let probe = start; probe < Math.min(start + variants.length, maxProbes); probe++) {
        const variant = (probe + (offset >>> 8)) % variants.length;
        const formation = survey(terrain, { x, z, ...variants[variant], ...options });
        if (formation) yield formation;
      }
    }
  }

  function surveyTile(tx, tz, layer) {
    const offset = tileHash(seed, tx, tz);
    if (offset % 4 !== 0) return null;
    const { terrain, select, prior } = layers[layer];
    const candidate = select(offset >>> 20);
    if (!terrain || !candidate) return null;
    const reservedAt = (x, y, z) => {
      const key = worldKey(x, y, z);
      return prior.some(previous => tileAt(x, z, previous)?.reserved.has(key));
    };
    const inspectWalk = (world, formation) => inspectFormationWalk(world, formation, formationCells(formation));
    const projectFormation = (world, formation) => formationView(world, formationCells(formation));
    for (const formation of formationCandidates(tx, tz, offset, terrain, candidate, { reservedAt, inspectWalk, projectFormation })) {
      const cells = formationCells(formation);
      if (!formation.walk && !inspectFormationWalk(terrain, formation, cells)) continue;
      const upper = new Set();
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      const liquid = formation.liquid ?? [];
      const waterEntries = liquid.length ? new Map() : null;
      for (const [x, y, z] of liquid) {
        const key = worldKey(x, y, z), chunk = worldKey(chunkCoord(x), 0, chunkCoord(z));
        cells.set(key, SUNKEN_TEMPLE_WATER.id);
        if (!waterEntries.has(chunk)) waterEntries.set(chunk, []);
        waterEntries.get(chunk).push([key, SUNKEN_TEMPLE_WATER]);
      }
      for (const [x, y, z] of waterEntries ? [...formation.cells, ...liquid] : formation.cells) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        const owner = physicalRegionAt(x, y, z);
        if (owner.kind === 'upper') upper.add(owner.key);
      }
      const reserved = readPasses ? new Set(cells.keys()) : null;
      if (reserved) for (const [x, feet, z] of formation.route)
        for (const dy of [-1, 0, 1, 2]) reserved.add(worldKey(x, feet + dy, z));
      if (formation.bankSteps) for (const point of formation.bankSteps) reserved.add(worldKey(...point));
      return { cells, upper, reserved, minX, minY, minZ, maxX, maxY, maxZ,
        ...(waterEntries ? { waterEntries } : {}),
        ...(formation.name === 'Frostfire Shrine' ? { frostfire: Object.freeze([...formation.anchor]) } : {}) };
    }
    return null;
  }

  function tileAt(x, z, layer = 'baseline') {
    const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
    let tile = activeTile;
    // A mesh queries many voxels from the same tile. Keep the most recent
    // lookup in the existing cache, including tiles without a formation.
    if (tile?.tx !== tx || tile.tz !== tz) {
      if (Math.max(Math.abs(tx), Math.abs(tz)) > 78000) return null;
      const key = tx + ',' + tz;
      tile = tiles.get(key);
      if (!tile) {
        if (tiles.size === cacheLimit) tiles.delete(tiles.keys().next().value);
        tile = { tx, tz };
        tiles.set(key, tile);
      }
      activeTile = tile;
    }
    if (!Object.hasOwn(tile, layer)) tile[layer] = surveyTile(tx, tz, layer);
    return tile[layer];
  }

  function readCell(x, y, z, layer) {
    if (y < 3 || y > (maxYByLayer[layer] ?? maxLandmarkY) || ![x, y, z].every(Number.isSafeInteger)) return undefined;
    const formation = tileAt(x, z, layer);
    if (!formation || x < formation.minX || x > formation.maxX || y < formation.minY || y > formation.maxY ||
        z < formation.minZ || z > formation.maxZ) return undefined;
    return formation.cells.get(worldKey(x, y, z));
  }

  // Rendering only inspects placements already qualified by resident terrain.
  function frostfireNear(x, z) {
    let nearest = null, best = effectRange * effectRange;
    for (let tz = Math.floor((z - effectRange) / tileSize); tz <= Math.floor((z + effectRange) / tileSize); tz++) {
      for (let tx = Math.floor((x - effectRange) / tileSize); tx <= Math.floor((x + effectRange) / tileSize); tx++) {
        const anchor = tiles.get(tx + ',' + tz)?.expanded?.frostfire;
        if (!anchor || Math.abs(anchor[0]) >= 10_000 || Math.abs(anchor[2]) >= 10_000) continue;
        const distance = (anchor[0] + .5 - x) ** 2 + (anchor[2] + .5 - z) ** 2;
        if (distance < best) { nearest = anchor; best = distance; }
      }
    }
    return nearest;
  }

  function groveCrownOccupied(key) {
    const match = /^sky:(-?\d+),(-?\d+),[0-3]$/.exec(key);
    if (!match) return false;
    const x = Number(match[1]) * 16, z = Number(match[2]) * 16;
    return [x, z].every(Number.isSafeInteger) && tileAt(x, z, 'grove')?.upper.has(key) === true;
  }

  return Object.freeze({
    get: (x, y, z) => readCell(x, y, z, 'baseline'),
    ...(expanded ? { getExpansion: (x, y, z) => readCell(x, y, z, 'expanded'), frostfireNear } : {}),
    ...(crownSource ? { getBrokenCrown: (x, y, z) => readCell(x, y, z, 'crown') } : {}),
    ...(readPasses ? { getPasses: (x, y, z) => readCell(x, y, z, 'gateway') ?? readCell(x, y, z, 'falls') } : {}),
    ...(readRelics ? { getRelics: (x, y, z) => readCell(x, y, z, 'stairway') ?? readCell(x, y, z, 'mammoth') } : {}),
    ...(readLabyrinthAndSpire ? { getLabyrinthAndSpire: (x, y, z) =>
      readCell(x, y, z, 'spire') ?? readCell(x, y, z, 'labyrinth') } : {}),
    ...(readTombAndLeviathan ? { getTombAndLeviathan: (x, y, z) =>
      readCell(x, y, z, 'tomb') ?? readCell(x, y, z, 'leviathan') } : {}),
    ...(readFortressAndCathedral ? { getFortressAndCathedral: (x, y, z) =>
      readCell(x, y, z, 'cathedral') ?? readCell(x, y, z, 'fortress') } : {}),
    ...(readTempleAndGlacier ? {
      getTempleAndGlacier: (x, y, z) => readCell(x, y, z, 'glacier') ?? readCell(x, y, z, 'temple'),
      templeWaterState: (x, y, z) => readCell(x, y, z, 'temple') === SUNKEN_TEMPLE_WATER.id ? SUNKEN_TEMPLE_WATER : null,
      templeWaterEntries: (cx, cz) => tileAt(cx * 16, cz * 16, 'temple')?.waterEntries?.get(worldKey(cx, 0, cz)) ?? [],
    } : {}),
    ...(groveSource ? {
      getGrove: (x, y, z) => readCell(x, y, z, 'grove'), groveCrownOccupied,
      reserves: (x, y, z) => {
        const key = worldKey(x, y, z);
        return groveLayers.some(layer => tileAt(x, z, layer)?.reserved.has(key));
      },
    } : {}),
    occupied(key) {
      if (groveSource && groveCrownOccupied(key)) return true;
      const match = /^sky:(-?\d+),(-?\d+),0$/.exec(key);
      if (!match) return false;
      const x = Number(match[1]) * 16, z = Number(match[2]) * 16;
      return [x, z].every(Number.isSafeInteger) && (tileAt(x, z)?.upper.has(key) === true ||
        Boolean(expanded && tileAt(x, z, 'expanded')?.upper.has(key)) ||
        Boolean(crownSource && tileAt(x, z, 'crown')?.upper.has(key)) ||
        Boolean(readPasses && (tileAt(x, z, 'falls')?.upper.has(key) || tileAt(x, z, 'gateway')?.upper.has(key))) ||
        Boolean(readRelics && (tileAt(x, z, 'mammoth')?.upper.has(key) || tileAt(x, z, 'stairway')?.upper.has(key))) ||
        Boolean(readLabyrinthAndSpire && (tileAt(x, z, 'labyrinth')?.upper.has(key) || tileAt(x, z, 'spire')?.upper.has(key))) ||
        Boolean(readTombAndLeviathan && (tileAt(x, z, 'leviathan')?.upper.has(key) || tileAt(x, z, 'tomb')?.upper.has(key))) ||
        Boolean(readFortressAndCathedral && (tileAt(x, z, 'fortress')?.upper.has(key) || tileAt(x, z, 'cathedral')?.upper.has(key))) ||
        Boolean(readTempleAndGlacier && tileAt(x, z, 'glacier')?.upper.has(key)));
    },
  });
}
