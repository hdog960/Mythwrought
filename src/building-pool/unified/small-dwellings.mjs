import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseRoom as room, houseDoor as door, houseFixture as fixture } from './house-from-plan.mjs';

const timber = 'live:wood';
const stone = 'live:stone';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const lantern = 'pack4:035';
const bed = (x, z, roomId) => fixture(x, z, roomId, 'pack5:082', 'wanderer-quilt');
const wing = (rect, style, raise = 1) => ({ rect, style, raise });

function buildDwelling(plan) {
  const stoneWalls = plan.biome === 'desert' || plan.biome === 'mountain';
  return buildStandaloneHouse({ category: 'house', size: 'small', roofAsset: timber, skin: stoneWalls ? stone : timber, ...plan });
}

const micasill = {
  biome: 'desert', index: 15, title: 'Micasill Step House', w: 28, d: 25,
  plan: 'A shaded entrance faces a kitchen and a fitted common room. Twin sleeping rooms share the rear stone wall.',
  detail: 'Stepped eaves shelter three inset corners and a narrow southern wing.',
  roof: 'terrace', exteriorNotches: [[20, 0, 27, 6], [0, 17, 9, 24], [0, 0, 4, 4]],
  segments: [[16, 2, 16, 7], [2, 8, 26, 8], [14, 9, 14, 17], [10, 18, 26, 18], [18, 19, 18, 22]],
  entry: [10, 1, 'arrival'],
  doors: [door(16, 5, 'arrival', 'study'), door(11, 8, 'arrival', 'common-room'),
    door(14, 13, 'common-room', 'kitchen'), door(12, 18, 'common-room', 'west-bedroom'),
    door(22, 18, 'kitchen', 'east-bedroom'), door(18, 21, 'west-bedroom', 'east-bedroom')],
  rooms: [room('arrival', 6, 2, 15, 7), room('study', 17, 2, 19, 7), room('common-room', 2, 9, 13, 17),
    room('kitchen', 15, 9, 25, 17), room('west-bedroom', 11, 19, 17, 22), room('east-bedroom', 19, 19, 25, 22)],
  windows: [[7, 1, 'north'], [14, 1, 'north'], [18, 1, 'north'], [1, 11, 'west'],
    [1, 14, 'west'], [26, 12, 'east'], [10, 21, 'west'], [14, 23, 'south'], [22, 23, 'south']],
  fixtures: [fixture(10, 5, 'arrival', bench), fixture(18, 4, 'study', table), fixture(8, 12, 'common-room', table),
    fixture(21, 12, 'kitchen', table), bed(14, 20, 'west-bedroom'), bed(22, 20, 'east-bedroom')],
  roofWings: [wing([5, 0, 19, 8], 'step-front', 0), wing([10, 19, 27, 24], 'edge-rise', 2)],
  posts: [7, 18],
  interiorPiers: [[9, 6], [13, 6], [5, 11], [9, 14], [11, 11], [17, 11], [22, 10], [21, 15], [15, 21], [24, 20]],
};

