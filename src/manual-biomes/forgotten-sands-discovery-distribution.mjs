// One sparse, source-qualified discovery per eligible 128-block territory.
import { stepPlayer } from '../physics.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertDiscoveryWitness, surveyDesertDiscovery } from './forgotten-sands-small-discoveries.mjs';
import { openThreeMoonObservatoryWitness, surveyThreeMoonObservatory } from './forgotten-sands-three-moon-observatory.mjs';
import { openDesertWorldwyrmWitness, surveyDesertWorldwyrm } from './forgotten-sands-worldwyrm.mjs';
import { openHollowSunWitness, surveyHollowSun } from './forgotten-sands-hollow-sun.mjs';
import { openDesertCelestialFormWitness, surveyDesertCelestialForm } from './forgotten-sands-celestial-forms.mjs';
import { openLostOasisWitness, surveyLostOasis } from './forgotten-sands-lost-oasis.mjs';
import { surveyTwinMawSentinel } from './forgotten-sands-twin-maw.mjs';
import { openLostTempleWitness, surveyLostTemple } from './forgotten-sands-lost-temple.mjs';
import { surveyDesertFallenGiant } from './forgotten-sands-fallen-giant.mjs';
import { surveySandstoneArch } from './forgotten-sands-sandstone-arch.mjs';
import { openDesertBasinWitness, surveyDesertBasin } from './forgotten-sands-dry-basin.mjs';
import { oasisSites } from './environment-oasis.mjs';

export const DESERT_DISCOVERY_TILE_SIZE = 128;
const margin = 20, width = DESERT_DISCOVERY_TILE_SIZE - margin * 2;
const maxProbes = 512;
const observatory = { survey: surveyThreeMoonObservatory, open: openThreeMoonObservatoryWitness };
const lostTemple = { survey: surveyLostTemple, open: openLostTempleWitness };
const celestial = [observatory, { survey: surveyHollowSun, open: openHollowSunWitness },
  { survey: (world, site) => surveyDesertCelestialForm(world, { ...site, family: 'singing-spires' }), open: openDesertCelestialFormWitness },
  { survey: (world, site) => surveyDesertCelestialForm(world, { ...site, family: 'serpent-altars' }), open: openDesertCelestialFormWitness }];

