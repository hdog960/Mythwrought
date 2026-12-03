import { buildHearthsDoorSuccessor } from '../builder-b-hearths/session08-door-successors.mjs';
import { buildStandaloneHouse, houseDoor, houseFixture, houseRoom } from './house-from-plan.mjs';

const timber = 'live:wood';
const stone = 'live:stone';
const table = 'pack4:059';
const bench = 'pack4:058';
const crate = 'pack4:057';
const lantern = 'pack4:035';
const bed = 'pack5:082';

function buildMediumDwelling(spec) {
  const { rooms, doors, furniture, roofWings, ...plan } = spec;
  return buildStandaloneHouse({
    ...plan, category: 'house', size: 'medium',
    roofAsset: timber, skin: ['desert', 'mountain'].includes(plan.biome) ? stone : timber,
    rooms: rooms.map(row => houseRoom(...row)),
    doors: doors.map(row => houseDoor(...row)),
    roofWings: roofWings.map(([rect, style, raise]) => ({ rect, style, raise })),
    fixtures: furniture.map(([x, z, room, asset]) =>
      houseFixture(x, z, room, asset, asset === bed ? 'wanderer-quilt' : undefined)),
  });
}

const sundrift = {
  biome: 'desert', index: 10, title: 'Sundrift Offset Court House', w: 39, d: 33,
  plan: 'A shaded entry leads past a study to a daylit household court and rear sitting room.',
  detail: 'Flat stone wings flank an open court and a tall rear dining gable.',
  roof: 'courtyard', courtRoofMassing: 'asymmetric-pavilions', courtyard: [16, 13, 23, 19],
  exteriorNotches: [[0, 0, 7, 6], [31, 24, 38, 32], [0, 25, 5, 32]],
  segments: [[2, 10, 36, 10], [24, 2, 24, 9], [13, 11, 13, 23], [25, 11, 25, 23],
    [2, 24, 30, 24], [18, 25, 18, 30]],
  entry: [14, 1, 'arrival'],
  doors: [[24, 6, 'arrival', 'study'], [18, 10, 'arrival', 'court'], [13, 15, 'court', 'kitchen'],
    [25, 18, 'court', 'bedroom-east'], [19, 24, 'court', 'dining'],
    [9, 24, 'kitchen', 'bedroom-west'], [18, 28, 'bedroom-west', 'dining']],
  rooms: [['arrival', 9, 2, 23, 9], ['study', 25, 2, 36, 9], ['court', 14, 11, 24, 23], ['kitchen', 2, 11, 12, 23],
    ['bedroom-east', 26, 11, 36, 23], ['bedroom-west', 7, 25, 17, 30], ['dining', 19, 25, 29, 30]],
  furniture: [[16, 5, 'arrival', bench], [29, 5, 'study', table], [15, 21, 'court', lantern], [7, 15, 'kitchen', table],
    [8, 20, 'kitchen', crate], [31, 17, 'bedroom-east', bed], [11, 27, 'bedroom-west', bed], [23, 27, 'dining', table]],
  windows: [[11, 1, 'north'], [20, 1, 'north'], [32, 1, 'north'], [1, 15, 'west'], [37, 15, 'east'],
    [10, 31, 'south'], [26, 31, 'south']],
  roofWings: [[[0, 0, 38, 9], 'step-front', 0], [[7, 24, 30, 32], 'long-gable', 1]],
  posts: [11, 21], interiorPiers: [[12, 4], [19, 7], [28, 7], [33, 5], [5, 13], [9, 17], [5, 21], [10, 22],
    [29, 13], [33, 16], [30, 20], [35, 21], [16, 12], [23, 21], [10, 29], [14, 28], [22, 29], [27, 27]],
};

