import { usesSurveyedAetherwildsWildlife, WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR, WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR, WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR, WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR, WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR } from '../environment-ground.mjs';
import { ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED, SURVEYED_AETHERWILDS_GATEWAY_SEED,
  OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED, VERDANT_AETHERWILDS_GATEWAY_SEED, naturalFrontierGateway,
  regionalAetherwildsSourceGenerator } from './aetherwilds-gateway.mjs';
import { nativeModel17 } from '../aetherwilds/native-admission-seventeen.mjs';
import { batch2Intent } from '../aetherwilds/native-batch-two.mjs';
import { batch4Intent } from '../aetherwilds/native-batch-four.mjs';
import { NATIVE_CREATURES, nativeIntent } from '../aetherwilds/native-creatures.mjs';
import { aimedCreature } from '../mobs/behavior.mjs';
import { MobCombat } from '../mobs/combat.mjs';
import { DEFAULT_ACTIVE_MOBS, MobEngine } from '../mobs/engine.mjs';
import { createLiveMobRenderer } from '../mobs/live-render.mjs';
import { getSpecies } from '../mobs/species.mjs';
import { createWorldQuery, DEFAULT_MOB_QUERY_RADIUS } from '../mobs/world-query.mjs';
import { advanceWorkplaceActor, ELDERWOOD_WORKERS, workerPositionIsValid } from './aetherwilds-workplace-actors.mjs';
import { NATIVE_HABITAT_GROUPS } from './aetherwilds-wildlife-sites.mjs';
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
  return Object.freeze({ id, biome: original.biome, hostile: original.hostile, style, warning, condition: original.flag,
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

const surveyedMeadow = surveyedAnimal(meadow.id, 'cloudfinch', [315.5, 31, 1224.5], nativeIntent, [1, 2]);
const verdantMeadow = surveyedAnimal(meadow.id, 'cloudfinch', [353.5, 32, -583.5], nativeIntent, [1, 2]);
const alternateVerdantMeadow = surveyedAnimal(meadow.id, 'cloudfinch', [480.5, 24, -445.5], nativeIntent, [1, 2]);
const outerVerdantMeadow = surveyedAnimal(meadow.id, 'cloudfinch', [882.5, 25, 149.5], nativeIntent, [1, 2]);
const naturalFrontierMeadows = new Map();
const surveyedVerdantAnimals = [surveyedMeadow,
  surveyedAnimal('aw:clover-doe', 'deer', [293.5, 18, 1198.5], batch4Intent),
  surveyedAnimal('aw:thorn-maw', 'ashfang', [298.5, 16, 1185.5], batch2Intent),
];
const surveyedFungalAnimals = [...surveyedVerdantAnimals,
  surveyedAnimal('aw:cap-waddler', 'chicken', [674.5, 31, 1110.5], batch2Intent),
  surveyedAnimal('aw:mycelial-lurker', 'giant-spider', [701.5, 38, 1110.5], batch2Intent),
];
const regionalHabitatRows = [
  ['aw:sand-sailer', [-1313.5,-63,536.5]],
  ['aw:suncrest-hunter', [-1303.5,-63,552.5]],
  ['aw:fen-turtle', [-915.5,18,1060.5]],
];
const surveyedTrialWildlife = [...surveyedFungalAnimals,
  ...regionalHabitatRows.map(([id, home]) => {
    const source = NATIVE_HABITAT_GROUPS.find(({ sites }) => sites.some(site => site[0] === id));
    const [, template] = source.sites.find(site => site[0] === id);
    return surveyedAnimal(id, template, home, source.intent);
  }),
  surveyedAnimal(wraithling.id, 'thornwraith', [-896.5,18,1053.5], nativeIntent),
];

const surveyedPrismaticAnimals = [...surveyedTrialWildlife,
  surveyedAnimal(hopper.id, 'rabbit', [-83.5, 44, 1111.5], nativeIntent),
  surveyedAnimal('aw:facet-stinger', 'giant-spider', [-96.5, 42, 1091.5], batch2Intent),
];
const surveyedElderwoodAnimals = [...surveyedPrismaticAnimals,
  surveyedAnimal(lantern.id, 'fox', [733.5, 32, 1475.5], nativeIntent),
  surveyedAnimal('aw:root-tortoise', 'rabbit', [746.5, 29, 1461.5], batch2Intent),
];
const surveyedPrismAndMireAnimals = [...surveyedElderwoodAnimals,
  surveyedAnimal('aw:glass-grazer', 'sheep', [-80.5, 47, 1123.5], batch2Intent),
  surveyedAnimal('aw:mirror-finch', 'cloudfinch', [-72.5, 44, 1107.5], batch4Intent, [1, 2]),
  surveyedAnimal('aw:veil-moth', 'cloudfinch', [-873.5, 32, 1057.5], batch2Intent, [1, 2]),
  surveyedAnimal('aw:bog-sentinel', 'thornwraith', [-896.5, 22, 1066.5], batch2Intent),
];
const surveyedRegionalAnimals = new Map([
  [WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR, surveyedVerdantAnimals],
  [WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR, surveyedFungalAnimals],
  [WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR, surveyedFungalAnimals],
  [WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR, surveyedFungalAnimals],
  [WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR, surveyedFungalAnimals],
  [WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR, surveyedTrialWildlife],
  [WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR, surveyedPrismaticAnimals],
  [WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR, surveyedElderwoodAnimals],
  [WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR, surveyedPrismAndMireAnimals],
  [WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR, surveyedPrismAndMireAnimals],
]);

let seed19Actors;
function sourceAnimals(seed, generator) {
  const sourceGenerator = regionalAetherwildsSourceGenerator(seed, generator);
  const natural = naturalFrontierGateway(seed, generator);
  if (natural) {
    if (!naturalFrontierMeadows.has(seed))
      naturalFrontierMeadows.set(seed, surveyedAnimal(meadow.id, 'cloudfinch', natural.meadowHome, nativeIntent, [1, 2]));
    return [naturalFrontierMeadows.get(seed)];
  }
  if (seed === OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED &&
      sourceGenerator === WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR)
    return [outerVerdantMeadow];
  if (seed === ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED &&
      sourceGenerator === WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR)
    return [alternateVerdantMeadow];
  if (seed === VERDANT_AETHERWILDS_GATEWAY_SEED && sourceGenerator === WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR)
    return [verdantMeadow];
  if (seed === SURVEYED_AETHERWILDS_GATEWAY_SEED && usesSurveyedAetherwildsWildlife(generator))
    return surveyedRegionalAnimals.get(generator) ?? [surveyedMeadow];
  if (seed !== 19) return [meadow];
  return seed19Actors ??= [meadow, lantern, hopper, skitter, wraithling, hornback, ...ELDERWOOD_WORKERS, petal, thorn,
    ...NATIVE_HABITAT_GROUPS.flatMap(({ sites, intent }) =>
      sites.map(([id, template, home, wings]) => surveyedAnimal(id, template, home, intent, wings))),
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

export function validAetherwildsWildlife(checkpoint, seed, generator) {
  const animals = sourceAnimals(seed, generator), capacity = checkpoint?.maxEntities;
  const legacyCapacity = seed === 19 && [2, 3, 4, 6, 10, 12, 22, 34, 58].includes(capacity);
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
  const seed = terrain.world.seed, animals = sourceAnimals(seed, terrain.generator);
  const meadowSource = animals[0];
  const regionalWildlife = animals === surveyedRegionalAnimals.get(terrain.generator);
  const query = createWorldQuery(world, {
    sectionAt: runtimeSectionForY,
    resident: (cx, cz, section) => view.resident(cx * 16, runtimeSectionBounds(section).minY, cz * 16),
    revision: terrain.harvestRevision,
    maxBodyRadius: Math.max(DEFAULT_MOB_QUERY_RADIUS, ...animals.map(animal => animal.species.body.radius)),
  });
  const definitions = new Map(animals.map(animal => [animal.id, animal]));
  const resolveSpecies = id => definitions.get(id)?.species ?? null;
  if (checkpoint && !validAetherwildsWildlife(checkpoint, seed, terrain.generator)) throw Error('Invalid saved native wildlife');
  const capacity = { maxEntities: definitions.size, maxActive: activeCapacity(definitions.size) };
  const engine = checkpoint ? MobEngine.fromCheckpoint(query, { ...checkpoint, ...capacity }, { resolveSpecies }) :
    new MobEngine(query, seed, { ...capacity, resolveSpecies });
  function validHabitat({ home, biome, species, workplace }) {
    const [x, feet, z] = home;
    return terrain.biomeAt(x, z) === biome && query.grounded(home, species.body) &&
      (!workplace || terrain.nearbyLandmark({ x, feet, z, onGround: true }) === workplace);
  }
  const actorIds = new Map(checkpoint?.entities.map(actor => [actor.species, actor.id]));
  if (!checkpoint && meadowSource === meadow) {
    const gliderId = validHabitat(meadow) && engine.spawn(meadow.id, meadow.home);
    if (!gliderId) {
      engine.dispose();
      throw Error('Original Meadow Glider habitat is not clear and resident');
    }
    actorIds.set(meadow.id, gliderId);
  }
  const renderer = createLiveMobRenderer(gl, new Map([...definitions.values()].map(animal => [animal.id, animal.mesh])));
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
      if (animal.style === 'slam' || animal.condition === 'grounded') observation.grounded = actor.grounded;
      if (animal.style === 'cloud') observation.targetInCloudRange = inReach;
      if (animal.condition === 'targetInReach') observation.targetInReach = inReach;
      if (animal.condition === 'lineOfSight') observation.lineOfSight = inReach;
      if (animal.style === 'charge' || animal.condition === 'straightPath') {
        const playerDistance = Math.hypot(player.x - x, player.z - z);
        observation.straightPath = inReach && [.25, .5, .75, 1].every(fraction =>
          query.grounded([x + dx * playerDistance * fraction, y, z + dz * playerDistance * fraction], actor.species.body));
      }
      if (animal.style === 'leap' || animal.style === 'dive' || animal.condition === 'airClear') {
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
      const existingId = actorIds.get(id);
      if (existingId) {
        // A cold reopen stages nearby surveyed bodies through the same owner stream as the arrival.
        const existing = (animal === surveyedMeadow || animal === verdantMeadow || animal === alternateVerdantMeadow ||
          animal === outerVerdantMeadow || animal === naturalFrontierMeadows.get(seed) ||
          regionalWildlife) && engine.get(existingId);
        if (existing && Math.hypot(player.x - existing.position[0], player.feet - existing.position[1],
          player.z - existing.position[2]) < 24) {
          const witnesses = habitatWitnesses(existing.position, animal.species.body);
          if (!witnesses.every(point => view.resident(...point))) view.requestHabitat?.(player, witnesses);
        }
        continue;
      }
      if (regionalWildlife && animal !== meadowSource && !actorIds.has(meadowSource.id)) continue;
      if (horizontal >= 24 || habitat && (distance < 12 || distance >= 24)) continue;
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
    if (fleeing && (animal.style === 'dash' || animal.condition === 'escapeClear'))
      observation.escapeClear = query.grounded(step, species.body);
    if (fleeing && flying && animal.style) observation.airClear = pathClear;
    const command = animal.intent(animal.id, observation);
    const intent = command?.kind ?? 'hold';
    state.intent = intent;
    const stopped = intent === 'hold' || intent === 'sleep' || intent === 'withdraw-shell' || intent === 'curl-defend';
    if (!flying) {
      const jump = canHop && intent === 'hop-away' && tick % 24 === 0 ? .68 : 0;
      const pace = intent === 'seek-shelter' || intent === 'flee-cover' ? .65 :
        intent === 'hop-away' ? .76 : ['sprint-retreat', 'dash', 'herd-sprint'].includes(intent) ? 1.1 : .24;
      return { direction: stopped ? [0, 0] : direction, mode: 'walk', pace, jump };
    }
    return stopped ? hold :
      { direction, mode: 'fly', vertical, pace: intent === 'glide-away' ? .7 : .22 };
  }
  const combat = new MobCombat(engine, query, {
    advance: (seconds, context) => engine.advance(seconds, (actor, step) => decide(actor, step, context)),
  });
  function observed(original) {
    const animal = definitions.get(original.id);
    if (!animal) return null;
    const actor = engine.get(actorIds.get(animal.id));
    if (!actor) return null;
    const { intent, phase } = behavior.get(animal.id);
    return { id: actor.id, species: animal.id, originalHome: animal.home, position: actor.position,
      motion: actor.motionMode, intent, state: actor.state, health: actor.health, grounded: actor.grounded,
      ...(animal.hostile ? { attack: phase } : {}),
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
      return { meadowGlider: observed(meadowSource) ?? null, barkLantern: observed(lantern) ?? null,
        prismHopper: observed(hopper) ?? null, sporeSkitter: observed(skitter) ?? null,
        mireWraithling: observed(wraithling) ?? null, duneHornback: observed(hornback) ?? null,
      petalRunner: observed(petal) ?? null, thornMaw: observed(thorn) ?? null,
      surveyedAnimals: animals.filter(animal => animal.habitat).map(observed).filter(Boolean),
      workplaceActors: animals.filter(animal => animal.route).map(observed).filter(Boolean) };
    },
    checkpoint: () => actorIds.size ? engine.checkpoint() : null,
    close() { combat.clearProjectiles(); engine.dispose(); renderer.dispose(); },
  });
}