function tileHash(seed, tx, tz) {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(tx, 0x7feb352d) ^ Math.imul(tz, 0x846ca68b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function walkRoute(world, route, axis) {
  const [x, feet, z] = route[0], end = route.at(-1), component = axis === 'x' ? 0 : 2;
  const direction = Math.sign(end[component] - route[0][component]);
  const yaw = axis === 'x' ? direction * Math.PI / 2 : direction > 0 ? 0 : Math.PI;
  const actor = { x: x + .5, feet, z: z + .5, yaw, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  const goal = end[component] + .5, along = () => component === 0 ? actor.x : actor.z;
  let frames = 0;
  while ((goal - along()) * direction > .1 && frames < 400) {
    if (stepPlayer(world, actor, { forward: 1 }, 1 / 60).hitWall) return 0;
    frames++;
  }
  for (let i = 0; i < 25; i++) stepPlayer(world, actor, {}, 1 / 60);
  return frames < 400 && actor.onGround && Math.abs(actor.feet - end[1]) < .16 && Math.abs(goal - along()) < .5 ? frames : 0;
}

function qualifyWalk(witness, plan) {
  const route = plan.route ?? plan.approach, bearing = plan.axis ?? 'z';
  const forward = walkRoute(witness, route, bearing);
  const reverse = forward ? walkRoute(witness, [...route].reverse(), bearing) : 0;
  return reverse ? { forward, reverse } : null;
}

function surveyOases(world, tx, tz, cursor, limit, identity) {
  const left = tx * DESERT_DISCOVERY_TILE_SIZE, top = tz * DESERT_DISCOVERY_TILE_SIZE;
  const centers = new Map();
  for (const ix of [0, 64, 127]) for (const iz of [0, 64, 127]) {
    const biome = v6BiomeAt(left + ix, top + iz, world.seed);
    if (biome?.name === 'desert') centers.set(biome.center.join(','), biome.center);
  }
  const sites = new Map();
  for (const center of centers.values()) {
    for (const [x, z] of oasisSites(center, world.seed)) {
      if (x < left + margin || x >= left + margin + width || z < top + margin || z >= top + margin + width) continue;
      sites.set(x + ',' + z, [x, z]);
    }
  }
  const candidates = [...sites.values()].flatMap(([x, z]) => [0, 1, 2, 3].map(turn => ({ x, z, turn })));
  const start = cursor?.next ?? 0, end = Math.min(start + limit, candidates.length);
  if (cursor && (cursor.identity !== identity || !Number.isInteger(start) || start < 0 || start >= candidates.length)) {
    throw new TypeError('Stale Desert oasis survey cursor');
  }
  for (let probe = start; probe < end; probe++) {
    const plan = surveyLostOasis(world, candidates[probe]);
    if (!plan) continue;
    const walk = qualifyWalk(openLostOasisWitness(world, plan), plan);
    if (walk) return { state: 'admitted', tier: 'small', identity, probes: probe - start + 1, cursor: null, plan, walk };
  }
  const pending = end < candidates.length;
  return { state: pending ? 'pending' : 'empty', tier: 'small', identity, probes: end - start,
    cursor: pending ? Object.freeze({ identity, next: end }) : null };
}

export function surveyDesertDiscoveryTile(world, tx, tz, { cursor = null, limit = 32, catalog = 'original' } = {}) {
  if (![tx, tz].every(Number.isSafeInteger) || Math.max(Math.abs(tx), Math.abs(tz)) > 7800 ||
      !Number.isInteger(limit) || limit < 1 || limit > 64 || world.edits.size !== 0 ||
      !['original', 'celestial', 'oases', 'monuments', 'buried', 'remains', 'landforms', 'terrain'].includes(catalog) ||
      typeof world.generationProfile?.generator !== 'string' || typeof world.desertGroundSourceVersion !== 'string') {
    throw new TypeError('Expected a bounded unedited Desert source');
  }
  const version = catalog === 'terrain' ? 'desert-discovery-tile-v7' :
    catalog === 'landforms' ? 'desert-discovery-tile-v6' : catalog === 'remains' ? 'desert-discovery-tile-v5' :
    catalog === 'buried' ? 'desert-discovery-tile-v4' :
    catalog === 'monuments' ? 'desert-discovery-tile-v3' : catalog === 'oases' ? 'desert-oasis-tile-v1' :
    catalog === 'celestial' ? 'desert-discovery-tile-v2' : 'desert-discovery-tile-v1';
  const identity = [version, world.desertGroundSourceVersion, world.generationProfile.generator, world.seed, tx, tz].join(':');
  if (catalog === 'oases') return surveyOases(world, tx, tz, cursor, limit, identity);
  const hash = tileHash(world.seed, tx, tz), ticket = hash % 100;
  const tier = ticket < 2 ? 'colossal' : ticket < 12 ? 'medium' : ticket < 37 ? 'small' : 'wilderness';
  const terrain = catalog === 'terrain', landforms = terrain || catalog === 'landforms';
  const slot = (catalog === 'buried' || catalog === 'remains' || landforms) ? (hash >>> 20) % 6 :
    catalog === 'monuments' ? (hash >>> 20) % 5 : catalog === 'celestial' ? (hash >>> 20) & 3 : 0;
  const sentinel = tier === 'medium' && slot === 4;
  const medium = slot === 5 ? lostTemple : celestial[slot];
  const giant = tier === 'colossal' && (catalog === 'remains' || landforms) && ((hash >>> 19) & 1) === 1;
  const minorRoll = (hash >>> 16) & 3, basin = terrain && minorRoll === 2;
  const smallSurvey = basin ? surveyDesertBasin : landforms && minorRoll === 3 ? surveySandstoneArch : surveyDesertDiscovery;
  const openSmall = basin ? openDesertBasinWitness : openDesertDiscoveryWitness;
  const colossalSurvey = giant ? surveyDesertFallenGiant : surveyDesertWorldwyrm;
  const openColossal = giant ? openDesertDiscoveryWitness : openDesertWorldwyrmWitness;
  const start = cursor?.next ?? 0;
  if (cursor && (cursor.identity !== identity || !Number.isInteger(start) || start < 0 || start >= maxProbes || tier === 'wilderness')) {
    throw new TypeError('Stale Desert discovery cursor');
  }
  if (tier === 'wilderness') return { state: 'empty', tier, identity, probes: 0, cursor: null };
  const end = Math.min(start + limit, maxProbes);
  for (let index = start; index < end; index++) {
    // 193 is coprime to 88². Keep the full footprint clear of tile borders.
    const cell = ((hash >>> 8) + index * 193) % (width * width);
    const x = tx * DESERT_DISCOVERY_TILE_SIZE + margin + cell % width;
    const z = tz * DESERT_DISCOVERY_TILE_SIZE + margin + Math.floor(cell / width);
    const biome = v6BiomeAt(x, z, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .91) continue;
    const axis = (hash + index) % 2 === 0 ? 'x' : 'z';
    const family = (hash >>> 16) % 2 === 0 ? 'exposed-fossil' : 'buried-fragment';
    const site = { x, z, axis, family };
    if (sentinel) {
      const plan = surveyTwinMawSentinel(world, site);
      if (!plan) continue;
      const witness = openDesertDiscoveryWitness(world, plan);
      const passages = plan.routes.map(route => qualifyWalk(witness, { route, axis }));
      if (passages.every(Boolean)) {
        return { state: 'admitted', tier, identity, probes: index - start + 1, cursor: null, plan, walk: { passages } };
      }
      continue;
    }
    const plan = tier === 'colossal' ? colossalSurvey(world, site) :
      tier === 'medium' ? medium.survey(world, site) : smallSurvey(world, site);
    if (!plan) continue;
    const witness = tier === 'colossal' ? openColossal(world, plan) :
      tier === 'medium' ? medium.open(world, plan) : openSmall(world, plan);
    const walk = qualifyWalk(witness, plan);
    if (walk) return { state: 'admitted', tier, identity, probes: index - start + 1, cursor: null, plan, walk };
  }
  const pending = end < maxProbes;
  return { state: pending ? 'pending' : 'empty', tier, identity, probes: end - start,
    cursor: pending ? Object.freeze({ identity, next: end }) : null };
}