const clayarch = {
  biome: 'desert', index: 11, title: 'Clayarch Dogleg Terrace House', w: 30, d: 39,
  plan: 'An off-center entrance feeds a long shaded hall with kitchen and pantry on one side and three sleeping rooms beyond.',
  detail: 'A stepped terrace follows a zigzag stone perimeter down into the sleeping wing.',
  roof: 'terrace',
  exteriorNotches: [[20, 0, 29, 7], [0, 16, 6, 23], [21, 30, 29, 38]],
  segments: [[12, 2, 12, 25], [2, 10, 11, 10], [13, 10, 28, 10], [13, 19, 28, 19],
    [2, 25, 28, 25], [11, 26, 11, 37], [12, 29, 28, 29]],
  entry: [8, 1, 'arrival'],
  doors: [[12, 5, 'arrival', 'study'], [8, 10, 'arrival', 'hall'], [12, 14, 'hall', 'kitchen'],
    [22, 19, 'kitchen', 'pantry'], [8, 25, 'hall', 'bedroom-west'], [12, 22, 'hall', 'pantry'],
    [18, 25, 'pantry', 'bedroom-east'], [11, 33, 'bedroom-west', 'bedroom-south'], [16, 29, 'bedroom-east', 'bedroom-south']],
  rooms: [['arrival', 2, 2, 11, 9], ['study', 13, 2, 18, 9], ['hall', 2, 11, 11, 24], ['kitchen', 13, 11, 27, 18],
    ['pantry', 13, 20, 27, 24], ['bedroom-west', 2, 26, 10, 36], ['bedroom-east', 12, 26, 27, 28],
    ['bedroom-south', 12, 30, 19, 36]],
  furniture: [[6, 4, 'arrival', bench], [15, 6, 'study', table], [9, 20, 'hall', lantern], [20, 15, 'kitchen', table],
    [24, 22, 'pantry', crate], [7, 28, 'bedroom-west', bed], [24, 26, 'bedroom-east', bed], [15, 33, 'bedroom-south', bed]],
  windows: [[5, 1, 'north'], [15, 1, 'north'], [1, 6, 'west'], [1, 14, 'west'], [28, 14, 'east'],
    [28, 22, 'east'], [1, 31, 'west'], [6, 37, 'south'], [16, 37, 'south']],
  roofWings: [[[0, 0, 19, 12], 'step-front', 1], [[13, 8, 29, 25], 'edge-rise', 0], [[0, 26, 20, 38], 'long-gable', 1]],
  posts: [5, 16], interiorPiers: [[4, 7], [10, 7], [16, 3], [7, 13], [10, 17], [10, 23], [17, 13], [24, 15],
    [16, 21], [21, 23], [4, 28], [5, 33], [14, 27], [21, 27], [15, 32], [17, 35]],
};

