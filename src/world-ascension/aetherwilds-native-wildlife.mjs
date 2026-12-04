import { NATIVE_CREATURES, nativeIntent } from '../aetherwilds/native-creatures.mjs';
import { MobEngine } from '../mobs/engine.mjs';
import { createLiveMobRenderer } from '../mobs/live-render.mjs';
import { getSpecies } from '../mobs/species.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { runtimeSectionBounds, runtimeSectionForY } from '../world-height.mjs';
import { BLOCK } from '../voxel.mjs';

const toRGB = value => [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255);
function nativeAnimal(id, displayName, template, home, flying) {
  const original = NATIVE_CREATURES.find(creature => creature.id === id);
  const prototype = getSpecies(template);
  const body = Object.freeze({ collision: 'aabb',
    radius: Math.max(...original.body.flatMap(box => [Math.abs(box.x) + box.w / 2, Math.abs(box.z) + box.d / 2])),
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
    const wing = flying && (index === 1 || index === 2);
    const [r, g, b] = palette[Number(wing || !flying && index === 1)];
    return [...shape.indices].flatMap(vertex => {
      const i = vertex * 3;
      const shade = shape.normals[i + 1] > 0 ? 1 : shape.normals[i + 1] < 0 ? .62 : .83;
      return [...shape.positions.subarray(i, i + 3), r * shade, g * shade, b * shade, wing ? 4 : 0];
    });
  }));
  return Object.freeze({ id, biome: original.biome, home: Object.freeze(home), species, mesh });
}

const meadow = nativeAnimal('aw:meadow-glider', 'Meadow Glider', 'cloudfinch', [-1960.5, 34, -2026.5], true);
const lantern = nativeAnimal('aw:bark-lantern', 'Bark Lantern', 'fox', [-2221.5, 42, -1837.5], false);
const hopper = nativeAnimal('aw:prism-hopper', 'Prism Hopper', 'rabbit', [-1961.5, 33, -2477.5], false);
const cover = Object.freeze([
  { cell: [-2222, 42, -1836], material: 'aw:amber-frond' },
  { cell: [-2223, 42, -1836], material: 'aw:rootbell' },
]);
const sceneFields = ['seed', 'next', 'maxEntities', 'maxActive', 'entities'];
const actorFields = ['id', 'species', 'origin', 'position', 'velocity', 'yaw', 'state', 'health', 'homeChunk',
  'important', 'juvenile', 'randomState'];
const sourceAnimals = seed => seed === 19 ? [meadow, lantern, hopper] : [meadow];
const exact = (value, fields) => value && Object.keys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(value, field));
const vector = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);

export function validAetherwildsWildlife(checkpoint, seed) {
  const animals = sourceAnimals(seed), capacity = checkpoint?.maxEntities;
  const legacyCapacity = seed === 19 && capacity === 2;
  if (!exact(checkpoint, sceneFields) || checkpoint.seed !== (seed | 0) ||
      !legacyCapacity && capacity !== animals.length || checkpoint.maxActive !== capacity || !Array.isArray(checkpoint.entities) ||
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
      vector(row.position) && Math.hypot(row.position[0] - x, row.position[2] - z) <= 6 &&
      Math.abs(row.position[1] - y) <= 5 && vector(row.velocity) && row.velocity.every(value => Math.abs(value) <= 16) &&
      Number.isFinite(row.yaw) && Math.abs(row.yaw) <= Math.PI && ['active', 'idle', 'dormant'].includes(row.state) &&
      row.health === animal.species.combat.health && row.homeChunk === null && row.important === false &&
      row.juvenile === false && Number.isInteger(row.randomState) && row.randomState >= 0 && row.randomState <= 0xffffffff;
  });
}
const unit = (x, z) => {
  const distance = Math.hypot(x, z);
  return distance > .0001 ? [x / distance, z / distance] : [0, 0];
};

