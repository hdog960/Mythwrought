// Business Codex original 1A plan. Scoped successor reservation #7347071748.
import { compileM2ArchitecturalSpec } from '../roadmap-1a/m2-originals.mjs';
import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';

const room = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
const door = (x, z, from, to) => ({ at: [x, 1, z], from, to });

const plan = {
  category: 'house',
  biome: 'desert',
  size: 'small',
  index: 20,
  title: 'Sunreed Three-Recess Windbreak House',
  w: 34,
  d: 28,
  plan: 'Bent arrivals vestibule opens onto a shaded circulation ring around an open daylight court. Separate water storage, kitchen, workroom and rear living quarters.',
  roof: 'terrace',
  skin: 'pack5:080',
  roofAsset: 'pack3:024',
  exteriorNotches: [[0, 0, 8, 7], [27, 9, 33, 17], [0, 21, 8, 27]],
  courtyard: [12, 11, 17, 15],
  segments: [
    [19, 2, 19, 8], [2, 9, 26, 9], [10, 10, 10, 17],
    [20, 10, 20, 17], [2, 18, 31, 18], [22, 19, 22, 25],
  ],
  entry: [14, 1, 'arrival'],
  doors: [
    door(19, 5, 'arrival', 'kitchen'),
    door(15, 9, 'arrival', 'court-gallery'),
    door(23, 9, 'kitchen', 'workroom'),
    door(10, 13, 'court-gallery', 'cistern-store'),
    door(20, 14, 'court-gallery', 'workroom'),
    door(15, 18, 'court-gallery', 'sleeping'),
    door(22, 22, 'sleeping', 'rear-pantry'),
  ],
  rooms: [
    room('arrival', 10, 2, 18, 8),
    room('kitchen', 20, 2, 31, 8),
    room('cistern-store', 2, 10, 9, 17),
    room('court-gallery', 11, 10, 19, 17),
    room('workroom', 21, 10, 25, 17),
    room('sleeping', 10, 19, 21, 25),
    room('rear-pantry', 23, 19, 31, 25),
  ],
  windows: [
    [11, 1, 'north'], [17, 1, 'north'], [25, 1, 'north'],
    [9, 4, 'west'], [32, 6, 'east'], [4, 8, 'north'], [1, 14, 'west'],
    [26, 12, 'east'], [26, 16, 'east'], [9, 23, 'west'],
    [14, 26, 'south'], [27, 26, 'south'], [32, 23, 'east'],
  ],
  fixtures: [
    { x: 16, z: 4, room: 'arrival', asset: 'pack4:059' },
    { x: 28, z: 4, room: 'kitchen', asset: 'pack4:064' },
    { x: 5, z: 15, room: 'cistern-store', asset: 'pack4:057' },
    { x: 23, z: 16, room: 'workroom', asset: 'pack4:059' },
    { x: 18, z: 22, room: 'sleeping', asset: 'pack5:082', variant: 'wanderer-quilt' },
    { x: 26, z: 24, room: 'rear-pantry', asset: 'pack4:057' },
  ],
  roofWings: [
    { name: 'shaded vestibule', rect: [9, 0, 19, 9], style: 'step-front', raise: 0 },
    { name: 'kitchen lantern', rect: [20, 0, 33, 9], style: 'long-gable', raise: 2 },
    { name: 'water-store shade', rect: [0, 8, 10, 18], style: 'edge-rise', raise: 0 },
    { name: 'court gallery rim', rect: [11, 10, 26, 18], style: 'double-hill', raise: 1 },
    { name: 'rear sleeping terrace', rect: [9, 19, 22, 27], style: 'edge-rise', raise: 1 },
    { name: 'rear pantry cover', rect: [23, 18, 33, 27], style: 'step-front', raise: 0 },
  ],
  posts: [11, 29],
  detail: 'An inset arrival cuts the northwest corner, an eastern drying recess interrupts the wall run, and the rear service yard steps in from the west. The central court has an exposed stone floor and an open sky shaft.',
};

export function buildSunreedWindbreakHouse() {
  const blueprint = compileM2ArchitecturalSpec(plan);
  return {
    ...blueprint,
    placements: blueprint.placements.map(placement => placement.asset === plan.skin ?
      { ...placement, variant: 'hearth-running-bond' } : placement),
  };
}

export function buildSunreedWindbreakDoorOverlay() {
  return buildHearthsDoorSuccessor(buildSunreedWindbreakHouse());
}