const saltbough = {
  biome: 'desert', index: 16, title: 'Saltbough West Hall House', w: 36, d: 23,
  plan: 'A wide low frontage leads to a dining hall and a separate east kitchen. Both rear bedrooms face the recessed garden edge.',
  detail: 'The broad cross roof separates into two short sleeping wings around a south garden recess.',
  roof: 'hip', exteriorNotches: [[14, 16, 22, 22], [26, 0, 35, 5], [0, 8, 4, 13]],
  segments: [[16, 2, 16, 6], [5, 7, 34, 7], [18, 8, 18, 14], [2, 15, 34, 15]],
  entry: [11, 1, 'arrival'],
  doors: [door(16, 4, 'arrival', 'study'), door(12, 7, 'arrival', 'dining'),
    door(21, 7, 'study', 'kitchen'), door(18, 11, 'dining', 'kitchen'),
    door(9, 15, 'dining', 'west-bedroom'), door(27, 15, 'kitchen', 'east-bedroom')],
  rooms: [room('arrival', 2, 2, 15, 6), room('study', 17, 2, 24, 6), room('dining', 6, 8, 17, 14),
    room('kitchen', 19, 8, 33, 14), room('west-bedroom', 2, 16, 12, 20), room('east-bedroom', 24, 16, 33, 20)],
  windows: [[5, 1, 'north'], [14, 1, 'north'], [22, 1, 'north'], [1, 5, 'west'],
    [5, 11, 'west'], [34, 11, 'east'], [13, 19, 'east'], [23, 19, 'west'],
    [6, 21, 'south'], [28, 21, 'south']],
  fixtures: [fixture(8, 4, 'arrival', bench), fixture(20, 4, 'study', table), fixture(13, 11, 'dining', table),
    fixture(26, 10, 'kitchen', table), bed(6, 18, 'west-bedroom'), bed(30, 18, 'east-bedroom')],
  roofWings: [wing([0, 0, 25, 7], 'step-front', 1), wing([0, 16, 13, 22], 'edge-rise', 2),
    wing([23, 16, 35, 22], 'long-gable', 2)],
  posts: [5, 14, 22],
  interiorPiers: [[5, 4], [12, 5], [22, 5], [9, 10], [15, 12], [21, 10], [24, 12], [30, 10],
    [8, 18], [11, 18], [26, 18], [32, 18]],
};

const greenbriar = {
  biome: 'enchanted-forest', index: 14, title: 'Greenbriar Twin Eave House', w: 25, d: 31,
  plan: 'A sheltered entry opens to a crosswise hearth and side store. Two rear bedrooms sit below a raised timber eave.',
  detail: 'An inset east tree bay and a rear west step split two continuous timber roofs.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 7, 5], [17, 9, 24, 20], [0, 23, 4, 30]],
  segments: [[2, 8, 23, 8], [9, 9, 9, 20], [2, 21, 23, 21], [13, 22, 13, 28]],
  entry: [13, 1, 'arrival'],
  doors: [door(13, 8, 'arrival', 'hearth'), door(9, 13, 'hearth', 'store'),
    door(10, 21, 'hearth', 'west-bedroom'), door(15, 21, 'hearth', 'east-bedroom'),
    door(13, 26, 'west-bedroom', 'east-bedroom')],
  rooms: [room('arrival', 9, 2, 22, 7), room('hearth', 10, 9, 16, 20), room('store', 2, 9, 8, 20),
    room('west-bedroom', 6, 22, 12, 28), room('east-bedroom', 14, 22, 22, 28)],
  windows: [[10, 1, 'north'], [17, 1, 'north'], [21, 1, 'north'], [1, 12, 'west'], [1, 18, 'west'],
    [16, 13, 'east'], [16, 18, 'east'], [23, 26, 'east'], [9, 29, 'south'], [18, 29, 'south']],
  fixtures: [fixture(11, 5, 'arrival', bench), fixture(13, 14, 'hearth', table),
    fixture(5, 14, 'store', crate), bed(8, 25, 'west-bedroom'), bed(18, 25, 'east-bedroom')],
  roofWings: [wing([8, 0, 24, 8], 'long-gable', 2), wing([0, 9, 9, 21], 'step-front', 1),
    wing([5, 22, 24, 30], 'edge-rise', 2)],
  posts: [10, 18],
  interiorPiers: [[11, 6], [16, 4], [20, 5], [5, 11], [6, 17], [12, 12], [14, 17],
    [9, 23], [11, 26], [16, 24], [20, 25]],
};

