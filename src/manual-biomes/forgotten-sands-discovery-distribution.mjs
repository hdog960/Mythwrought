// One sparse, source-qualified discovery per eligible 128-block territory.
import { stepPlayer } from '../physics.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertDiscoveryWitness, surveyDesertDiscovery } from './forgotten-sands-small-discoveries.mjs';
import { openThreeMoonObservatoryWitness, surveyThreeMoonObservatory } from './forgotten-sands-three-moon-observatory.mjs';
import { openDesertWorldwyrmWitness, surveyDesertWorldwyrm } from './forgotten-sands-worldwyrm.mjs';
import { openHollowSunWitness, surveyHollowSun } from './forgotten-sands-hollow-sun.mjs';
import { openDesertCelestialFormWitness, surveyDesertCelestialForm } from './forgotten-sands-celestial-forms.mjs';

export const DESERT_DISCOVERY_TILE_SIZE = 128;
const margin = 20, width = DESERT_DISCOVERY_TILE_SIZE - margin * 2;
const maxProbes = 512;
const observatory = { survey: surveyThreeMoonObservatory, open: openThreeMoonObservatoryWitness };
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

export function surveyDesertDiscoveryTile(world, tx, tz, { cursor = null, limit = 32, catalog = 'original' } = {}) {
  if (![tx, tz].every(Number.isSafeInteger) || Math.max(Math.abs(tx), Math.abs(tz)) > 7800 ||
      !Number.isInteger(limit) || limit < 1 || limit > 64 || world.edits.size !== 0 ||
      !['original', 'celestial'].includes(catalog) ||
      typeof world.generationProfile?.generator !== 'string' || typeof world.desertGroundSourceVersion !== 'string') {
    throw new TypeError('Expected a bounded unedited Desert source');
  }
  const version = catalog === 'celestial' ? 'desert-discovery-tile-v2' : 'desert-discovery-tile-v1';
  const identity = [version, world.desertGroundSourceVersion, world.generationProfile.generator, world.seed, tx, tz].join(':');
  const hash = tileHash(world.seed, tx, tz), ticket = hash % 100;
  const tier = ticket < 2 ? 'colossal' : ticket < 12 ? 'medium' : ticket < 37 ? 'small' : 'wilderness';
  const medium = catalog === 'celestial' ? celestial[(hash >>> 20) & 3] : observatory;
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
    const plan = tier === 'colossal' ? surveyDesertWorldwyrm(world, site) :
      tier === 'medium' ? medium.survey(world, site) : surveyDesertDiscovery(world, site);
    if (!plan) continue;
    const witness = tier === 'colossal' ? openDesertWorldwyrmWitness(world, plan) :
      tier === 'medium' ? medium.open(world, plan) : openDesertDiscoveryWitness(world, plan);
    const route = plan.route ?? plan.approach, bearing = plan.axis ?? 'z';
    const forward = walkRoute(witness, route, bearing);
    if (!forward) continue;
    const reverse = walkRoute(witness, [...route].reverse(), bearing);
    if (reverse) return { state: 'admitted', tier, identity, probes: index - start + 1, cursor: null, plan, walk: { forward, reverse } };
  }
  const pending = end < maxProbes;
  return { state: pending ? 'pending' : 'empty', tier, identity, probes: end - start,
    cursor: pending ? Object.freeze({ identity, next: end }) : null };
}
