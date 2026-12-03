import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseRoom as room, houseDoor as door, houseFixture as fixture } from './house-from-plan.mjs';

const timber = 'live:wood';
const stone = 'live:stone';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const barrel = 'pack4:056';
const lantern = 'pack4:035';
const bed = (x, z, roomId) => fixture(x, z, roomId, 'pack5:082', 'wanderer-quilt');

const brassfan = {
  category: 'inn', biome: 'desert', size: 'small', index: 4,
  title: 'Brassfan Caravan Court Inn', w: 36, d: 32,
  plan: 'Reception opens to two shaded paths around the caravan court, with supper rooms and three private guest chambers.',
  detail: 'An offset east service bay leaves space for arrivals and separates three guest roofs from the low court gallery.',
  roof: 'courtyard', roofAsset: timber, skin: stone,
  exteriorNotches: [[0, 0, 8, 7], [29, 16, 35, 24], [0, 24, 6, 31]],
  courtyard: [14, 14, 21, 18],
  segments: [[20, 2, 20, 9], [2, 10, 34, 10], [10, 11, 10, 21], [24, 11, 24, 21],
    [2, 22, 28, 22], [16, 23, 16, 29], [24, 23, 24, 29]],
  entry: [15, 1, 'reception'],
  doors: [
    door(20, 5, 'reception', 'baggage-room'), door(15, 10, 'reception', 'court-gallery'),
    door(27, 10, 'baggage-room', 'pantry'), door(10, 15, 'court-gallery', 'supper-room'),
    door(24, 15, 'court-gallery', 'pantry'), door(13, 22, 'court-gallery', 'west-guest'),
    door(20, 22, 'court-gallery', 'middle-guest'), door(26, 22, 'pantry', 'east-guest'),
  ],
  rooms: [
    room('reception', 10, 2, 19, 9), room('baggage-room', 21, 2, 33, 9),
    room('court-gallery', 11, 11, 23, 21), room('supper-room', 2, 11, 9, 21),
    room('pantry', 25, 11, 33, 21), room('west-guest', 8, 23, 15, 29),
    room('middle-guest', 17, 23, 23, 29), room('east-guest', 25, 23, 33, 29),
  ],
  windows: [[10, 1, 'north'], [18, 1, 'north'], [25, 1, 'north'], [32, 1, 'north'],
    [1, 13, 'west'], [1, 19, 'west'], [34, 13, 'east'], [28, 20, 'east'],
    [7, 26, 'west'], [12, 30, 'south'], [20, 30, 'south'], [29, 30, 'south']],
  fixtures: [fixture(12, 5, 'reception', bench), fixture(17, 6, 'reception', table),
    fixture(26, 5, 'baggage-room', crate), fixture(29, 6, 'baggage-room', barrel),
    fixture(12, 15, 'court-gallery', lantern), fixture(5, 14, 'supper-room', table),
    fixture(6, 18, 'supper-room', bench), fixture(27, 13, 'pantry', barrel),
    bed(10, 26, 'west-guest'), bed(19, 26, 'middle-guest'), bed(27, 26, 'east-guest')],
  roofWings: [
    { rect: [0, 0, 20, 10], style: 'edge-rise', raise: 1 },
    { rect: [21, 0, 35, 15], style: 'step-front', raise: 1 },
    { rect: [7, 22, 35, 31], style: 'long-gable', raise: 2 },
  ],
  posts: [11, 22, 31],
  interiorPiers: [[12, 7], [17, 4], [23, 5], [27, 7], [32, 5], [5, 12], [4, 17],
    [7, 20], [13, 12], [19, 12], [22, 20], [26, 17], [30, 13], [12, 27],
    [21, 27], [26, 28], [31, 27]],
};