const wrenfold = {
  biome: 'enchanted-forest', index: 17, title: 'Wrenfold Long Gable House', w: 38, d: 21,
  plan: 'The narrow arrival hall widens into a broad sitting room. The two rear bedrooms sit on opposite sides of an inset herb garden.',
  detail: 'Two front corner cuts leave a raised entrance gable and low roof bays on either flank.',
  roof: 'hip', exteriorNotches: [[0, 0, 12, 5], [29, 0, 37, 8], [14, 16, 22, 20]],
  segments: [[24, 2, 24, 7], [2, 8, 28, 8], [17, 9, 17, 14], [2, 15, 36, 15]],
  entry: [19, 1, 'arrival'],
  doors: [door(24, 5, 'arrival', 'study'), door(16, 8, 'arrival', 'sitting-room'),
    door(26, 8, 'study', 'kitchen'), door(17, 12, 'sitting-room', 'kitchen'),
    door(9, 15, 'sitting-room', 'west-bedroom'), door(28, 15, 'kitchen', 'east-bedroom')],
  rooms: [room('arrival', 14, 2, 23, 7), room('study', 25, 2, 27, 7), room('sitting-room', 2, 9, 16, 14),
    room('kitchen', 18, 9, 35, 14), room('west-bedroom', 2, 16, 12, 18), room('east-bedroom', 24, 16, 35, 18)],
  windows: [[14, 1, 'north'], [22, 1, 'north'], [26, 1, 'north'], [1, 11, 'west'],
    [28, 5, 'east'], [36, 12, 'east'], [6, 19, 'south'], [29, 19, 'south']],
  fixtures: [fixture(17, 5, 'arrival', bench), fixture(26, 4, 'study', crate), fixture(11, 11, 'sitting-room', table),
    fixture(25, 11, 'kitchen', table), bed(6, 17, 'west-bedroom'), bed(30, 17, 'east-bedroom')],
  roofWings: [wing([13, 0, 28, 8], 'edge-rise', 2), wing([0, 9, 16, 20], 'step-front', 1),
    wing([23, 9, 37, 20], 'long-gable', 1)],
  posts: [14, 23, 27],
  interiorPiers: [[16, 6], [21, 6], [6, 11], [9, 13], [14, 12], [21, 11], [26, 13], [31, 11], [33, 13],
    [9, 17], [26, 17], [33, 17]],
};

const ferncourt = {
  biome: 'enchanted-forest', index: 18, title: 'Ferncourt Garden Wing House', w: 33, d: 30,
  plan: 'An east study and west pantry flank a narrow dining hall. Independent sleeping wings follow the sides of a deep garden bay.',
  detail: 'Three timber roof ridges leave open ground between the rear wings and a sheltered entry at the north edge.',
  roof: 'butterfly', exteriorNotches: [[9, 20, 23, 29], [0, 0, 6, 10], [28, 0, 32, 5]],
  segments: [[21, 2, 21, 10], [2, 11, 31, 11], [13, 12, 13, 18], [22, 12, 22, 18],
    [2, 19, 8, 19], [24, 19, 31, 19]],
  entry: [14, 1, 'entry'],
  doors: [door(21, 7, 'entry', 'study'), door(15, 11, 'entry', 'dining'), door(25, 11, 'study', 'kitchen'),
    door(13, 15, 'dining', 'pantry'), door(22, 15, 'dining', 'kitchen'),
    door(5, 19, 'pantry', 'west-bedroom'), door(27, 19, 'kitchen', 'east-bedroom')],
  rooms: [room('entry', 8, 2, 20, 10), room('study', 22, 2, 30, 10), room('dining', 14, 12, 21, 18),
    room('pantry', 2, 12, 12, 18), room('kitchen', 23, 12, 30, 18), room('west-bedroom', 2, 20, 7, 27),
    room('east-bedroom', 25, 20, 30, 27)],
  windows: [[9, 1, 'north'], [17, 1, 'north'], [25, 1, 'north'], [7, 6, 'west'],
    [1, 15, 'west'], [1, 24, 'west'], [8, 25, 'east'], [31, 15, 'east'],
    [24, 24, 'west'], [5, 28, 'south'], [27, 28, 'south']],
  fixtures: [fixture(13, 5, 'entry', bench), fixture(25, 5, 'study', table), fixture(18, 15, 'dining', table),
    fixture(7, 15, 'pantry', crate), fixture(27, 15, 'kitchen', table), bed(5, 23, 'west-bedroom'),
    bed(27, 24, 'east-bedroom')],
  roofWings: [wing([7, 0, 27, 11], 'long-gable', 2), wing([0, 12, 8, 29], 'step-front', 1),
    wing([24, 12, 32, 29], 'edge-rise', 1)],
  posts: [9, 19, 25],
  interiorPiers: [[10, 6], [14, 7], [18, 6], [25, 8], [28, 8], [5, 15], [9, 14], [10, 17],
    [16, 14], [20, 16], [25, 13], [29, 17], [4, 21], [6, 25], [28, 21], [28, 26]],
};

