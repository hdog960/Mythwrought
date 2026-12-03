import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseRoom as room, houseDoor as door, houseFixture as fixture } from './house-from-plan.mjs';

const stone = 'live:stone';
const timber = 'live:wood';
const table = 'pack4:059';
const bench = 'pack4:058';
const barrel = 'pack4:056';
const crate = 'pack4:057';
const lamp = 'pack4:035';
const bed = (x, z, roomId) => fixture(x, z, roomId, 'pack5:082', 'wanderer-quilt');
const counter = (x, z, roomId) => fixture(x, z, roomId, 'pack5:086', 'ledger-service');

const hawthorn = {
  category: 'inn', biome: 'enchanted-forest', size: 'small', index: 5,
  title: 'Hawthorn Lantern Flyway Inn', w: 34, d: 28,
  plan: 'An offset lantern hall links the guest wing to a dining room and a small west pantry.',
  detail: 'The arrival roof spans a recessed tree bay. Two low guest roofs line the rear garden edge.',
  roof: 'sawtooth', skin: timber, roofAsset: timber,
  exteriorNotches: [[17, 0, 24, 7], [0, 12, 6, 18], [25, 22, 33, 27]],
  segments: [[2, 9, 32, 9], [15, 10, 15, 19], [23, 10, 23, 19],
    [2, 20, 32, 20], [13, 21, 13, 25]],
  entry: [11, 1, 'reception'],
  doors: [door(11, 9, 'reception', 'dining'), door(27, 9, 'reception', 'guest-gallery'),
    door(15, 15, 'dining', 'pantry'), door(23, 15, 'pantry', 'guest-gallery'),
    door(10, 20, 'dining', 'west-guest'), door(19, 20, 'pantry', 'east-guest'),
    door(13, 23, 'west-guest', 'east-guest')],
  rooms: [
    room('reception', 2, 2, 31, 8), room('dining', 8, 10, 14, 19), room('pantry', 16, 10, 22, 19),
    room('guest-gallery', 24, 10, 31, 19), room('west-guest', 2, 21, 12, 25),
    room('east-guest', 14, 21, 24, 25),
  ],
  windows: [[6, 1, 'north'], [14, 1, 'north'], [28, 1, 'north'], [1, 5, 'west'], [16, 4, 'east'],
    [25, 4, 'west'], [7, 16, 'west'], [32, 12, 'east'], [24, 24, 'east'], [8, 26, 'south'], [19, 26, 'south']],
  fixtures: [counter(10, 5, 'reception'), fixture(28, 5, 'reception', bench),
    fixture(11, 14, 'dining', table), fixture(18, 13, 'pantry', barrel), fixture(28, 13, 'guest-gallery', lamp),
    bed(6, 23, 'west-guest'), bed(19, 23, 'east-guest')],
  roofWings: [{ rect: [0, 0, 16, 9], style: 'step-front', raise: 2 },
    { rect: [25, 0, 33, 21], style: 'long-gable', raise: 1 }, { rect: [0, 21, 24, 27], style: 'edge-rise', raise: 1 }],
  posts: [5, 14, 28],
  interiorPiers: [[5, 5], [13, 6], [28, 7], [10, 16], [17, 16], [21, 16], [27, 16], [10, 23], [16, 24], [21, 24]],
};

