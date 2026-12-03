import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildFurnishedDwelling } from './desert-and-woodland-dwellings.mjs';

const table = 'pack4:059';
const bench = 'pack4:058';
const chest = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

const pearbarrow = {
  title: 'Pearbarrow Well Court House', size: 'large', biome: 'temperate', index: 15, w: 51, d: 48,
  plan: 'A timber gallery opens into a well court and a long dining room. Separate doors serve a rear linen room and three bedrooms.',
  detail: 'An eastern notch reaches down to the service wing, and a deep southwest garden recess frames the narrow rear bedroom roof.',
  roof: 'courtyard', courtyard: [20, 18, 28, 25], courtRoofMassing: 'asymmetric-pavilions',
  exteriorNotches: [[0, 0, 12, 8], [40, 0, 50, 19], [0, 33, 19, 47]],
  segments: [[2, 13, 39, 13], [28, 2, 28, 12], [15, 14, 15, 32], [32, 14, 32, 32],
    [33, 23, 48, 23], [2, 32, 48, 32], [25, 33, 25, 46], [38, 33, 38, 46], [26, 39, 37, 39]],
  entry: [20, 1, 'arrival'],
  doors: [[28, 6, 'arrival', 'study'], [20, 13, 'arrival', 'court'], [15, 18, 'court', 'living'],
    [32, 18, 'court', 'kitchen'], [40, 23, 'kitchen', 'dining'], [32, 28, 'court', 'dining'],
    [22, 32, 'court', 'west-bedroom'], [29, 32, 'court', 'linen'], [42, 32, 'dining', 'east-bedroom'],
    [25, 36, 'west-bedroom', 'linen'], [38, 36, 'linen', 'east-bedroom'], [31, 39, 'linen', 'south-bedroom']],
  rooms: [
    ['arrival', [14, 2, 27, 12], [[20, 6, bench]]], ['study', [29, 2, 36, 12], [[32, 7, table]]],
    ['court', [16, 14, 31, 31], [[18, 23, lantern], [26, 28, bench]]],
    ['living', [2, 14, 14, 31], [[7, 19, table], [9, 25, bench]]],
    ['kitchen', [33, 14, 48, 22], [[36, 17, table], [44, 21, chest]]],
    ['dining', [33, 24, 48, 31], [[40, 28, table]]], ['west-bedroom', [21, 33, 24, 45], [[22, 39, bed]]],
    ['linen', [26, 33, 37, 38], [[31, 35, chest]]], ['east-bedroom', [39, 33, 48, 45], [[43, 39, bed]]],
    ['south-bedroom', [26, 40, 37, 45], [[31, 43, bed]]],
  ],
  windows: [[16, 1, 'north'], [25, 1, 'north'], [32, 1, 'north'], [1, 11, 'west'], [1, 18, 'west'], [1, 25, 'west'],
    [39, 17, 'east'], [49, 28, 'east'], [49, 39, 'east'], [22, 46, 'south'], [31, 46, 'south'], [43, 46, 'south']],
  roofWings: [[[13, 0, 37, 13], 'step-front', 1], [[0, 14, 15, 32], 'long-gable', 2],
    [[33, 14, 50, 32], 'edge-rise', 2], [[13, 33, 25, 47], 'double-hill', 2], [[26, 33, 50, 47], 'long-gable', 2]],
  posts: [16, 25, 33],
  interiorPiers: [[16, 5], [22, 5], [25, 8], [17, 10], [31, 5], [34, 10], [5, 10], [9, 11], [5, 15],
    [11, 15], [8, 18], [5, 22], [11, 22], [5, 26], [12, 27], [18, 16], [24, 16], [29, 16], [30, 21], [30, 24],
    [18, 27], [26, 26], [23, 29], [29, 29], [35, 16], [35, 21], [43, 21], [36, 25], [42, 25], [46, 26],
    [36, 30], [44, 30], [22, 36], [22, 43], [28, 35], [34, 36], [41, 36], [46, 36], [41, 42],
    [46, 43], [28, 42], [35, 43]],
};

export function buildPearbarrowHouse() {
  return buildFurnishedDwelling(pearbarrow);
}

export function buildPearbarrowHouseOverlays() {
  return [buildHearthsDoorSuccessor(buildPearbarrowHouse())];
}