const larkhollow = {
  biome: 'enchanted-forest', index: 20, title: 'Larkhollow Lantern House', w: 24, d: 36,
  plan: 'A short reception leads through a lantern dining room to a long sitting room and the separate rear bedrooms.',
  detail: 'A deep west bend separates the frontage from a narrow rear timber wing.',
  roof: 'sawtooth', exteriorNotches: [[17, 0, 23, 5], [0, 8, 6, 19], [16, 27, 23, 35]],
  segments: [[7, 8, 22, 8], [14, 9, 14, 17], [7, 18, 22, 18], [2, 26, 22, 26], [9, 27, 9, 33]],
  entry: [11, 1, 'entry'],
  doors: [door(11, 8, 'entry', 'dining'), door(14, 14, 'dining', 'kitchen'),
    door(11, 18, 'dining', 'sitting-room'), door(19, 18, 'kitchen', 'sitting-room'),
    door(6, 26, 'sitting-room', 'west-bedroom'), door(12, 26, 'sitting-room', 'east-bedroom'),
    door(9, 30, 'west-bedroom', 'east-bedroom')],
  rooms: [room('entry', 2, 2, 22, 7), room('dining', 8, 9, 13, 17), room('kitchen', 15, 9, 21, 17),
    room('sitting-room', 2, 19, 21, 25), room('west-bedroom', 2, 27, 8, 33),
    room('east-bedroom', 10, 27, 14, 33)],
  windows: [[5, 1, 'north'], [14, 1, 'north'], [1, 4, 'west'], [16, 3, 'east'],
    [7, 13, 'west'], [22, 13, 'east'], [22, 21, 'east'], [1, 23, 'west'],
    [15, 31, 'east'], [5, 34, 'south'], [12, 34, 'south']],
  fixtures: [fixture(8, 4, 'entry', bench), fixture(11, 13, 'dining', table),
    fixture(18, 13, 'kitchen', table), fixture(13, 22, 'sitting-room', lantern),
    bed(6, 30, 'west-bedroom'), bed(12, 30, 'east-bedroom')],
  roofWings: [wing([0, 0, 16, 8], 'step-front', 1), wing([7, 9, 23, 18], 'edge-rise', 2),
    wing([0, 27, 15, 35], 'long-gable', 2)],
  posts: [5, 14],
  interiorPiers: [[5, 5], [10, 5], [14, 6], [10, 15], [16, 11], [19, 15],
    [5, 23], [9, 22], [12, 24], [15, 21], [19, 22], [5, 29], [12, 28]],
};