const quarrystone = {
  category: 'inn', biome: 'mountain', size: 'medium', index: 2,
  title: 'Quarrystone Terrace Inn', w: 38, d: 32,
  plan: 'The entrance porch leads to a stone common room, an east kitchen and three guest rooms around a sheltered corridor.',
  detail: 'Deep opposing cuts clear the bedrock shoulders. An elevated central roof shelters a narrow rear guest porch.',
  roof: 'terrace', skin: stone, roofAsset: timber,
  exteriorNotches: [[0, 0, 9, 7], [29, 12, 37, 22], [0, 24, 11, 31]],
  segments: [[20, 2, 20, 9], [2, 10, 36, 10], [13, 11, 13, 22], [24, 11, 24, 22],
    [12, 23, 36, 23], [21, 24, 21, 29], [28, 24, 28, 29]],
  entry: [15, 1, 'porch'],
  doors: [door(20, 5, 'porch', 'east-parlor'), door(16, 10, 'porch', 'common-room'),
    door(26, 10, 'east-parlor', 'kitchen'), door(13, 16, 'common-room', 'west-store'),
    door(24, 16, 'common-room', 'kitchen'), door(17, 23, 'common-room', 'west-guest'),
    door(26, 23, 'kitchen', 'middle-guest'), door(21, 27, 'west-guest', 'middle-guest'),
    door(28, 27, 'middle-guest', 'east-guest')],
  rooms: [
    room('porch', 11, 2, 19, 9), room('east-parlor', 21, 2, 35, 9), room('common-room', 14, 11, 23, 22),
    room('west-store', 2, 11, 12, 22), room('kitchen', 25, 11, 35, 22), room('west-guest', 13, 24, 20, 29),
    room('middle-guest', 22, 24, 27, 29), room('east-guest', 29, 24, 35, 29),
  ],
  windows: [[11, 1, 'north'], [18, 1, 'north'], [25, 1, 'north'], [33, 1, 'north'], [1, 14, 'west'],
    [1, 21, 'west'], [28, 16, 'east'], [36, 7, 'east'], [12, 27, 'west'],
    [17, 30, 'south'], [24, 30, 'south'], [33, 30, 'south']],
  fixtures: [counter(14, 5, 'porch'), fixture(27, 5, 'east-parlor', table),
    fixture(17, 17, 'common-room', table), fixture(20, 19, 'common-room', bench),
    fixture(8, 16, 'west-store', crate), fixture(26, 18, 'kitchen', table),
    bed(16, 26, 'west-guest'), bed(24, 26, 'middle-guest'), bed(32, 26, 'east-guest')],
  roofWings: [{ rect: [10, 0, 37, 10], style: 'long-gable', raise: 1 },
    { rect: [12, 11, 28, 23], style: 'edge-rise', raise: 2 }, { rect: [12, 24, 37, 31], style: 'step-front', raise: 1 }],
  posts: [11, 25, 33],
  interiorPiers: [[13, 7], [18, 7], [23, 6], [30, 6], [33, 8], [5, 13], [9, 14], [6, 19], [10, 20],
    [17, 13], [20, 15], [20, 21], [26, 14], [26, 20], [15, 28], [19, 26], [24, 28], [30, 27], [34, 27]],
};

const meltglass = {
  category: 'inn', biome: 'snow', size: 'medium', index: 5,
  title: 'Meltglass Longhall Inn', w: 39, d: 33,
  plan: 'A heated reception opens into a long supper hall. Three guest rooms occupy a separate rear gable beyond the kitchen store.',
  detail: 'Recessed north and east walls create a layered winter entry and a snow break beside the supper hall.',
  roof: 'steep', skin: timber, roofAsset: timber,
  exteriorNotches: [[0, 0, 11, 5], [28, 8, 38, 19], [0, 22, 9, 32]],
  segments: [[25, 2, 25, 7], [2, 10, 27, 10], [11, 11, 11, 21], [22, 11, 22, 22],
    [10, 23, 37, 23], [18, 24, 18, 30], [27, 24, 27, 30]],
  entry: [18, 1, 'reception'],
  doors: [door(25, 5, 'reception', 'warming-room'), door(17, 10, 'reception', 'supper-hall'),
    door(11, 15, 'supper-hall', 'linen-store'), door(22, 16, 'supper-hall', 'kitchen'),
    door(15, 23, 'supper-hall', 'west-guest'), door(24, 23, 'kitchen', 'middle-guest'),
    door(18, 27, 'west-guest', 'middle-guest'), door(27, 27, 'middle-guest', 'east-guest')],
  rooms: [
    room('reception', 13, 2, 24, 9), room('warming-room', 26, 2, 36, 7), room('supper-hall', 12, 11, 21, 22),
    room('linen-store', 2, 11, 10, 21), room('kitchen', 23, 11, 36, 22),
    room('west-guest', 11, 24, 17, 30), room('middle-guest', 19, 24, 26, 30),
    room('east-guest', 28, 24, 36, 30),
  ],
  windows: [[14, 1, 'north'], [22, 1, 'north'], [28, 1, 'north'], [34, 1, 'north'], [1, 13, 'west'],
    [1, 19, 'west'], [27, 14, 'east'], [27, 17, 'east'], [37, 5, 'east'], [37, 26, 'east'],
    [14, 31, 'south'], [23, 31, 'south'], [32, 31, 'south']],
  fixtures: [counter(17, 5, 'reception'), fixture(31, 5, 'warming-room', bench),
    fixture(16, 16, 'supper-hall', table), fixture(19, 18, 'supper-hall', table),
    fixture(7, 14, 'linen-store', crate), fixture(25, 15, 'kitchen', table),
    bed(15, 26, 'west-guest'), bed(23, 26, 'middle-guest'), bed(32, 26, 'east-guest')],
  roofWings: [{ rect: [12, 0, 38, 9], style: 'edge-rise', raise: 1 },
    { rect: [0, 11, 22, 23], style: 'long-gable', raise: 2 }, { rect: [10, 24, 38, 32], style: 'double-hill', raise: 1 }],
  posts: [13, 23, 35],
  interiorPiers: [[14, 7], [21, 5], [27, 5], [34, 6], [5, 13], [7, 18], [9, 15], [14, 14], [18, 14],
    [16, 20], [24, 13], [24, 20], [30, 21], [34, 21], [12, 27], [16, 29], [21, 27], [25, 29], [34, 27]],
};

