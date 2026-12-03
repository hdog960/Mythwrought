import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildFurnishedDwelling } from './desert-and-woodland-dwellings.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const bed = 'pack5:082';

const taluskeep = {
  title: 'Taluskeep Broad Hearth House', size: 'large', biome: 'mountain', index: 13, w: 59, d: 38,
  plan: 'Two broad stone galleries meet at a central hearth axis, with a lower work court and three compact bedrooms.',
  detail: 'West and southeast setbacks leave the high rear gable and low front terrace in strong profile.',
  roof: 'hip', exteriorNotches: [[0, 0, 20, 11], [0, 15, 9, 25], [44, 22, 58, 37]],
  segments: [[2, 12, 56, 12], [30, 2, 30, 11], [18, 13, 18, 27], [37, 13, 37, 27], [38, 20, 56, 20],
    [2, 27, 43, 27], [14, 28, 14, 36], [26, 28, 26, 36], [35, 28, 35, 36]],
  entry: [24, 1, 'arrival'],
  doors: [[30, 6, 'arrival', 'reading'], [24, 12, 'arrival', 'hearth'], [18, 18, 'hearth', 'living'],
    [37, 17, 'hearth', 'kitchen'], [40, 20, 'kitchen', 'workroom'], [37, 24, 'hearth', 'workroom'],
    [12, 27, 'living', 'linen'], [20, 27, 'hearth', 'west-bedroom'],
    [30, 27, 'hearth', 'middle-bedroom'], [40, 27, 'workroom', 'east-bedroom'],
    [14, 32, 'linen', 'west-bedroom'], [26, 33, 'west-bedroom', 'middle-bedroom'],
    [35, 32, 'middle-bedroom', 'east-bedroom']],
  rooms: [
    ['arrival', [18, 2, 29, 11], [[24, 7, bench]]], ['reading', [31, 2, 45, 11], [[38, 6, table], [43, 8, bench]]],
    ['hearth', [19, 13, 36, 26], [[26, 18, table], [30, 23, bench]]],
    ['living', [2, 13, 17, 26], [[13, 20, table]]], ['kitchen', [38, 13, 56, 19], [[46, 16, table]]],
    ['workroom', [38, 21, 42, 26], [[41, 22, table], [40, 25, chest]]],
    ['linen', [2, 28, 13, 35], [[8, 31, chest]]], ['west-bedroom', [15, 28, 25, 35], [[20, 31, bed]]],
    ['middle-bedroom', [27, 28, 34, 35], [[30, 31, bed]]],
    ['east-bedroom', [36, 28, 42, 35], [[39, 31, bed]]],
  ],
  windows: [[22, 1, 'north'], [27, 1, 'north'], [35, 1, 'north'], [42, 1, 'north'], [10, 19, 'west'],
    [57, 16, 'east'], [43, 24, 'east'], [8, 36, 'south'], [20, 36, 'south'], [30, 36, 'south'], [39, 36, 'south']],
  roofWings: [[[21, 0, 58, 12], 'edge-rise', 2], [[0, 12, 18, 27], 'edge-rise', 1], [[19, 12, 37, 27], 'long-gable', 2],
    [[38, 11, 58, 27], 'double-hill', 1], [[0, 27, 43, 37], 'edge-rise', 2]],
  posts: [25, 31, 36, 43],
  interiorPiers: [[23, 4], [26, 5], [24, 9], [27, 9], [33, 5], [39, 4], [43, 5], [35, 9], [41, 10],
    [13, 15], [15, 18], [15, 24], [22, 15], [28, 15], [33, 15], [25, 17], [22, 21], [28, 21],
    [34, 21], [22, 24], [34, 24], [40, 15], [46, 14], [52, 15], [55, 16], [42, 18], [49, 18],
    [41, 24], [5, 30], [10, 34], [17, 30], [23, 30], [17, 34], [23, 34], [32, 34], [41, 34]],
};

export function buildTaluskeepHouse() {
  return buildFurnishedDwelling(taluskeep);
}

export function buildTaluskeepHouseOverlays() {
  return [buildHearthsDoorSuccessor(buildTaluskeepHouse())];
}
