import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { validateBlueprint } from '../roadmap-1a/legacy-schema.mjs';
import { compileM2ArchitecturalSpec } from '../roadmap-1a/m2-originals.mjs';

const room = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
const door = (x, z, from, to) => ({ at: [x, 1, z], from, to });

const snowHouse = {
  category: 'house', biome: 'snow', size: 'small', index: 11,
  title: 'Brumewick Three-Shed Snow House',
  w: 31, d: 26,
  plan: 'A closed gear vestibule leads to a central winter hearth, with a dry pantry, wind-sheltered bedroom and paired rear work and bunk rooms.',
  detail: 'Three staggered shed roofs shelter the recessed entry, winter living room and rear rooms. Exterior recesses remove the foundation and shell at every height.',
  roof: 'steep', skin: 'live:wood', roofAsset: 'live:wood',
  exteriorNotches: [[0, 0, 7, 6], [0, 15, 6, 20], [24, 18, 30, 25]],
  segments: [
    [16, 2, 16, 7], [2, 8, 28, 8], [10, 9, 10, 17], [23, 9, 23, 17],
    [8, 18, 23, 18], [16, 19, 16, 23],
  ],
  entry: [13, 1, 'gear-vestibule'],
  doors: [
    door(16, 5, 'gear-vestibule', 'winter-kitchen'),
    door(13, 8, 'gear-vestibule', 'hearth-room'),
    door(10, 12, 'hearth-room', 'dry-pantry'),
    door(23, 13, 'hearth-room', 'east-bedroom'),
    door(12, 18, 'hearth-room', 'workroom'),
    door(16, 22, 'workroom', 'quiet-bunk'),
  ],
  rooms: [
    room('gear-vestibule', 9, 2, 15, 7), room('winter-kitchen', 17, 2, 28, 7),
    room('hearth-room', 11, 9, 22, 17), room('dry-pantry', 2, 9, 9, 14),
    room('east-bedroom', 24, 9, 28, 16), room('workroom', 8, 19, 15, 23),
    room('quiet-bunk', 17, 19, 22, 23),
  ],
  windows: [[10, 1, 'north'], [21, 1, 'north'], [26, 1, 'north'], [4, 7, 'north'],
    [1, 11, 'west'], [29, 11, 'east'], [7, 17, 'west'], [23, 21, 'east'], [11, 24, 'south'], [19, 24, 'south']],
  fixtures: [
    { x: 11, z: 4, room: 'gear-vestibule', asset: 'pack4:058' },
    { x: 23, z: 5, room: 'winter-kitchen', asset: 'pack4:059' },
    { x: 19, z: 15, room: 'hearth-room', asset: 'pack4:058' },
    { x: 17, z: 16, room: 'hearth-room', asset: 'pack4:035' },
    { x: 5, z: 12, room: 'dry-pantry', asset: 'pack4:057' },
    { x: 27, z: 12, room: 'east-bedroom', asset: 'pack5:082', variant: 'wanderer-quilt' },
    { x: 10, z: 22, room: 'workroom', asset: 'pack4:059' },
    { x: 20, z: 21, room: 'quiet-bunk', asset: 'pack5:082', variant: 'wanderer-quilt' },
  ],
  roofWings: [
    { name: 'east snow ridge', rect: [17, 0, 30, 17], style: 'long-gable', raise: 2 },
    { name: 'west lean-to', rect: [0, 7, 10, 24], style: 'step-front', raise: 0 },
    { name: 'hearth cross gable', rect: [11, 8, 24, 18], style: 'edge-rise', raise: 1 },
    { name: 'rear work and bunk shed', rect: [7, 19, 23, 25], style: 'long-gable', raise: 0 },
  ],
  posts: [18, 25],
  interiorPiers: [[20, 4], [24, 6], [6, 10], [15, 12], [20, 11], [19, 17], [13, 21]],
};