export function createAetherwildsWildlife(gl, terrain, view, checkpoint = null) {
  // Only the authored solid cells take part in creature navigation.
  const world = { get: (x, y, z) => terrain.world.get(x, y, z) === BLOCK.AIR ? BLOCK.AIR : BLOCK.STONE };
  const query = createWorldQuery(world, {
    sectionAt: runtimeSectionForY,
    resident: (cx, cz, section) => view.resident(cx * 16, runtimeSectionBounds(section).minY, cz * 16),
    revision: terrain.harvestRevision,
  });
  const seed = terrain.world.seed, animals = sourceAnimals(seed);
  const definitions = new Map(animals.map(animal => [animal.id, animal]));
  const resolveSpecies = id => definitions.get(id)?.species ?? null;
  if (checkpoint && !validAetherwildsWildlife(checkpoint, seed)) throw Error('Invalid saved native wildlife');
  const engine = checkpoint ? MobEngine.fromCheckpoint(query,
    { ...checkpoint, maxEntities: definitions.size, maxActive: definitions.size }, { resolveSpecies }) :
    new MobEngine(query, seed, { maxEntities: definitions.size, maxActive: definitions.size, resolveSpecies });
  function validHabitat({ home, biome, species }) {
    return terrain.biomeAt(home[0], home[2]) === biome && query.grounded(home, species.body);
  }
  const gliderId = checkpoint ? checkpoint.entities[0].id : validHabitat(meadow) && engine.spawn(meadow.id, meadow.home);
  if (!gliderId) {
    engine.dispose();
    throw Error('Original Meadow Glider habitat is not clear and resident');
  }
  const renderer = createLiveMobRenderer(gl, new Map([...definitions.values()].map(animal => [animal.id, animal.mesh])));
  const actorIds = new Map(checkpoint?.entities.map(actor => [actor.species, actor.id]));
  actorIds.set(meadow.id, gliderId);
  const behavior = new Map(animals.map(animal => [animal.id, { tick: 0, intent: 'forage' }]));
  const hold = { direction: [0, 0], mode: 'fly', vertical: 0 };
  function advance(player, seconds) {
    for (const animal of animals) {
      const { id, home } = animal;
      if (actorIds.has(id) || Math.hypot(player.x - home[0], player.z - home[2]) >= 24 ||
          !view.resident(...home) || !validHabitat(animal)) continue;
      const admitted = engine.spawn(id, home);
      if (admitted) actorIds.set(id, admitted);
    }
    for (const actor of engine.all()) {
      if (actor.state === 'dormant' && view.resident(...actor.position)) engine.transition(actor.id, 'idle');
    }
    engine.advance(seconds, actor => {
      const [x, y, z] = actor.position, { id } = actor.species;
      const animal = definitions.get(id), { home, species } = animal;
      const isLantern = id === lantern.id, canHop = id === hopper.id, flying = id === meadow.id;
      const state = behavior.get(id), tick = state.tick++;
      const distance = Math.hypot(player.x - x, player.feet - y, player.z - z);
      const threat = distance < 8 && query.lineOfSight([x, y + (isLantern ? 1.15 : .45), z], [player.x, player.feet + 1.35, player.z]);
      const returnHome = Math.hypot(x - home[0], z - home[2]) > 4.5;
      const fleeing = threat && !returnHome;
      let direction;
      if (isLantern && fleeing) {
        const shelter = cover.find(({ cell, material }) => view.resident(...cell) &&
          terrain.material(terrain.getVisual(...cell))?.id === material);
        direction = shelter && Math.hypot(shelter.cell[0] + .5 - x, shelter.cell[2] + .5 - z) > .25 ?
          unit(shelter.cell[0] + .5 - x, shelter.cell[2] + .5 - z) : [0, 0];
      } else {
        direction = returnHome ? unit(home[0] - x, home[2] - z) :
          fleeing ? unit(x - player.x, z - player.z) : [Math.cos(tick / 40), Math.sin(tick / 40)];
      }
      const vertical = flying ? Math.max(-.6, Math.min(.6, home[1] + (fleeing ? 1.45 : .18) - y)) : 0;
      const step = [x + direction[0] * .35, y + vertical * .22, z + direction[1] * .35];
      const pathClear = isLantern ? query.grounded(step, species.body) : query.volume(step, species.body) === 'clear';
      const command = nativeIntent(animal.id, { biome: terrain.biomeAt(x, z), resident: view.resident(x, y, z),
        distance, tick, threat: fleeing, pathClear });
      const intent = command?.kind ?? 'hold';
      state.intent = intent;
      const stopped = intent === 'hold' || intent === 'sleep';
      if (!flying) {
        const jump = canHop && intent === 'hop-away' && tick % 24 === 0 ? .68 : 0;
        const pace = intent === 'seek-shelter' ? .65 : intent === 'hop-away' ? .76 : .24;
        return { direction: stopped ? [0, 0] : direction, mode: 'walk', pace, jump };
      }
      return stopped ? hold :
        { direction, mode: 'fly', vertical, pace: intent === 'glide-away' ? .7 : .22 };
    });
  }
  function observed(animal) {
    const actor = engine.get(actorIds.get(animal.id));
    return actor && { id: actor.id, species: animal.id, originalHome: animal.home, position: actor.position,
      motion: actor.motionMode, intent: behavior.get(animal.id).intent, state: actor.state,
      clearance: query.volume(actor.position, animal.species.body),
      modelVertices: animal.mesh.length / 7 };
  }
  return Object.freeze({
    advance,
    draw(camera) {
      return renderer.render(engine.all().map(actor => ({ ...actor, visual: behavior.get(actor.species.id).intent })), camera);
    },
    snapshot() {
      return { meadowGlider: observed(meadow) ?? null, barkLantern: observed(lantern) ?? null,
        prismHopper: observed(hopper) ?? null };
    },
    checkpoint: () => engine.checkpoint(),
    close() { engine.dispose(); renderer.dispose(); },
  });
}
