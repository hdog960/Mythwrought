import { nativeModel17 } from '../aetherwilds/native-admission-seventeen.mjs';
import { batch2Intent } from '../aetherwilds/native-batch-two.mjs';
import { batch3Intent } from '../aetherwilds/native-batch-three.mjs';
import { batch4Intent } from '../aetherwilds/native-batch-four.mjs';
import { batch5Intent } from '../aetherwilds/native-batch-five.mjs';
import { NATIVE_CREATURES, nativeIntent } from '../aetherwilds/native-creatures.mjs';
import { aimedCreature } from '../mobs/behavior.mjs';
import { MobCombat } from '../mobs/combat.mjs';
import { DEFAULT_ACTIVE_MOBS, MobEngine } from '../mobs/engine.mjs';
import { createLiveMobRenderer } from '../mobs/live-render.mjs';
import { getSpecies } from '../mobs/species.mjs';
import { createWorldQuery, DEFAULT_MOB_QUERY_RADIUS } from '../mobs/world-query.mjs';
import { advanceWorkplaceActor, ELDERWOOD_WORKERS, workerPositionIsValid } from './aetherwilds-workplace-actors.mjs';
import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { runtimeSectionBounds, runtimeSectionForY } from '../world-height.mjs';
import { BLOCK } from '../voxel.mjs';

const toRGB = value => [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255);

function habitatWitnesses([x, feet, z], { radius, height }) {
  // A surveyed body fits within two adjacent owners on each axis.
  const inset = 1e-5;
  return [x - radius + inset, x + radius - inset].flatMap(px =>
    [z - radius + inset, z + radius - inset].flatMap(pz =>
      [feet - .05, feet + height - inset].map(y => [px, y, pz])));
}
function nativeAnimal(id, displayName, template, home, flying, {
  model, intent = nativeIntent, wings = flying ? [1, 2] : [],
} = {}) {
  const original = model ?? NATIVE_CREATURES.find(creature => creature.id === id);
  const prototype = getSpecies(template);
  const corners = original.body.map(box => [Math.abs(box.x) + box.w / 2, Math.abs(box.z) + box.d / 2]);
  const halfWidth = Math.max(...corners.flat());
  // Large bodies need an envelope that also clears the authored model as it turns.
  const radius = halfWidth <= DEFAULT_MOB_QUERY_RADIUS ? halfWidth :
    Math.max(...corners.map(([x, z]) => Math.hypot(x, z)));
  const body = Object.freeze({ collision: 'aabb', radius,
    height: Math.max(...original.body.map(box => box.y + box.h / 2)),
  });
  const species = Object.freeze({ ...prototype, id, displayName, body,
    habitat: Object.freeze({ ...prototype.habitat, biomes: Object.freeze([original.biome]), depth: Object.freeze([28, 50]) }),
    render: Object.freeze({ ...prototype.render, model: id }),
  });
  const palette = original.palette.map(toRGB);
  const mesh = Float32Array.from(original.body.flatMap(({ x, y, z, w, h, d }, index) => {
    const shape = prototypeSurfaceMesh({ prototypeOnly: true,
      boxes: [[x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]] });
    const wing = wings.includes(index);
    const [r, g, b] = palette[Number(wing || !flying && index === 1)];
    return [...shape.indices].flatMap(vertex => {
      const i = vertex * 3;
      const shade = shape.normals[i + 1] > 0 ? 1 : shape.normals[i + 1] < 0 ? .62 : .83;
      return [...shape.positions.subarray(i, i + 3), r * shade, g * shade, b * shade, wing ? 4 : 0];
    });
  }));
  const style = original.kind ?? original.style;
  const warning = style ? 'prepare-' + style : original.behavior;
  return Object.freeze({ id, biome: original.biome, hostile: original.hostile, style, warning,
    home: Object.freeze(home), species, mesh, intent, flying,
    habitat: model ? habitatWitnesses(home, body) : null, range: original.range ?? 8 });
}