const gladesill = {
  biome: 'enchanted-forest', index: 12, title: 'Gladesill Cross Hall House', w: 43, d: 28,
  plan: 'A broad household cross hall joins a kitchen wing, an inset writing room and three separate sleeping chambers.',
  detail: 'An off-center front gable gives way to a wide butterfly roof and three short rear roof bays.',
  roof: 'butterfly', exteriorNotches: [[0, 0, 10, 5], [31, 0, 42, 8], [15, 22, 23, 27]],
  segments: [[2, 9, 40, 9], [26, 2, 26, 8], [13, 10, 13, 18], [29, 10, 29, 18], [2, 19, 40, 19],
    [32, 20, 32, 26]],
  entry: [16, 1, 'arrival'],
  doors: [[26, 5, 'arrival', 'writing'], [19, 9, 'arrival', 'cross-hall'], [13, 14, 'cross-hall', 'kitchen'],
    [29, 14, 'cross-hall', 'store'], [8, 19, 'kitchen', 'bedroom-west'], [27, 19, 'cross-hall', 'bedroom-middle'],
    [36, 19, 'store', 'bedroom-east'], [32, 23, 'bedroom-middle', 'bedroom-east']],
  rooms: [['arrival', 12, 2, 25, 8], ['writing', 27, 2, 29, 8], ['cross-hall', 14, 10, 28, 18],
    ['kitchen', 2, 10, 12, 18], ['store', 30, 10, 40, 18], ['bedroom-west', 2, 20, 13, 25],
    ['bedroom-middle', 25, 20, 31, 25], ['bedroom-east', 33, 20, 40, 25]],
  furniture: [[18, 5, 'arrival', bench], [28, 6, 'writing', table], [21, 15, 'cross-hall', table], [7, 12, 'kitchen', table],
    [35, 15, 'store', crate], [6, 22, 'bedroom-west', bed], [27, 22, 'bedroom-middle', bed], [37, 22, 'bedroom-east', bed]],
  windows: [[13, 1, 'north'], [22, 1, 'north'], [28, 1, 'north'], [1, 14, 'west'], [41, 15, 'east'],
    [9, 26, 'south'], [28, 26, 'south'], [39, 26, 'south']],
  roofWings: [[[11, 0, 30, 9], 'long-gable', 2], [[0, 19, 14, 27], 'double-hill', 1],
    [[24, 19, 42, 27], 'edge-rise', 2]],
  posts: [13, 24], interiorPiers: [[14, 5], [21, 4], [23, 7], [5, 14], [9, 16], [17, 12], [20, 12], [24, 13],
    [23, 17], [33, 12], [37, 13], [37, 17], [5, 21], [10, 23], [29, 23], [34, 22], [38, 24]],
};

const amberbough = {
  biome: 'enchanted-forest', index: 13, title: 'Amberbough Three Wing House', w: 36, d: 36,
  plan: 'An east entrance reaches a long hearth passage between private west rooms and a south kitchen and dining suite.',
  detail: 'Three staggered wings wrap a wooded west recess and a deep south garden notch.',
  roof: 'hip', exteriorNotches: [[0, 0, 12, 7], [0, 15, 7, 21], [22, 28, 35, 35]],
  segments: [[2, 11, 33, 11], [25, 2, 25, 10], [16, 12, 16, 25], [2, 23, 15, 23],
    [17, 21, 33, 21], [2, 27, 33, 27], [12, 28, 12, 34]],
  entry: [27, 1, 'arrival'],
  doors: [[25, 6, 'arrival', 'study'], [27, 11, 'arrival', 'hearth'], [16, 15, 'hearth', 'bedroom-north'],
    [16, 24, 'service', 'bedroom-west'], [27, 21, 'hearth', 'service'], [10, 23, 'bedroom-north', 'bedroom-west'],
    [7, 27, 'bedroom-west', 'bedroom-south'], [18, 27, 'service', 'dining'], [12, 31, 'bedroom-south', 'dining']],
  rooms: [['arrival', 26, 2, 33, 10], ['study', 14, 2, 24, 10], ['hearth', 17, 12, 33, 20],
    ['bedroom-north', 9, 12, 15, 22], ['bedroom-west', 2, 24, 15, 26], ['service', 17, 22, 33, 26],
    ['bedroom-south', 2, 28, 11, 33], ['dining', 13, 28, 20, 33]],
  furniture: [[29, 5, 'arrival', bench], [20, 5, 'study', table], [24, 15, 'hearth', table],
    [12, 17, 'bedroom-north', bed], [5, 24, 'bedroom-west', bed], [25, 24, 'service', table],
    [29, 24, 'service', crate], [8, 29, 'bedroom-south', bed], [17, 30, 'dining', table]],
  windows: [[16, 1, 'north'], [30, 1, 'north'], [34, 8, 'east'], [8, 18, 'west'], [34, 16, 'east'],
    [1, 25, 'west'], [5, 34, 'south'], [17, 34, 'south']],
  roofWings: [[[13, 0, 35, 11], 'long-gable', 1], [[8, 12, 35, 21], 'edge-rise', 1],
    [[0, 23, 21, 35], 'double-hill', 2]],
  posts: [17, 32], interiorPiers: [[16, 5], [22, 7], [28, 7], [31, 9], [12, 14], [12, 21], [20, 14],
    [26, 14], [31, 14], [21, 18], [29, 18], [10, 25], [20, 24], [29, 25], [5, 30], [9, 32], [15, 32]],
};

