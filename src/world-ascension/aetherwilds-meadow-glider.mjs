import { NATIVE_CREATURES, nativeIntent } from '../aetherwilds/native-creatures.mjs';
import { MobEngine } from '../mobs/engine.mjs';
import { createLiveMobRenderer } from '../mobs/live-render.mjs';
import { getSpecies } from '../mobs/species.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { runtimeSectionBounds, runtimeSectionForY } from '../world-height.mjs';
import { BLOCK } from '../voxel.mjs';

const original = NATIVE_CREATURES.find(creature => creature.id === 'aw:meadow-glider');
const prototype = getSpecies('cloudfinch');
const body = Object.freeze({ collision: 'aabb',
  radius: Math.max(...original.body.flatMap(box => [Math.abs(box.x) + box.w / 2, Math.abs(box.z) + box.d / 2])),
  height: Math.max(...original.body.map(box => box.y + box.h / 2)),
});
const species = Object.freeze({ ...prototype, id: original.id, displayName: 'Meadow Glider', body,
  habitat: Object.freeze({ ...prototype.habitat, biomes: Object.freeze([original.biome]), depth: Object.freeze([28, 50]) }),
  render: Object.freeze({ ...prototype.render, model: original.id }),
});
const toRGB = value => [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255);
const palette = original.palette.map(toRGB);
const mesh = Float32Array.from(original.body.flatMap(({ x, y, z, w, h, d }, bodyIndex) => {
  const shape = prototypeSurfaceMesh({ prototypeOnly: true,
    boxes: [[x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]] });
  const wing = bodyIndex === 1 || bodyIndex === 2;
  const [r, g, b] = palette[Number(wing)];
  return [...shape.indices].flatMap(index => {
    const i = index * 3;
    const shade = shape.normals[i + 1] > 0 ? 1 : shape.normals[i + 1] < 0 ? .62 : .83;
    return [...shape.positions.subarray(i, i + 3), r * shade, g * shade, b * shade, wing ? 4 : 0];
  });
}));
const home = Object.freeze([-1960.5, 34, -2026.5]);
const unit = (x, z) => {
  const distance = Math.hypot(x, z);
  return distance > .0001 ? [x / distance, z / distance] : [0, 0];
};

export function createAetherwildsMeadowGlider(gl, terrain, view) {
  // The original source descriptors use full cubes for solid terrain and
  // passable shapes for flora. Feed that same distinction to the shared query.
  const world = { get: (x, y, z) => terrain.world.get(x, y, z) === BLOCK.AIR ? BLOCK.AIR : BLOCK.STONE };
  const query = createWorldQuery(world, {
    sectionAt: runtimeSectionForY,
    resident: (cx, cz, section) => view.resident(cx * 16, runtimeSectionBounds(section).minY, cz * 16),
    revision: terrain.harvestRevision,
  });
  const engine = new MobEngine(query, terrain.world.seed, { maxEntities: 1, maxActive: 1,
    resolveSpecies: id => id === original.id ? species : null });
  if (terrain.biomeAt(home[0], home[2]) !== original.biome ||
      query.volume(home, body) !== 'clear' || !query.grounded(home, body)) {
    engine.dispose();
    throw Error('Original Meadow Glider habitat is not clear and resident');
  }
  const id = engine.spawn(original.id, home);
  if (!id) {
    engine.dispose();
    throw Error('Native Meadow Glider admission refused');
  }
  const renderer = createLiveMobRenderer(gl, new Map([[original.id, mesh]]));
  let tick = 0, intent = 'forage';
  const hold = { direction: [0, 0], mode: 'fly', vertical: 0 };
  function advance(player, seconds) {
    engine.advance(seconds, actor => {
      const [x, y, z] = actor.position;
      const distance = Math.hypot(player.x - x, player.feet - y, player.z - z);
      const threat = query.lineOfSight([x, y + .45, z], [player.x, player.feet + 1.35, player.z]);
      const returnHome = Math.hypot(x - home[0], z - home[2]) > 4.5;
      const fleeing = threat && distance < 8 && !returnHome;
      const direction = returnHome ? unit(home[0] - x, home[2] - z) :
        fleeing ? unit(x - player.x, z - player.z) : [Math.cos(tick / 40), Math.sin(tick / 40)];
      const height = home[1] + (fleeing ? 1.45 : .18);
      const vertical = Math.max(-.6, Math.min(.6, height - y));
      const pathClear = query.volume([x + direction[0] * .35, y + vertical * .22, z + direction[1] * .35], body) === 'clear';
      const command = nativeIntent(original.id, { biome: terrain.biomeAt(x, z), resident: view.resident(x, y, z),
        distance, tick: tick++, threat: fleeing, pathClear });
      intent = command?.kind ?? 'hold';
      if (intent === 'hold' || intent === 'sleep') return hold;
      return { direction, mode: 'fly', vertical, pace: intent === 'glide-away' ? .7 : .22 };
    });
  }
  return Object.freeze({
    advance,
    draw(camera) {
      const actor = engine.get(id);
      if (!actor) return { draws: 0, actors: 0 };
      return renderer.render([{ ...actor, visual: intent }], camera);
    },
    snapshot() {
      const actor = engine.get(id);
      return actor && { id, species: original.id, originalHome: home, position: actor.position,
        motion: actor.motionMode, intent, state: actor.state, clearance: query.volume(actor.position, body),
        modelVertices: mesh.length / 7 };
    },
    close() { engine.dispose(); renderer.dispose(); },
  });
}