const meadow = nativeAnimal('aw:meadow-glider', 'Meadow Glider', 'cloudfinch', [-1960.5, 34, -2026.5], true);
const lantern = nativeAnimal('aw:bark-lantern', 'Bark Lantern', 'fox', [-2221.5, 42, -1837.5], false);
const hopper = nativeAnimal('aw:prism-hopper', 'Prism Hopper', 'rabbit', [-1961.5, 33, -2477.5], false);
const skitter = nativeAnimal('aw:spore-skitter', 'Spore Skitter', 'giant-spider', [-1964.5, 48, -1584.5], false);
const wraithling = nativeAnimal('aw:mire-wraithling', 'Mire Wraithling', 'thornwraith', [-810.5, 39, -688.5], false);
const hornback = nativeAnimal('aw:dune-hornback', 'Dune Hornback', 'ashfang', [-2286.5, 26, -2351.5], false);
const petal = nativeAnimal('aw:petal-runner', 'Petal Runner', 'rabbit', [-1972.5, 28, -1977.5], false,
  { model: nativeModel17('aw:petal-runner'), intent: batch2Intent });
const thorn = nativeAnimal('aw:thorn-maw', 'Thorn Maw', 'ashfang', [-2022.5, 32, -2089.5], false,
  { model: nativeModel17('aw:thorn-maw'), intent: batch2Intent });
const batchTwoSites = [
  ['aw:root-tortoise', 'rabbit', [-2146.5, 41, -1747.5]],
  ['aw:hollow-bough', 'thornwraith', [-2299.5, 34, -1825.5]],
  ['aw:cap-waddler', 'chicken', [-1918.5, 38, -1564.5]],
  ['aw:mycelial-lurker', 'giant-spider', [-1914.5, 38, -1625.5]],
  ['aw:veil-moth', 'cloudfinch', [-864.5, 35, -652.5]],
  ['aw:bog-sentinel', 'thornwraith', [-748.5, 32, -747.5]],
  ['aw:glass-grazer', 'sheep', [-2007.5, 30, -2463.5]],
  ['aw:facet-stinger', 'giant-spider', [-1919.5, 27, -2423.5]],
  ['aw:sand-sailer', 'fox', [-2329.5, 23, -2305.5]],
  ['aw:suncrest-hunter', 'ashfang', [-2226.5, 36, -2417.5]],
];
const batchThreeSites = [
  ['aw:dewback', 'rabbit', [-2010.5, 32, -2004.5]],
  ['aw:bramble-kite', 'harpy', [-1969.5, 38, -2092.5], [1, 2]],
  ['aw:acorn-burrower', 'fox', [-2300.5, 35, -1755.5]],
  ['aw:branch-scythe', 'thornwraith', [-2319.5, 37, -1869.5]],
  ['aw:puff-shepherd', 'sheep', [-1992.5, 42, -1538.5]],
  ['aw:gill-ripper', 'giant-spider', [-2042.5, 43, -1638.5]],
  ['aw:mist-crawler', 'fox', [-857.5, 19, -602.5]],
  ['aw:lament-owl', 'harpy', [-751.5, 21, -618.5], [2, 3]],
  ['aw:opal-skipper', 'rabbit', [-1956.5, 36, -2535.5]],
  ['aw:quartz-bastion', 'hollowbound', [-1895.5, 32, -2516.5]],
  ['aw:dune-piper', 'rabbit', [-2359.5, 23, -2269.5]],
  ['aw:sable-jackal', 'sandstalker', [-2290.5, 25, -2433.5]],
];
const batchFourSites = [
  ['aw:clover-doe', 'deer', [-2014.5, 29, -2050.5]],
  ['aw:gale-mantis', 'thornwraith', [-2022.5, 29, -1964.5]],
  ['aw:bark-marmot', 'fox', [-2225.5, 46, -1791.5]],
  ['aw:root-hook', 'thornwraith', [-2267.5, 45, -1931.5]],
  ['aw:spore-tender', 'chicken', [-2022.5, 33, -1564.5]],
  ['aw:cap-ram', 'ashfang', [-1886.5, 41, -1590.5]],
  ['aw:lantern-slug', 'mossback', [-728.5, 26, -653.5]],
  ['aw:fen-hook', 'hollowbound', [-896.5, 35, -602.5]],
  ['aw:mirror-finch', 'cloudfinch', [-2027.5, 39, -2543.5], [1, 2]],
  ['aw:prism-drill', 'shardmaw', [-1883.5, 31, -2447.5]],
  ['aw:sand-tumbler', 'rabbit', [-2376.5, 36, -2438.5]],
  ['aw:sun-claw', 'sandstalker', [-2376.5, 29, -2312.5]],
];
const batchFiveSites = [
  ['aw:wind-hare', 'rabbit', [-1898.5, 32, -2034.5]],
  ['aw:meadow-stalker', 'briarlurker', [-1885.5, 29, -2104.5]],
  ['aw:canopy-vole', 'fox', [-2203.5, 42, -1735.5]],
  ['aw:bough-breaker', 'troll', [-2323.5, 34, -1786.5]],
  ['aw:cap-beetle', 'chicken', [-1996.5, 44, -1498.5]],
  ['aw:spore-warden', 'thornwraith', [-2058.5, 35, -1549.5]],
  ['aw:fog-moth', 'cloudfinch', [-720.5, 19, -691.5], [1, 2]],
  ['aw:grave-hound', 'sandstalker', [-716.5, 29, -770.5]],
  ['aw:opal-crab', 'mossback', [-1871.5, 36, -2567.5]],
  ['aw:shard-kestrel', 'harpy', [-2043.5, 41, -2502.5], [1, 2]],
  ['aw:amber-gecko', 'fox', [-2247.5, 32, -2453.5]],
  ['aw:dune-hammer', 'ashfang', [-2196.5, 36, -2453.5]],
];
const petalCover = Object.freeze([{ cell: [-1971, 28, -1978], material: 'aw:sun-grass' }]);
const cover = Object.freeze([
  { cell: [-2222, 42, -1836], material: 'aw:amber-frond' },
  { cell: [-2223, 42, -1836], material: 'aw:rootbell' },
]);
const ELDERWOOD_WORKPLACE_ACTIONS = [
  { species: 'aw:root-archivist', intent: 'share-lore', kind: 'archivist-lore' },
  { species: 'aw:seed-trader', intent: 'offer-trade', kind: 'seed-exchange' },
  { species: 'aw:leaf-weaver', intent: 'weave-fiber', kind: 'leaf-weaving' },
  { species: 'aw:canopy-healer', intent: 'offer-aid', kind: 'canopy-aid' },
];
const sceneFields = ['seed', 'next', 'maxEntities', 'maxActive', 'entities'];
const actorFields = ['id', 'species', 'origin', 'position', 'velocity', 'yaw', 'state', 'health', 'homeChunk',
  'important', 'juvenile', 'randomState'];