const alderlamps = {
  category: 'inn', biome: 'enchanted-forest', size: 'small', index: 4,
  title: 'Alderlamps Woodland Inn', w: 37, d: 27,
  plan: 'A lantern gallery joins an arrival wing and a dining wing across the back of a tree glade.',
  detail: 'The rear rooms step between a west kitchen yard and an east clearing. Three separate roof ridges cover the inn.',
  roof: 'butterfly', roofAsset: timber, skin: timber,
  exteriorNotches: [[15, 0, 23, 8], [26, 17, 36, 26], [0, 16, 4, 26]],
  segments: [[2, 10, 35, 10], [2, 15, 35, 15], [12, 16, 12, 24], [19, 16, 19, 24]],
  entry: [9, 1, 'arrival-room'],
  doors: [
    door(9, 10, 'arrival-room', 'lantern-gallery'), door(28, 10, 'dining-room', 'lantern-gallery'),
    door(8, 15, 'lantern-gallery', 'kitchen'), door(15, 15, 'lantern-gallery', 'west-guest'),
    door(23, 15, 'lantern-gallery', 'east-guest'), door(12, 20, 'kitchen', 'west-guest'),
    door(19, 20, 'west-guest', 'east-guest'),
  ],
  rooms: [
    room('arrival-room', 2, 2, 13, 9), room('dining-room', 25, 2, 34, 9),
    room('lantern-gallery', 2, 11, 34, 14), room('kitchen', 6, 16, 11, 24),
    room('west-guest', 13, 16, 18, 24), room('east-guest', 20, 16, 24, 24),
  ],
  windows: [[5, 1, 'north'], [12, 1, 'north'], [26, 1, 'north'], [33, 1, 'north'],
    [14, 5, 'east'], [24, 5, 'west'], [1, 6, 'west'], [35, 6, 'east'],
    [1, 13, 'west'], [35, 13, 'east'], [5, 21, 'west'], [25, 20, 'east'],
    [9, 25, 'south'], [16, 25, 'south'], [22, 25, 'south']],
  fixtures: [
    fixture(5, 5, 'arrival-room', bench), fixture(11, 5, 'arrival-room', table),
    fixture(27, 4, 'dining-room', table), fixture(31, 5, 'dining-room', table),
    fixture(17, 13, 'lantern-gallery', lantern), fixture(25, 13, 'lantern-gallery', bench),
    fixture(8, 20, 'kitchen', table), fixture(10, 23, 'kitchen', barrel),
    bed(15, 21, 'west-guest'), bed(23, 21, 'east-guest'),
  ],
  roofWings: [
    { rect: [0, 0, 14, 10], style: 'long-gable', raise: 2 },
    { rect: [24, 0, 36, 13], style: 'edge-rise', raise: 2 },
    { rect: [5, 16, 25, 26], style: 'step-front', raise: 1 },
  ],
  posts: [4, 12, 27, 33],
  interiorPiers: [[5, 7], [11, 7], [28, 7], [32, 6], [7, 12], [13, 13], [22, 12],
    [28, 13], [32, 12], [9, 18], [15, 18], [21, 18], [16, 23], [21, 23]],
};