const shalefinch = {
  biome: 'mountain', index: 16, title: 'Shalefinch Stone Eave House', w: 33, d: 24,
  plan: 'A broad front room opens to a crosswise hearth, a western pantry, and two stone bedrooms.',
  detail: 'Two trimmed northern corners keep a sheltered entrance below a long ridge roof and a lower stone rear wing.',
  roof: 'terrace', exteriorNotches: [[0, 0, 6, 6], [25, 0, 32, 7], [0, 15, 8, 23]],
  segments: [[18, 2, 18, 7], [2, 8, 24, 8], [11, 9, 11, 17], [23, 9, 23, 17],
    [9, 18, 31, 18], [19, 19, 19, 21]],
  entry: [13, 1, 'entry'],
  doors: [door(18, 5, 'entry', 'study'), door(15, 8, 'entry', 'hearth'),
    door(21, 8, 'study', 'hearth'), door(11, 12, 'hearth', 'pantry'),
    door(23, 14, 'hearth', 'kitchen'), door(15, 18, 'hearth', 'west-bedroom'),
    door(26, 18, 'kitchen', 'east-bedroom'), door(19, 20, 'west-bedroom', 'east-bedroom')],
  rooms: [room('entry', 8, 2, 17, 7), room('study', 19, 2, 23, 7), room('hearth', 12, 9, 22, 17),
    room('pantry', 2, 9, 10, 14), room('kitchen', 24, 9, 30, 17), room('west-bedroom', 10, 19, 18, 21),
    room('east-bedroom', 20, 19, 30, 21)],
  windows: [[9, 1, 'north'], [16, 1, 'north'], [22, 1, 'north'], [7, 5, 'west'],
    [1, 12, 'west'], [31, 12, 'east'], [31, 16, 'east'], [13, 22, 'south'], [23, 22, 'south'], [28, 22, 'south']],
  fixtures: [fixture(12, 5, 'entry', bench), fixture(21, 4, 'study', table), fixture(16, 13, 'hearth', lantern),
    fixture(6, 12, 'pantry', crate), fixture(28, 13, 'kitchen', table),
    bed(13, 19, 'west-bedroom'), bed(28, 19, 'east-bedroom')],
  roofWings: [wing([7, 0, 24, 8], 'long-gable', 1), wing([0, 9, 22, 17], 'edge-rise', 2),
    wing([9, 19, 32, 23], 'step-front', 1)],
  posts: [9, 16, 22],
  interiorPiers: [[10, 6], [15, 6], [21, 6], [5, 11], [8, 13], [14, 11], [18, 11],
    [20, 14], [26, 12], [27, 16], [15, 20], [22, 20], [25, 20]],
};

const flintwater = {
  biome: 'mountain', index: 17, title: 'Flintwater Retaining Wing House', w: 26, d: 38,
  plan: 'A short north foyer feeds a long stone hearth. A western work bay and two rear rooms step below the main ridge.',
  detail: 'A deep west break in the walls leaves the narrow plan enough clearance for its second timber roof.',
  roof: 'steep', exteriorNotches: [[17, 0, 25, 7], [0, 9, 8, 20], [18, 25, 25, 37]],
  segments: [[9, 8, 24, 8], [15, 9, 15, 18], [9, 19, 24, 19], [2, 26, 17, 26], [11, 27, 11, 35]],
  entry: [11, 1, 'entry'],
  doors: [door(12, 8, 'entry', 'hearth'), door(15, 14, 'hearth', 'workroom'),
    door(12, 19, 'hearth', 'rear-hall'), door(20, 19, 'workroom', 'rear-hall'),
    door(8, 26, 'rear-hall', 'west-bedroom'), door(14, 26, 'rear-hall', 'east-bedroom'),
    door(11, 31, 'west-bedroom', 'east-bedroom')],
  rooms: [room('entry', 2, 2, 22, 7), room('hearth', 10, 9, 14, 18), room('workroom', 16, 9, 23, 18),
    room('rear-hall', 2, 20, 23, 25), room('west-bedroom', 2, 27, 10, 35), room('east-bedroom', 12, 27, 16, 35)],
  windows: [[5, 1, 'north'], [14, 1, 'north'], [1, 5, 'west'], [16, 4, 'east'],
    [9, 13, 'west'], [9, 17, 'west'], [24, 14, 'east'], [24, 22, 'east'],
    [1, 22, 'west'], [1, 30, 'west'], [17, 31, 'east'], [7, 36, 'south'], [14, 36, 'south']],
  fixtures: [fixture(9, 4, 'entry', bench), fixture(12, 13, 'hearth', lantern), fixture(19, 14, 'workroom', table),
    fixture(14, 23, 'rear-hall', bench), bed(7, 31, 'west-bedroom'), bed(14, 31, 'east-bedroom')],
  roofWings: [wing([0, 0, 16, 8], 'edge-rise', 1), wing([9, 9, 25, 20], 'step-front', 2),
    wing([0, 27, 17, 37], 'long-gable', 2)],
  posts: [5, 14],
  interiorPiers: [[5, 4], [8, 5], [13, 5], [12, 16], [17, 12], [20, 13], [21, 16], [6, 23],
    [9, 23], [12, 23], [18, 22], [21, 23], [6, 28], [8, 33], [14, 28], [15, 34]],
};