function surveyedAnimal(id, template, home, intent, wings = []) {
  const name = id.slice(3).split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  return nativeAnimal(id, name, template, home, wings.length > 0, { model: nativeModel17(id), intent, wings });
}

let seed19Actors;
function sourceAnimals(seed) {
  if (seed !== 19) return [meadow];
  return seed19Actors ??= [meadow, lantern, hopper, skitter, wraithling, hornback, ...ELDERWOOD_WORKERS, petal, thorn,
    ...batchTwoSites.map(([id, template, home]) =>
      surveyedAnimal(id, template, home, batch2Intent, id === 'aw:veil-moth' ? [1, 2] : [])),
    ...batchThreeSites.map(([id, template, home, wings]) => surveyedAnimal(id, template, home, batch3Intent, wings)),
    ...batchFourSites.map(([id, template, home, wings]) => surveyedAnimal(id, template, home, batch4Intent, wings)),
    ...batchFiveSites.map(([id, template, home, wings]) => surveyedAnimal(id, template, home, batch5Intent, wings)),
  ];
}
const activeCapacity = capacity => Math.min(capacity, DEFAULT_ACTIVE_MOBS);
const exact = (value, fields) => value && Object.keys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(value, field));
const vector = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
export const NATIVE_CREATURE_STRIKE = 8;

function validCreatureHealth(row, animal) {
  const maximum = animal.species.combat.health;
  if (!animal.hostile) return row.health === maximum && row.state !== 'downed';
  if (row.health === 0) return row.state === 'downed';
  return ['active', 'idle', 'dormant'].includes(row.state) && row.health > 0 && row.health <= maximum &&
    Number.isInteger((maximum - row.health) / NATIVE_CREATURE_STRIKE);
}