const basaltmere = {
  biome: 'mountain', index: 10, title: 'Basaltmere Split Hearth House', w: 31, d: 39,
  plan: 'A narrow protected entry leads to a long stone hearth, with sleeping rooms along one wall and a rear domestic workshop.',
  detail: 'Two rock recesses interrupt the west wall while a raised roof runs lengthwise above the hearth.',
  roof: 'steep', exteriorNotches: [[0, 0, 5, 7], [0, 18, 6, 25], [23, 29, 30, 38]],
  segments: [[2, 9, 28, 9], [19, 2, 19, 8], [13, 10, 13, 27], [2, 16, 12, 16],
    [14, 20, 28, 20], [2, 28, 28, 28], [11, 29, 11, 37]],
  entry: [12, 1, 'arrival'],
  doors: [[19, 5, 'arrival', 'study'], [11, 9, 'arrival', 'bedroom-north'], [23, 9, 'study', 'hearth'],
    [13, 13, 'hearth', 'bedroom-north'], [13, 18, 'hearth', 'bedroom-west'], [20, 20, 'hearth', 'kitchen'],
    [9, 28, 'bedroom-west', 'bedroom-south'], [17, 28, 'kitchen', 'workshop'], [11, 33, 'bedroom-south', 'workshop']],
  rooms: [['arrival', 7, 2, 18, 8], ['study', 20, 2, 28, 8], ['bedroom-north', 2, 10, 12, 15],
    ['hearth', 14, 10, 28, 19], ['bedroom-west', 8, 17, 12, 27], ['kitchen', 14, 21, 28, 27],
    ['bedroom-south', 2, 29, 10, 36], ['workshop', 12, 29, 21, 36]],
  furniture: [[10, 5, 'arrival', bench], [23, 5, 'study', table], [6, 12, 'bedroom-north', bed],
    [19, 15, 'hearth', table], [10, 21, 'bedroom-west', bed], [23, 24, 'kitchen', table],
    [5, 32, 'bedroom-south', bed], [16, 32, 'workshop', table], [19, 35, 'workshop', crate]],
  windows: [[9, 1, 'north'], [23, 1, 'north'], [1, 13, 'west'], [29, 14, 'east'], [7, 23, 'west'],
    [29, 23, 'east'], [1, 33, 'west'], [6, 37, 'south'], [18, 37, 'south']],
  roofWings: [[[6, 0, 30, 9], 'edge-rise', 1], [[13, 10, 30, 28], 'long-gable', 2], [[0, 29, 22, 38], 'double-hill', 1]],
  posts: [9, 23], interiorPiers: [[9, 4], [14, 6], [22, 6], [26, 4], [4, 12], [9, 13], [18, 12], [23, 13],
    [26, 17], [17, 17], [10, 19], [10, 25], [18, 24], [26, 24], [6, 30], [7, 35], [15, 34], [19, 31]],
};