const reedwarm = {
  biome: 'snow', index: 15, title: 'Reedwarm Snowbreak House', w: 34, d: 29,
  plan: 'A deep warming vestibule leads to a kitchen and raised rear hall. Two bedrooms share a quieter south wing.',
  detail: 'A large east drift bay and two smaller west setbacks give the timber house three roof heights.',
  roof: 'steep', exteriorNotches: [[23, 7, 33, 16], [0, 0, 5, 5], [0, 20, 7, 28]],
  segments: [[17, 2, 17, 8], [2, 9, 22, 9], [12, 10, 12, 20], [8, 21, 32, 21], [19, 22, 19, 26]],
  entry: [12, 1, 'warming-entry'],
  doors: [door(17, 5, 'warming-entry', 'study'), door(13, 9, 'warming-entry', 'rear-hall'),
    door(20, 9, 'study', 'rear-hall'), door(12, 14, 'rear-hall', 'kitchen'),
    door(10, 21, 'kitchen', 'west-bedroom'), door(23, 21, 'rear-hall', 'east-bedroom'),
    door(19, 24, 'west-bedroom', 'east-bedroom')],
  rooms: [room('warming-entry', 7, 2, 16, 8), room('study', 18, 2, 31, 8), room('rear-hall', 13, 10, 31, 20),
    room('kitchen', 2, 10, 11, 20), room('west-bedroom', 9, 22, 18, 26), room('east-bedroom', 20, 22, 31, 26)],
  windows: [[8, 1, 'north'], [15, 1, 'north'], [22, 1, 'north'], [29, 1, 'north'],
    [1, 12, 'west'], [1, 17, 'west'], [22, 13, 'east'], [32, 19, 'east'], [8, 24, 'west'],
    [12, 27, 'south'], [23, 27, 'south'], [29, 27, 'south']],
  fixtures: [fixture(10, 5, 'warming-entry', bench), fixture(25, 5, 'study', table),
    fixture(17, 15, 'rear-hall', lantern), fixture(6, 14, 'kitchen', table),
    bed(12, 24, 'west-bedroom'), bed(25, 24, 'east-bedroom')],
  roofWings: [wing([6, 0, 33, 9], 'long-gable', 2), wing([0, 10, 22, 21], 'edge-rise', 1),
    wing([8, 22, 33, 28], 'double-hill', 2)],
  posts: [8, 16, 25],
  interiorPiers: [[9, 6], [14, 6], [20, 5], [24, 4], [29, 4], [5, 11], [8, 13], [6, 17], [9, 18],
    [15, 12], [19, 13], [17, 18], [20, 18], [26, 19], [29, 19], [14, 24], [17, 24], [22, 24], [28, 24]],
};

export function buildMicasillHouse() { return buildDwelling(micasill); }
export function buildSaltboughHouse() { return buildDwelling(saltbough); }
export function buildGreenbriarHouse() { return buildDwelling(greenbriar); }
export function buildWrenfoldHouse() { return buildDwelling(wrenfold); }
export function buildFerncourtHouse() { return buildDwelling(ferncourt); }
export function buildLarkhollowHouse() { return buildDwelling(larkhollow); }
export function buildShalefinchHouse() { return buildDwelling(shalefinch); }
export function buildFlintwaterHouse() { return buildDwelling(flintwater); }
export function buildReedwarmHouse() { return buildDwelling(reedwarm); }

export function buildSmallDwellingOverlays() {
  return [micasill, saltbough, greenbriar, wrenfold, ferncourt, larkhollow, shalefinch, flintwater, reedwarm]
    .map(plan => buildHearthsDoorSuccessor(buildDwelling(plan)));
}