export function validAetherwildsWildlife(checkpoint, seed) {
  const animals = sourceAnimals(seed), capacity = checkpoint?.maxEntities;
  const legacyCapacity = seed === 19 && [2, 3, 4, 6, 10, 12, 22, 34].includes(capacity);
  if (!exact(checkpoint, sceneFields) || checkpoint.seed !== (seed | 0) ||
      !legacyCapacity && capacity !== animals.length || checkpoint.maxActive !== activeCapacity(capacity) || !Array.isArray(checkpoint.entities) ||
      checkpoint.entities.length < 1 || checkpoint.entities.length > capacity ||
      checkpoint.next !== checkpoint.entities.length || checkpoint.entities[0]?.species !== meadow.id) return false;
  const allowed = animals.slice(0, capacity);
  const seen = new Set();
  const prefix = 'mob-' + (seed >>> 0).toString(36) + '-';
  return checkpoint.entities.every((row, index) => {
    const animal = allowed.find(entry => entry.id === row?.species);
    if (!animal || seen.has(animal.id)) return false;
    seen.add(animal.id);
    const [x, y, z] = animal.home;
    return exact(row, actorFields) && row.id === prefix + (index + 1).toString(36) &&
      vector(row.origin) && row.origin.every((coordinate, axis) => coordinate === animal.home[axis]) &&
      vector(row.position) && (animal.route ? workerPositionIsValid(animal, row.position) :
        Math.hypot(row.position[0] - x, row.position[2] - z) <= 6 && Math.abs(row.position[1] - y) <= 5) &&
      vector(row.velocity) && row.velocity.every(value => Math.abs(value) <= 16) &&
      Number.isFinite(row.yaw) && Math.abs(row.yaw) <= Math.PI &&
      ['active', 'idle', 'dormant', 'downed'].includes(row.state) && validCreatureHealth(row, animal) &&
      row.homeChunk === null && row.important === false &&
      row.juvenile === false && Number.isInteger(row.randomState) && row.randomState >= 0 && row.randomState <= 0xffffffff;
  });
}
const unit = (x, z) => {
  const distance = Math.hypot(x, z);
  return distance > .0001 ? [x / distance, z / distance] : [0, 0];
};