const slateverge = {
  biome: 'mountain', index: 11, title: 'Slateverge Stepside House', w: 40, d: 35,
  plan: 'A broad front sitting room leads sideways into connected household wings around a paved open court.',
  detail: 'The windward terrace steps into a partly open court, with raised eaves on two rear bedrooms.',
  roof: 'courtyard', courtRoofMassing: 'ascending-terraces', courtyard: [17, 14, 22, 22],
  exteriorNotches: [[0, 26, 8, 34], [31, 0, 39, 9], [31, 27, 39, 34]],
  segments: [[2, 11, 37, 11], [21, 2, 21, 10], [13, 12, 13, 25], [25, 12, 25, 25],
    [9, 26, 37, 26], [19, 27, 19, 33]],
  entry: [11, 1, 'sitting'],
  doors: [[21, 6, 'sitting', 'reading'], [18, 11, 'sitting', 'court'], [28, 11, 'reading', 'kitchen'],
    [13, 18, 'court', 'workroom'], [25, 19, 'court', 'kitchen'], [12, 26, 'workroom', 'bedroom-west'],
    [22, 26, 'court', 'bedroom-east'], [19, 30, 'bedroom-west', 'bedroom-east']],
  rooms: [['sitting', 2, 2, 20, 10], ['reading', 22, 2, 29, 10], ['workroom', 2, 12, 12, 25],
    ['court', 14, 12, 24, 25], ['kitchen', 26, 12, 37, 25], ['bedroom-west', 10, 27, 18, 32],
    ['bedroom-east', 20, 27, 29, 32]],
  furniture: [[9, 6, 'sitting', table], [16, 8, 'sitting', bench], [26, 5, 'reading', table],
    [7, 16, 'workroom', table], [14, 19, 'court', lantern], [31, 16, 'kitchen', table],
    [34, 22, 'kitchen', crate], [13, 29, 'bedroom-west', bed], [25, 29, 'bedroom-east', bed]],
  windows: [[7, 1, 'north'], [16, 1, 'north'], [26, 1, 'north'], [1, 16, 'west'], [38, 17, 'east'],
    [1, 22, 'west'], [14, 33, 'south'], [25, 33, 'south']],
  roofWings: [[[0, 0, 30, 11], 'step-front', 1], [[0, 12, 13, 25], 'edge-rise', 0],
    [[9, 26, 30, 34], 'long-gable', 2]],
  posts: [7, 16, 25], interiorPiers: [[5, 5], [12, 5], [17, 5], [10, 8], [24, 7], [27, 8], [5, 14],
    [9, 18], [5, 22], [10, 23], [17, 13], [22, 24], [29, 14], [34, 17], [30, 20], [33, 24],
    [12, 31], [16, 29], [23, 30], [27, 31]],
};

const birchrime = {
  biome: 'snow', index: 12, title: 'Birchrime Long Snowbreak House', w: 28, d: 40,
  plan: 'Two warm entrance rooms lead into a lengthwise gallery, an east kitchen and three insulated rear sleeping rooms.',
  detail: 'A long roof follows the sheltered spine, with a west drift break and a narrow rear sleeping gable.',
  roof: 'steep', exteriorNotches: [[0, 0, 7, 5], [21, 15, 27, 23], [0, 29, 5, 39]],
  segments: [[2, 10, 25, 10], [18, 2, 18, 9], [12, 11, 12, 28], [13, 15, 20, 15], [13, 24, 25, 24],
    [2, 28, 25, 28], [15, 29, 15, 38], [16, 33, 25, 33]],
  entry: [12, 1, 'arrival'],
  doors: [[18, 6, 'arrival', 'mudroom'], [9, 10, 'arrival', 'gallery'], [22, 10, 'mudroom', 'kitchen'],
    [12, 13, 'gallery', 'kitchen'], [12, 19, 'gallery', 'store'], [12, 26, 'gallery', 'hearth'],
    [10, 28, 'gallery', 'bedroom-west'], [21, 28, 'hearth', 'bedroom-east'],
    [15, 35, 'bedroom-west', 'bedroom-south'], [21, 33, 'bedroom-east', 'bedroom-south']],
  rooms: [['arrival', 9, 2, 17, 9], ['mudroom', 19, 2, 25, 9], ['gallery', 2, 11, 11, 27], ['kitchen', 13, 11, 25, 14],
    ['store', 13, 16, 19, 23], ['hearth', 13, 25, 25, 27], ['bedroom-west', 7, 29, 14, 37],
    ['bedroom-east', 16, 29, 25, 32], ['bedroom-south', 16, 34, 25, 37]],
  furniture: [[13, 5, 'arrival', bench], [22, 5, 'mudroom', crate], [5, 16, 'gallery', lantern], [20, 12, 'kitchen', table],
    [16, 19, 'store', crate], [18, 26, 'hearth', table], [11, 32, 'bedroom-west', bed],
    [19, 30, 'bedroom-east', bed], [22, 35, 'bedroom-south', bed]],
  windows: [[10, 1, 'north'], [20, 1, 'north'], [1, 15, 'west'], [1, 24, 'west'], [20, 19, 'east'],
    [26, 26, 'east'], [10, 38, 'south'], [22, 38, 'south']],
  roofWings: [[[8, 0, 27, 10], 'double-hill', 2], [[0, 11, 12, 28], 'long-gable', 2],
    [[6, 29, 27, 39], 'edge-rise', 1]],
  posts: [10, 22], interiorPiers: [[11, 4], [15, 7], [22, 7], [6, 13], [9, 16], [7, 20], [6, 25],
    [16, 13], [23, 13], [16, 17], [18, 21], [21, 26], [9, 31], [13, 34], [18, 31], [23, 31], [20, 36], [24, 36]],
};