const slatehook = {
  category: 'house', biome: 'mountain', size: 'small', index: 15,
  title: 'Slatehook Retaining House', w: 29, d: 30,
  plan: 'A narrow entry reaches a tucked east store and two offset rear rooms through a broad central hearth.',
  detail: 'A stepped north-east ridge face and a recessed south-west corner give the stone house space against uneven terrain.',
  roof: 'hip', roofAsset: stone, skin: stone,
  exteriorNotches: [[19, 0, 28, 6], [24, 0, 28, 13], [0, 19, 10, 29]],
  segments: [[2, 8, 23, 8], [11, 9, 11, 17], [20, 9, 20, 17],
    [2, 18, 27, 18], [18, 19, 18, 27]],
  entry: [13, 1, 'arrivals'],
  doors: [
    door(8, 8, 'arrivals', 'workroom'), door(15, 8, 'arrivals', 'hearth'),
    door(11, 13, 'workroom', 'hearth'), door(20, 13, 'hearth', 'stone-store'),
    door(14, 18, 'hearth', 'rear-bedroom'), door(23, 18, 'stone-store', 'rear-parlor'),
    door(18, 24, 'rear-bedroom', 'rear-parlor'),
  ],
  rooms: [
    room('arrivals', 2, 2, 22, 7), room('workroom', 2, 9, 10, 17),
    room('hearth', 12, 9, 19, 17), room('stone-store', 21, 9, 26, 17),
    room('rear-bedroom', 12, 19, 17, 27), room('rear-parlor', 19, 19, 26, 27),
  ],
  windows: [[5, 1, 'north'], [10, 1, 'north'], [17, 1, 'north'], [1, 5, 'west'],
    [1, 14, 'west'], [18, 5, 'east'], [23, 11, 'east'], [27, 16, 'east'],
    [11, 23, 'west'], [27, 24, 'east'], [14, 28, 'south'], [23, 28, 'south']],
  fixtures: [
    fixture(8, 5, 'arrivals', bench), fixture(6, 12, 'workroom', table),
    fixture(15, 13, 'hearth', lantern), fixture(22, 11, 'stone-store', crate),
    bed(14, 23, 'rear-bedroom'), fixture(23, 23, 'rear-parlor', table),
    fixture(23, 26, 'rear-parlor', bench),
  ],
  roofWings: [
    { rect: [0, 0, 23, 8], style: 'step-front', raise: 0 },
    { rect: [0, 9, 19, 18], style: 'long-gable', raise: 2 },
    { rect: [11, 19, 28, 29], style: 'double-hill', raise: 1 },
  ],
  posts: [5, 16],
  interiorPiers: [[5, 5], [11, 5], [16, 5], [6, 15], [14, 11], [17, 15], [24, 16],
    [14, 20], [16, 25], [21, 21], [25, 24]],
};

const ivorybirch = {
  category: 'house', biome: 'snow', size: 'small', index: 14,
  title: 'Ivorybirch Snowbreak House', w: 30, d: 35,
  plan: 'A tiny entry leads through a warming room to a split rear hall. Side bedrooms share a sheltered storage room.',
  detail: 'The long timber house has two drift breaks on the west and a broad northern notch shielding the entry.',
  roof: 'steep', roofAsset: timber, skin: timber,
  exteriorNotches: [[17, 0, 29, 7], [0, 11, 8, 17], [0, 24, 10, 34]],
  segments: [[2, 9, 28, 9], [18, 10, 18, 18], [2, 19, 28, 19],
    [14, 20, 14, 25], [11, 26, 28, 26], [20, 27, 20, 32]],
  entry: [10, 1, 'entry-room'],
  doors: [
    door(13, 9, 'entry-room', 'warming-room'),
    door(18, 14, 'warming-room', 'workroom'), door(10, 19, 'warming-room', 'wood-store'),
    door(23, 19, 'workroom', 'rear-hall'), door(14, 22, 'wood-store', 'rear-hall'),
    door(17, 26, 'rear-hall', 'west-bedroom'), door(25, 26, 'rear-hall', 'east-bedroom'),
    door(20, 30, 'west-bedroom', 'east-bedroom'),
  ],
  rooms: [
    room('entry-room', 2, 2, 27, 8), room('warming-room', 10, 10, 17, 18),
    room('workroom', 19, 10, 27, 18), room('wood-store', 2, 20, 13, 25),
    room('rear-hall', 15, 20, 27, 25), room('west-bedroom', 12, 27, 19, 32),
    room('east-bedroom', 21, 27, 27, 32),
  ],
  windows: [[5, 1, 'north'], [13, 1, 'north'], [16, 5, 'east'], [1, 5, 'west'], [9, 14, 'west'],
    [1, 21, 'west'], [28, 13, 'east'], [28, 17, 'east'], [28, 24, 'east'],
    [11, 29, 'west'], [15, 33, 'south'], [25, 33, 'south']],
  fixtures: [
    fixture(8, 4, 'entry-room', bench), fixture(15, 14, 'warming-room', lantern),
    fixture(23, 12, 'workroom', table), fixture(7, 21, 'wood-store', crate),
    fixture(20, 22, 'rear-hall', bench), bed(16, 29, 'west-bedroom'), bed(25, 29, 'east-bedroom'),
  ],
  roofWings: [
    { rect: [0, 0, 16, 9], style: 'edge-rise', raise: 2 },
    { rect: [9, 10, 29, 19], style: 'long-gable', raise: 1 },
    { rect: [11, 26, 29, 34], style: 'double-hill', raise: 2 },
  ],
  posts: [6, 14],
  interiorPiers: [[5, 5], [11, 5], [14, 7], [12, 13], [15, 16], [21, 14], [25, 15],
    [6, 22], [10, 22], [17, 23], [23, 24], [15, 31], [22, 30]],
};