export function createAetherwildsWildlife(gl, terrain, view, checkpoint = null, health = null) {
  // Only the authored solid cells take part in creature navigation.
  const world = { get: (x, y, z) => terrain.world.get(x, y, z) === BLOCK.AIR ? BLOCK.AIR : BLOCK.STONE };
  const seed = terrain.world.seed, animals = sourceAnimals(seed);
  const query = createWorldQuery(world, {
    sectionAt: runtimeSectionForY,
    resident: (cx, cz, section) => view.resident(cx * 16, runtimeSectionBounds(section).minY, cz * 16),
    revision: terrain.harvestRevision,
    maxBodyRadius: Math.max(DEFAULT_MOB_QUERY_RADIUS, ...animals.map(animal => animal.species.body.radius)),
  });
  const definitions = new Map(animals.map(animal => [animal.id, animal]));
  const resolveSpecies = id => definitions.get(id)?.species ?? null;
  if (checkpoint && !validAetherwildsWildlife(checkpoint, seed)) throw Error('Invalid saved native wildlife');
  const capacity = { maxEntities: definitions.size, maxActive: activeCapacity(definitions.size) };
  const engine = checkpoint ? MobEngine.fromCheckpoint(query, { ...checkpoint, ...capacity }, { resolveSpecies }) :
    new MobEngine(query, seed, { ...capacity, resolveSpecies });
  function validHabitat({ home, biome, species, workplace }) {
    const [x, feet, z] = home;
    return terrain.biomeAt(x, z) === biome && query.grounded(home, species.body) &&
      (!workplace || terrain.nearbyLandmark({ x, feet, z, onGround: true }) === workplace);
  }
  const gliderId = checkpoint ? checkpoint.entities[0].id : validHabitat(meadow) && engine.spawn(meadow.id, meadow.home);
  if (!gliderId) {
    engine.dispose();
    throw Error('Original Meadow Glider habitat is not clear and resident');
  }
  const renderer = createLiveMobRenderer(gl, new Map([...definitions.values()].map(animal => [animal.id, animal.mesh])));
  const actorIds = new Map(checkpoint?.entities.map(actor => [actor.species, actor.id]));
  actorIds.set(meadow.id, gliderId);
  const behavior = new Map(animals.map(animal => [animal.id,
    { tick: 0, intent: animal.route ? 'travel-to-workplace' : animal.hostile ? 'patrol' : 'forage', elapsed: 0, cooldown: 0, phase: null }]));
  const hold = { direction: [0, 0], mode: 'fly', vertical: 0 };
  const still = { direction: [0, 0], mode: 'walk' };
  let player;
  const target = { id: 'player', height: 1.72,
    get position() { return [player.x, player.feet, player.z]; },
    get alive() { return health?.current() > 0; },
    settleDamage: event => health?.settle(event),
  };
  const canStrike = (actor, position) => actor && query.residentAt(actor.position) && query.residentAt(position) &&
    Math.hypot(...actor.position.map((value, axis) => value - position[axis])) <= Math.min(3, actor.species.combat.reach) &&
    query.lineOfSight([actor.position[0], actor.position[1] + actor.species.body.height * .72, actor.position[2]],
      [position[0], position[1] + target.height * .72, position[2]]);
  function hostileMovement(actor, seconds, combat, distance, animal, state) {
    const [x, y, z] = actor.position;
    const { home, flying } = animal;
    const idle = flying ? hold : still;
    const returning = Math.hypot(x - home[0], z - home[2]) > 4.5;
    const [dx, dz] = returning ? unit(home[0] - x, home[2] - z) : distance <= 3 && target.alive ?
      unit(player.x - x, player.z - z) : [Math.cos(state.tick / 40), Math.sin(state.tick / 40)];
    const inReach = !returning && target.alive && canStrike(actor, target.position);
    const hoverFeet = !returning && target.alive && distance <= 3 ? player.feet + .16 : home[1] + .35;
    const vertical = flying ? Math.max(-.6, Math.min(.6, hoverFeet - y)) : 0;
    const step = [x + dx * .35, y + vertical * .22, z + dz * .35];
    const pathClear = inReach || (flying ? query.volume(step, actor.species.body) === 'clear' :
      query.grounded(step, actor.species.body));
    const observation = { biome: terrain.biomeAt(x, z), resident: view.resident(x, y, z),
      distance, tick: state.tick, threat: target.alive, pathClear };
    if (animal.style && !returning && distance <= 3 && target.alive) {
      if (animal.style === 'slam') observation.grounded = actor.grounded;
      if (animal.style === 'cloud') observation.targetInCloudRange = inReach;
      if (animal.style === 'charge') {
        const playerDistance = Math.hypot(player.x - x, player.z - z);
        observation.straightPath = inReach && [.25, .5, .75, 1].every(fraction =>
          query.grounded([x + dx * playerDistance * fraction, y, z + dz * playerDistance * fraction], actor.species.body));
      }
      if (animal.style === 'leap' || animal.style === 'dive') {
        observation.airClear = query.volume([step[0], step[1] + .65, step[2]], actor.species.body) === 'clear';
      }
      if (animal.style === 'tail-sweep') {
        const rear = [x - Math.sin(actor.yaw) * .75, y, z - Math.cos(actor.yaw) * .75];
        observation.rearClear = query.grounded(rear, actor.species.body);
      }
    }
    const intent = animal.intent(animal.id, observation)?.kind ?? 'hold';
    state.intent = intent;
    state.cooldown = Math.max(0, state.cooldown - seconds);
    state.phase = null;
    const preparing = animal.habitat && intent === animal.warning && distance <= (animal.style ? 3 : 2);
    if ((intent === 'request-owner-attack' || preparing) && inReach) {
      if (state.cooldown > 0) return idle;
      state.elapsed += seconds;
      state.phase = 'prepare-attack';
      if (state.elapsed >= actor.species.combat.windup &&
          animal.intent(animal.id, { ...observation, windupComplete: true })?.kind === 'request-owner-attack') {
        state.elapsed = 0;
        state.cooldown = actor.species.combat.cooldown;
        state.phase = 'attack';
        combat.onAttack(actor, target);
      }
      return idle;
    }
    state.elapsed = 0;
    if (intent === 'sleep' || intent === 'hold' || (!returning && (intent === animal.warning || !target.alive))) return idle;
    return { direction: [dx, dz], mode: flying ? 'fly' : 'walk', vertical, pace: intent === 'request-owner-attack' ? .68 : .24 };
  }
  function advance(nextPlayer, seconds) {
    player = nextPlayer;
    for (const animal of animals) {
      const { id, home, habitat } = animal;
      const [x, feet, z] = home, horizontal = Math.hypot(player.x - x, player.z - z);
      const distance = Math.hypot(horizontal, player.feet - feet);
      if (actorIds.has(id) || horizontal >= 24 || habitat && (distance < 12 || distance >= 24)) continue;
      const loaded = habitat ? habitat.every(point => view.resident(...point)) : view.resident(...home);
      if (!loaded) {
        if (habitat) view.requestHabitat?.(player, habitat);
        continue;
      }
      if (!validHabitat(animal)) continue;
      if (habitat && !terrain.admitNativeHabitat(id, home, {
        playerDistance: distance, resident: loaded, capacityAvailable: engine.counts().total < definitions.size,
        occupied: engine.all().some(actor => Math.abs(actor.position[1] - feet) < Math.max(actor.species.body.height, animal.species.body.height) &&
          Math.hypot(actor.position[0] - x, actor.position[2] - z) < actor.species.body.radius + animal.species.body.radius),
      })) continue;
      const admitted = engine.spawn(id, home);
      if (admitted) actorIds.set(id, admitted);
    }
    for (const actor of engine.all()) {
      if (actor.state === 'dormant' && view.resident(...actor.position)) engine.transition(actor.id, 'idle');
    }
    combat.advance(seconds, target);
  }
  function decide(actor, seconds, combat) {
    const [x, y, z] = actor.position, { id } = actor.species;
    const animal = definitions.get(id), { home, species } = animal;
    const isLantern = id === lantern.id, hides = isLantern || id === petal.id, canHop = id === hopper.id, flying = animal.flying;
    const state = behavior.get(id), tick = state.tick++;
    if (animal.route) return advanceWorkplaceActor(animal, actor, state, view.resident);
    const distance = Math.hypot(player.x - x, player.feet - y, player.z - z);
    if (animal.hostile) return hostileMovement(actor, seconds, combat, distance, animal, state);
    const threatened = animal.habitat ? distance <= animal.range : distance < animal.range;
    const threat = threatened && query.lineOfSight([x, y + (isLantern ? 1.15 : .45), z], [player.x, player.feet + 1.35, player.z]);
    const returnHome = Math.hypot(x - home[0], z - home[2]) > 4.5;
    const fleeing = threat && !returnHome;
    let direction;
    if (hides && fleeing) {
      const shelter = (isLantern ? cover : petalCover).find(({ cell, material }) => view.resident(...cell) &&
        terrain.material(terrain.getVisual(...cell))?.id === material);
      const coverReach = isLantern ? .25 : species.body.radius;
      direction = shelter && Math.hypot(shelter.cell[0] + .5 - x, shelter.cell[2] + .5 - z) > coverReach ?
        unit(shelter.cell[0] + .5 - x, shelter.cell[2] + .5 - z) : [0, 0];
    } else {
      direction = returnHome ? unit(home[0] - x, home[2] - z) :
        fleeing ? unit(x - player.x, z - player.z) : [Math.cos(tick / 40), Math.sin(tick / 40)];
    }
    const vertical = flying ? Math.max(-.6, Math.min(.6, home[1] + (fleeing ? 1.45 : .18) - y)) : 0;
    const step = [x + direction[0] * .35, y + vertical * .22, z + direction[1] * .35];
    const pathClear = hides ? query.grounded(step, species.body) : query.volume(step, species.body) === 'clear';
    const observation = { biome: terrain.biomeAt(x, z), resident: view.resident(x, y, z),
      distance, tick, threat: fleeing, pathClear };
    if (fleeing && animal.style === 'dash') observation.escapeClear = query.grounded(step, species.body);
    if (fleeing && flying && animal.style) observation.airClear = pathClear;
    const command = animal.intent(animal.id, observation);
    const intent = command?.kind ?? 'hold';
    state.intent = intent;
    const stopped = intent === 'hold' || intent === 'sleep' || intent === 'withdraw-shell' || intent === 'curl-defend';
    if (!flying) {
      const jump = canHop && intent === 'hop-away' && tick % 24 === 0 ? .68 : 0;
      const pace = intent === 'seek-shelter' || intent === 'flee-cover' ? .65 :
        intent === 'hop-away' ? .76 : intent === 'sprint-retreat' || intent === 'dash' ? 1.1 : .24;
      return { direction: stopped ? [0, 0] : direction, mode: 'walk', pace, jump };
    }
    return stopped ? hold :
      { direction, mode: 'fly', vertical, pace: intent === 'glide-away' ? .7 : .22 };
  }
  const combat = new MobCombat(engine, query, {
    advance: (seconds, context) => engine.advance(seconds, (actor, step) => decide(actor, step, context)),
  });
  function observed(animal) {
    const actor = engine.get(actorIds.get(animal.id));
    if (!actor) return null;
    const { intent, phase } = behavior.get(animal.id);
    return { id: actor.id, species: animal.id, originalHome: animal.home, position: actor.position,
      motion: actor.motionMode, intent, state: actor.state, health: actor.health, ...(animal.hostile ? { attack: phase } : {}),
      clearance: query.volume(actor.position, animal.species.body),
      modelVertices: animal.mesh.length / 7 };
  }
  return Object.freeze({
    advance,
    aimedHostile(eye, forward) {
      const actors = engine.all().filter(actor => actor.species.classification === 'hostile' &&
        (actor.state === 'active' || actor.state === 'idle') && query.residentAt(actor.position));
      return aimedCreature(actors, query, eye, forward);
    },
    aimedWorkplaceActor(eye, forward) {
      const ready = ELDERWOOD_WORKPLACE_ACTIONS.flatMap(({ species, intent }) => {
        const actor = engine.get(actorIds.get(species));
        return actor?.state === 'idle' && behavior.get(species)?.intent === intent &&
          query.residentAt(actor.position) ? [actor] : [];
      });
      const target = aimedCreature(ready, query, eye, forward);
      if (!target) return null;
      const species = target.species.id;
      return { kind: ELDERWOOD_WORKPLACE_ACTIONS.find(action => action.species === species).kind,
        id: target.id, species };
    },
    applyStrike(id, before, after) {
      const actor = engine.get(id);
      return actor?.health === after || actor?.health === before &&
        engine.damage(id, NATIVE_CREATURE_STRIKE, { recoverable: true });
    },
    authorizesDamage(event, pose) {
      const actor = engine.get(event?.source);
      return Boolean(actor?.species.classification === 'hostile' && event.type === 'damage' && event.target === target.id &&
        event.amount === actor.species.combat.damage && (actor.state === 'active' || actor.state === 'idle') &&
        canStrike(actor, [pose.x, pose.feet, pose.z]));
    },
    draw(camera) {
      return renderer.render(engine.all().map(actor => {
        const { phase, intent } = behavior.get(actor.species.id);
        return { ...actor, visual: actor.state === 'downed' ? 'downed' : phase ?? intent };
      }), camera);
    },
    snapshot() {
      return { meadowGlider: observed(meadow) ?? null, barkLantern: observed(lantern) ?? null,
        prismHopper: observed(hopper) ?? null, sporeSkitter: observed(skitter) ?? null,
        mireWraithling: observed(wraithling) ?? null, duneHornback: observed(hornback) ?? null,
      petalRunner: observed(petal) ?? null, thornMaw: observed(thorn) ?? null,
      surveyedAnimals: animals.filter(animal => animal.habitat).map(observed).filter(Boolean),
      workplaceActors: animals.filter(animal => animal.route).map(observed).filter(Boolean) };
    },
    checkpoint: () => engine.checkpoint(),
    close() { combat.clearProjectiles(); engine.dispose(); renderer.dispose(); },
  });
}