const spinnerbrook = {
  category: 'inn', biome: 'temperate', size: 'medium', index: 4,
  title: 'Spinnerbrook Walled Garden Inn', w: 40, d: 31,
  plan: 'A broad front desk feeds a centrally placed dining court, kitchen, and three separate rear guest rooms.',
  detail: 'The southern room wing bridges two garden recesses under a raised rear gable.',
  roof: 'courtyard', skin: timber, roofAsset: timber,
  exteriorNotches: [[0, 8, 8, 20], [31, 0, 39, 10], [30, 23, 39, 30]],
  courtyard: [16, 14, 22, 18],
  segments: [[21, 2, 21, 9], [9, 10, 30, 10], [13, 11, 13, 21], [25, 11, 25, 21],
    [2, 22, 38, 22], [11, 23, 11, 28], [20, 23, 20, 28]],
  entry: [14, 1, 'front-desk'],
  doors: [door(21, 6, 'front-desk', 'sitting-room'), door(17, 10, 'front-desk', 'dining-court'),
    door(28, 10, 'sitting-room', 'kitchen'), door(13, 16, 'dining-court', 'west-pantry'),
    door(25, 16, 'dining-court', 'kitchen'), door(10, 22, 'west-pantry', 'west-guest'),
    door(16, 22, 'dining-court', 'middle-guest'), door(23, 22, 'dining-court', 'east-guest'),
    door(11, 26, 'west-guest', 'middle-guest'), door(20, 26, 'middle-guest', 'east-guest')],
  rooms: [
    room('front-desk', 2, 2, 20, 9), room('sitting-room', 22, 2, 29, 9),
    room('dining-court', 14, 11, 24, 21), room('west-pantry', 2, 11, 12, 21),
    room('kitchen', 26, 11, 37, 21), room('west-guest', 2, 23, 10, 28),
    room('middle-guest', 12, 23, 19, 28), room('east-guest', 21, 23, 29, 28),
  ],
  windows: [[5, 1, 'north'], [10, 1, 'north'], [19, 1, 'north'], [26, 1, 'north'],
    [1, 5, 'west'], [9, 15, 'west'], [38, 15, 'east'], [38, 20, 'east'],
    [5, 29, 'south'], [15, 29, 'south'], [24, 29, 'south']],
  fixtures: [counter(15, 5, 'front-desk'), fixture(26, 5, 'sitting-room', bench),
    fixture(15, 17, 'dining-court', lamp), fixture(23, 17, 'dining-court', table),
    fixture(11, 13, 'west-pantry', barrel), fixture(32, 15, 'kitchen', table),
    bed(5, 25, 'west-guest'), bed(15, 26, 'middle-guest'), bed(25, 26, 'east-guest')],
  roofWings: [{ rect: [0, 0, 30, 10], style: 'long-gable', raise: 1 },
    { rect: [26, 11, 39, 22], style: 'step-front', raise: 1 }, { rect: [0, 23, 29, 30], style: 'edge-rise', raise: 2 }],
  posts: [5, 20, 28],
  interiorPiers: [[5, 4], [9, 5], [13, 7], [18, 5], [24, 6], [28, 7], [11, 17],
    [16, 12], [21, 12], [19, 20], [28, 14], [33, 13], [34, 18], [29, 20],
    [7, 26], [13, 25], [18, 25], [23, 25], [27, 26]],
};