const willowspan = {
  category: 'house', biome: 'temperate', size: 'small', index: 17,
  title: 'Willowspan Garden Court House', w: 35, d: 30,
  plan: 'A covered dining gallery meets a true open garden court, with three connected rooms at the rear.',
  detail: 'The north-west wing is set back from the street. A deep east garden bay and an offset rear wing break up the roof line.',
  roof: 'courtyard', roofAsset: timber, skin: timber,
  exteriorNotches: [[0, 0, 9, 7], [25, 9, 34, 19], [0, 21, 9, 29]],
  courtyard: [14, 14, 19, 18],
  segments: [[22, 2, 22, 8], [2, 10, 24, 10], [11, 11, 11, 19],
    [2, 20, 24, 20], [17, 21, 17, 27], [25, 21, 25, 27]],
  entry: [15, 1, 'entry-gallery'],
  doors: [
    door(22, 5, 'entry-gallery', 'north-study'), door(15, 10, 'entry-gallery', 'court-dining'),
    door(11, 15, 'court-dining', 'west-pantry'), door(14, 20, 'court-dining', 'west-bedroom'),
    door(21, 20, 'court-dining', 'east-bedroom'), door(17, 24, 'west-bedroom', 'east-bedroom'),
    door(25, 25, 'east-bedroom', 'rear-workroom'),
  ],
  rooms: [
    room('entry-gallery', 11, 2, 21, 9), room('north-study', 23, 2, 33, 8),
    room('court-dining', 12, 11, 23, 19), room('west-pantry', 2, 11, 10, 19),
    room('west-bedroom', 11, 21, 16, 27), room('east-bedroom', 18, 21, 24, 27),
    room('rear-workroom', 26, 21, 33, 27),
  ],
  windows: [[12, 1, 'north'], [19, 1, 'north'], [25, 1, 'north'], [31, 1, 'north'],
    [10, 5, 'west'], [1, 13, 'west'], [1, 17, 'west'], [24, 13, 'east'],
    [10, 24, 'west'], [33, 24, 'east'], [13, 28, 'south'], [21, 28, 'south'], [29, 28, 'south']],
  fixtures: [fixture(14, 5, 'entry-gallery', bench), fixture(27, 5, 'north-study', table),
    fixture(21, 16, 'court-dining', table), fixture(6, 15, 'west-pantry', barrel),
    bed(13, 23, 'west-bedroom'), bed(21, 24, 'east-bedroom'), fixture(29, 23, 'rear-workroom', table)],
  roofWings: [
    { rect: [10, 0, 34, 9], style: 'long-gable', raise: 2 },
    { rect: [0, 11, 11, 20], style: 'step-front', raise: 0 },
    { rect: [10, 21, 34, 29], style: 'edge-rise', raise: 1 },
  ],
  posts: [11, 20, 30],
  interiorPiers: [[13, 7], [18, 5], [25, 6], [30, 5], [5, 12], [7, 17], [14, 12],
    [20, 12], [15, 22], [19, 23], [23, 25], [28, 26], [30, 25]],
};

export function buildBrassfanInn() { return buildStandaloneHouse(brassfan); }
export function buildAlderlampsInn() { return buildStandaloneHouse(alderlamps); }
export function buildSlatehookHouse() { return buildStandaloneHouse(slatehook); }
export function buildIvorybirchHouse() { return buildStandaloneHouse(ivorybirch); }
export function buildWillowspanHouse() { return buildStandaloneHouse(willowspan); }

export function buildHospitalityCourtyardOverlays() {
  return [buildBrassfanInn(), buildAlderlampsInn(), buildSlatehookHouse(), buildIvorybirchHouse(), buildWillowspanHouse()]
    .map(buildHearthsDoorSuccessor);
}