const stormwillow = {
  biome: 'snow', index: 13, title: 'Stormwillow West Wing House', w: 41, d: 31,
  plan: 'A narrow east-facing entry vestibule turns into a wide family gallery where kitchen and sleeping wings branch apart.',
  detail: 'The east vestibule roof meets a deep west wing and two independent rear gables.',
  roof: 'sawtooth', exteriorNotches: [[0, 0, 15, 6], [34, 0, 40, 4], [15, 24, 24, 30]],
  segments: [[2, 10, 38, 10], [23, 2, 23, 9], [13, 11, 13, 22], [26, 11, 26, 22],
    [2, 23, 38, 23], [32, 24, 32, 29]],
  entry: [27, 1, 'arrival'],
  doors: [[23, 6, 'arrival', 'coat-room'], [28, 10, 'arrival', 'kitchen'], [20, 10, 'coat-room', 'gallery'],
    [13, 15, 'gallery', 'living'], [26, 17, 'gallery', 'kitchen'], [7, 23, 'living', 'bedroom-west'],
    [28, 23, 'kitchen', 'bedroom-east'], [36, 23, 'kitchen', 'bedroom-outer'],
    [32, 26, 'bedroom-east', 'bedroom-outer']],
  rooms: [['arrival', 24, 2, 32, 9], ['coat-room', 17, 2, 22, 9], ['gallery', 14, 11, 25, 22],
    ['living', 2, 11, 12, 22], ['kitchen', 27, 11, 38, 22], ['bedroom-west', 2, 24, 13, 28],
    ['bedroom-east', 26, 24, 31, 28], ['bedroom-outer', 33, 24, 38, 28]],
  furniture: [[29, 6, 'arrival', bench], [20, 5, 'coat-room', crate], [20, 15, 'gallery', table],
    [7, 17, 'living', table], [30, 15, 'kitchen', table], [35, 20, 'kitchen', crate],
    [7, 26, 'bedroom-west', bed], [29, 25, 'bedroom-east', bed], [36, 26, 'bedroom-outer', bed]],
  windows: [[19, 1, 'north'], [30, 1, 'north'], [1, 14, 'west'], [39, 16, 'east'], [1, 20, 'west'],
    [8, 29, 'south'], [28, 29, 'south'], [36, 29, 'south']],
  roofWings: [[[16, 0, 33, 10], 'long-gable', 2], [[0, 7, 13, 30], 'long-gable', 1],
    [[25, 23, 40, 30], 'edge-rise', 2]],
  posts: [19, 30], interiorPiers: [[18, 7], [26, 5], [30, 8], [6, 12], [9, 15], [6, 20], [10, 19], [17, 13],
    [22, 12], [18, 19], [22, 21], [30, 13], [35, 13], [29, 19], [34, 17], [4, 26], [11, 26], [27, 26], [34, 25]],
};