const saffroncup = {
  category: 'tavern', biome: 'desert', size: 'medium', index: 1,
  title: 'Saffroncup Shade Tavern', w: 36, d: 32,
  plan: 'An arrival arcade leads to a shaded taproom around an open well court, with a separate kitchen, storeroom and rear supper hall.',
  detail: 'Low stone roofs flank the well court, with a raised roof covering the rear tables.',
  roof: 'courtyard', skin: stone, roofAsset: timber,
  exteriorNotches: [[0, 0, 8, 5], [28, 0, 35, 11], [0, 20, 9, 31]],
  courtyard: [15, 14, 21, 19],
  segments: [[18, 2, 18, 9], [2, 10, 27, 10], [11, 11, 11, 20], [24, 11, 24, 23],
    [10, 24, 34, 24], [21, 25, 21, 29]],
  entry: [13, 1, 'arrival'],
  doors: [door(18, 5, 'arrival', 'quiet-tables'), door(16, 10, 'arrival', 'taproom'),
    door(22, 10, 'quiet-tables', 'taproom'), door(11, 15, 'taproom', 'storeroom'),
    door(24, 17, 'taproom', 'kitchen'), door(15, 24, 'taproom', 'supper-hall'),
    door(28, 24, 'kitchen', 'service-room'), door(21, 27, 'supper-hall', 'service-room')],
  rooms: [
    room('arrival', 10, 2, 17, 9), room('quiet-tables', 19, 2, 26, 9), room('taproom', 12, 11, 23, 23),
    room('storeroom', 2, 11, 10, 19), room('kitchen', 25, 11, 33, 23),
    room('supper-hall', 11, 25, 20, 29), room('service-room', 22, 25, 33, 29),
  ],
  windows: [[10, 1, 'north'], [16, 1, 'north'], [24, 1, 'north'], [27, 7, 'east'],
    [1, 13, 'west'], [1, 17, 'west'], [34, 16, 'east'], [34, 21, 'east'],
    [10, 27, 'west'], [15, 30, 'south'], [25, 30, 'south'], [31, 30, 'south']],
  fixtures: [fixture(14, 5, 'arrival', bench), fixture(22, 5, 'quiet-tables', table),
    counter(13, 16, 'taproom'), fixture(22, 17, 'taproom', table), fixture(14, 18, 'taproom', lamp),
    fixture(6, 14, 'storeroom', barrel), fixture(29, 16, 'kitchen', table),
    fixture(14, 27, 'supper-hall', table), fixture(17, 27, 'supper-hall', table),
    fixture(27, 27, 'service-room', barrel)],
  roofWings: [{ rect: [9, 0, 27, 10], style: 'step-front', raise: 1 },
    { rect: [0, 11, 11, 19], style: 'long-gable', raise: 2 }, { rect: [10, 25, 35, 31], style: 'edge-rise', raise: 2 }],
  posts: [10, 20, 25],
  interiorPiers: [[11, 7], [15, 7], [22, 7], [25, 6], [4, 13], [7, 17], [13, 12], [20, 12],
    [14, 21], [20, 21], [26, 13], [29, 14], [31, 18], [28, 21], [12, 27], [18, 28], [24, 27], [30, 27]],
};