const desertInn = {
  category: 'inn', biome: 'desert', size: 'small', index: 3,
  title: 'Siltarch Lantern Court Inn',
  w: 39, d: 33,
  plan: 'A shaded arrival and breakfast room open onto a daylight court. The inn separates the kitchen and linen store from three sleeping spaces.',
  detail: 'A high lantern roof marks the arrival. Two guest terraces flank an open stone court. Three genuine recesses break the outer wall and the guest wing.',
  roof: 'courtyard', skin: 'live:wood', roofAsset: 'live:wood',
  exteriorNotches: [[0, 0, 6, 8], [0, 17, 6, 24], [31, 24, 38, 32]],
  courtyard: [15, 13, 21, 19],
  segments: [
    [17, 2, 17, 9], [2, 10, 36, 10], [10, 11, 10, 16], [28, 11, 28, 23],
    [8, 23, 30, 23], [18, 24, 18, 30], [25, 24, 25, 30],
  ],
  entry: [12, 1, 'arrival'],
  doors: [
    door(17, 6, 'arrival', 'breakfast-room'), door(12, 10, 'arrival', 'court-gallery'),
    door(23, 10, 'breakfast-room', 'court-gallery'), door(10, 13, 'court-gallery', 'west-sleeping'),
    door(28, 15, 'court-gallery', 'kitchen'), door(15, 23, 'court-gallery', 'south-sleeping'),
    door(18, 27, 'south-sleeping', 'east-sleeping'), door(25, 27, 'east-sleeping', 'linen-store'),
  ],
  rooms: [
    room('arrival', 8, 2, 16, 9), room('breakfast-room', 18, 2, 36, 9),
    room('court-gallery', 11, 11, 27, 22), room('west-sleeping', 2, 11, 9, 16),
    room('kitchen', 29, 11, 36, 21), room('south-sleeping', 8, 24, 17, 30),
    room('east-sleeping', 19, 24, 24, 30), room('linen-store', 26, 24, 29, 30),
  ],
  windows: [[8, 1, 'north'], [22, 1, 'north'], [32, 1, 'north'], [7, 5, 'west'],
    [4, 9, 'north'], [1, 13, 'west'], [7, 19, 'west'], [37, 12, 'east'], [37, 19, 'east'],
    [30, 27, 'east'], [11, 31, 'south'], [22, 31, 'south'], [28, 31, 'south']],
  fixtures: [
    { x: 14, z: 5, room: 'arrival', asset: 'pack4:058' },
    { x: 22, z: 5, room: 'breakfast-room', asset: 'pack4:059' },
    { x: 30, z: 6, room: 'breakfast-room', asset: 'pack4:059' },
    { x: 24, z: 16, room: 'court-gallery', asset: 'pack4:035' },
    { x: 5, z: 12, room: 'west-sleeping', asset: 'pack5:082', variant: 'wanderer-quilt' },
    { x: 34, z: 14, room: 'kitchen', asset: 'pack4:059' },
    { x: 33, z: 19, room: 'kitchen', asset: 'pack4:057' },
    { x: 12, z: 27, room: 'south-sleeping', asset: 'pack5:082', variant: 'wanderer-quilt' },
    { x: 21, z: 26, room: 'east-sleeping', asset: 'pack5:082', variant: 'wanderer-quilt' },
    { x: 27, z: 29, room: 'linen-store', asset: 'pack4:057' },
  ],
  roofWings: [
    { name: 'arrival lantern', rect: [7, 0, 17, 9], style: 'long-gable', raise: 2 },
    { name: 'breakfast terrace', rect: [18, 0, 38, 10], style: 'step-front', raise: 0 },
    { name: 'service ridge', rect: [28, 11, 38, 23], style: 'edge-rise', raise: 1 },
    { name: 'guest terrace', rect: [7, 24, 30, 32], style: 'double-hill', raise: 0 },
  ],
  posts: [9, 26, 34],
  interiorPiers: [[11, 6], [20, 6], [25, 6], [33, 7], [6, 14], [12, 16], [25, 13], [23, 16], [25, 19],
    [13, 21], [21, 21], [31, 13], [34, 18], [10, 27], [17, 29], [23, 28]],
};

function build(plan) {
  const blueprint = compileM2ArchitecturalSpec(structuredClone(plan));
  const key = at => at.join(',');
  const byPosition = new Map(blueprint.placements.map(cell => [key(cell.at), cell]));
  const reserved = new Set(blueprint.footprintReservations.flatMap(row => row.extraCells.map(key)));
  const supportColumns = new Set(plan.interiorPiers.map(key));
  for (const [x, z] of plan.interiorPiers) {
    if (byPosition.get(key([x, 0, z]))?.role !== 'foundation' || !byPosition.get(key([x, 4, z]))) {
      throw new Error(`Pier lacks foundation or deck at ${x},${z}`);
    }
    for (let y = 1; y <= 3; y++) {
      const at = [x, y, z];
      if (byPosition.has(key(at)) || reserved.has(key(at))) throw new Error(`Pier obstructed at ${key(at)}`);
      const placement = {
        at, role: 'support', asset: 'live:wood', orientation: 'north',
        occupancy: { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] }, groundedPost: true,
      };
      byPosition.set(key(at), placement);
    }
  }
  blueprint.placements = [...byPosition.values()];
  blueprint.walkable = blueprint.walkable.filter(([x, , z]) => !supportColumns.has(key([x, z])));
  validateBlueprint(blueprint);
  return blueprint;
}

export function buildBrumewickSnowHouse() {
  return build(snowHouse);
}

export function buildBrumewickSnowHouseDoorOverlay() {
  return buildHearthsDoorSuccessor(buildBrumewickSnowHouse());
}

export function buildSiltarchLanternInn() {
  return build(desertInn);
}

export function buildSiltarchLanternInnDoorOverlay() {
  return buildHearthsDoorSuccessor(buildSiltarchLanternInn());
}