const millreed = {
  biome: 'temperate', index: 11, title: 'Millreed Garden Passage House', w: 38, d: 36,
  plan: 'An off-center entrance opens to a long dining passage around a herb court, with family rooms on three sides.',
  detail: 'A long hipped roof surrounds a sunlit herb court, with a narrow gallery formed between two garden cutouts.',
  roof: 'courtyard', courtRoofMassing: 'hip-ring', courtyard: [16, 14, 22, 20],
  exteriorNotches: [[27, 0, 37, 7], [0, 17, 6, 22], [23, 28, 37, 35]],
  segments: [[2, 10, 35, 10], [19, 2, 19, 9], [13, 11, 13, 25], [25, 11, 25, 26],
    [2, 26, 35, 26], [12, 27, 12, 34]],
  entry: [14, 1, 'arrival'],
  doors: [[19, 6, 'arrival', 'study'], [18, 10, 'arrival', 'court'], [13, 17, 'court', 'dining'],
    [25, 18, 'court', 'bedroom-east'], [9, 26, 'dining', 'bedroom-west'],
    [17, 26, 'court', 'bedroom-south'], [12, 31, 'bedroom-west', 'bedroom-south']],
  rooms: [['arrival', 2, 2, 18, 9], ['study', 20, 2, 25, 9], ['court', 14, 11, 24, 25], ['dining', 8, 11, 12, 25],
    ['bedroom-east', 26, 11, 35, 25], ['bedroom-west', 2, 27, 11, 33], ['bedroom-south', 13, 27, 21, 33]],
  furniture: [[11, 6, 'arrival', bench], [22, 5, 'study', table], [15, 22, 'court', lantern],
    [10, 15, 'dining', table], [11, 21, 'dining', crate], [29, 15, 'bedroom-east', bed],
    [7, 29, 'bedroom-west', bed], [17, 30, 'bedroom-south', bed]],
  windows: [[6, 1, 'north'], [11, 1, 'north'], [23, 1, 'north'], [1, 6, 'west'], [7, 19, 'west'],
    [36, 16, 'east'], [36, 22, 'east'], [6, 34, 'south'], [18, 34, 'south']],
  roofWings: [[[0, 0, 26, 10], 'edge-rise', 1], [[25, 8, 37, 27], 'long-gable', 1],
    [[0, 27, 22, 35], 'double-hill', 2]],
  posts: [6, 23], interiorPiers: [[5, 5], [9, 7], [15, 4], [16, 8], [22, 7], [5, 14], [9, 13], [10, 19],
    [6, 24], [17, 12], [21, 12], [22, 23], [29, 12], [33, 13], [30, 19], [33, 23], [5, 30], [9, 31], [15, 32], [19, 29]],
};

export function buildSundriftHouse() { return buildMediumDwelling(sundrift); }
export function buildClayarchHouse() { return buildMediumDwelling(clayarch); }
export function buildGladesillHouse() { return buildMediumDwelling(gladesill); }
export function buildAmberboughHouse() { return buildMediumDwelling(amberbough); }
export function buildBasaltmereHouse() { return buildMediumDwelling(basaltmere); }
export function buildSlatevergeHouse() { return buildMediumDwelling(slateverge); }
export function buildBirchrimeHouse() { return buildMediumDwelling(birchrime); }
export function buildStormwillowHouse() { return buildMediumDwelling(stormwillow); }
export function buildMillreedHouse() { return buildMediumDwelling(millreed); }

export function buildMediumDwellingOverlays() {
  return [sundrift, clayarch, gladesill, amberbough, basaltmere, slateverge, birchrime, stormwillow, millreed]
    .map(buildMediumDwelling).map(buildHearthsDoorSuccessor);
}