const clovercask = {
  category: 'tavern', biome: 'temperate', size: 'large', index: 2,
  title: 'Clovercask Fairground Tavern', w: 43, d: 36,
  plan: 'Two public approaches through the lobby serve a great taproom and open dining garden. Stores and three private rooms occupy the rear wings.',
  detail: 'Wide west and north-east cuts give the timber hall an offset frontage. Stepped gables shelter the corner service rooms.',
  roof: 'butterfly', skin: timber, roofAsset: timber,
  exteriorNotches: [[0, 0, 9, 8], [29, 0, 42, 9], [0, 24, 12, 35]],
  courtyard: [16, 15, 24, 20],
  segments: [[21, 2, 21, 10], [2, 11, 41, 11], [12, 12, 12, 23], [29, 12, 29, 23],
    [13, 24, 41, 24], [22, 25, 22, 33], [32, 25, 32, 33]],
  entry: [16, 1, 'lobby'],
  doors: [door(21, 6, 'lobby', 'side-parlor'), door(17, 11, 'lobby', 'taproom'),
    door(26, 11, 'side-parlor', 'taproom'), door(12, 17, 'taproom', 'stores'),
    door(29, 17, 'taproom', 'kitchen'), door(17, 24, 'taproom', 'west-private'),
    door(25, 24, 'taproom', 'supper-room'), door(36, 24, 'kitchen', 'east-private'),
    door(22, 29, 'west-private', 'supper-room'), door(32, 29, 'supper-room', 'east-private')],
  rooms: [
    room('lobby', 11, 2, 20, 10), room('side-parlor', 22, 2, 28, 10), room('taproom', 13, 12, 28, 23),
    room('stores', 2, 12, 11, 23), room('kitchen', 30, 12, 40, 23), room('west-private', 14, 25, 21, 33),
    room('supper-room', 23, 25, 31, 33), room('east-private', 33, 25, 40, 33),
  ],
  windows: [[12, 1, 'north'], [19, 1, 'north'], [24, 1, 'north'], [27, 1, 'north'],
    [1, 15, 'west'], [1, 20, 'west'], [28, 6, 'east'], [41, 15, 'east'], [41, 21, 'east'],
    [13, 28, 'west'], [17, 34, 'south'], [27, 34, 'south'], [37, 34, 'south']],
  fixtures: [counter(16, 5, 'lobby'), fixture(25, 5, 'side-parlor', table),
    counter(14, 17, 'taproom'), fixture(27, 16, 'taproom', table), fixture(25, 18, 'taproom', table),
    fixture(7, 17, 'stores', barrel), fixture(35, 16, 'kitchen', table), fixture(38, 19, 'kitchen', crate),
    fixture(17, 28, 'west-private', table), fixture(25, 28, 'supper-room', table), fixture(28, 30, 'supper-room', bench),
    fixture(36, 28, 'east-private', table)],
  roofWings: [{ rect: [10, 0, 28, 11], style: 'long-gable', raise: 2 },
    { rect: [0, 12, 12, 23], style: 'step-front', raise: 1 },
    { rect: [30, 12, 42, 24], style: 'edge-rise', raise: 1 },
    { rect: [13, 25, 42, 35], style: 'double-hill', raise: 2 }],
  posts: [12, 22, 27],
  interiorPiers: [[12, 6], [16, 8], [19, 7], [24, 7], [26, 8], [5, 14], [8, 15], [5, 20], [8, 22],
    [16, 13], [21, 13], [25, 13], [15, 21], [19, 22], [24, 22], [26, 19], [33, 14], [37, 14],
    [34, 19], [38, 21], [15, 29], [20, 30], [25, 27], [30, 27], [26, 32], [36, 31], [38, 27]],
};

export function buildHawthornInn() { return buildStandaloneHouse(hawthorn); }
export function buildQuarrystoneInn() { return buildStandaloneHouse(quarrystone); }
export function buildMeltglassInn() { return buildStandaloneHouse(meltglass); }
export function buildSpinnerbrookInn() { return buildStandaloneHouse(spinnerbrook); }
export function buildSaffroncupTavern() { return buildStandaloneHouse(saffroncup); }
export function buildClovercaskTavern() { return buildStandaloneHouse(clovercask); }

export function buildInnTavernOverlays() {
  return [hawthorn, quarrystone, meltglass, spinnerbrook, saffroncup, clovercask]
    .map(plan => buildHearthsDoorSuccessor(buildStandaloneHouse(plan)));
}
