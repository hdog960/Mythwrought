import { buildTradePlan } from './workshops-and-markets.mjs';

const seat = 'pack4:058';
const table = 'pack4:059';
const stock = 'pack4:057';
const altar = 'pack1:002';

export function buildLargeTemple(spec) {
  const { width, depth, entryX, rooms, links, ...plan } = spec;
  const blueprint = buildTradePlan({
    ...plan, category: 'temple', size: 'large', extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, use, bounds, target]) => [name, [use], bounds, target]),
    links: [['exterior', 'public-circulation', 'paired entrance doors'], ...links],
  });
  if (plan.courtyard) blueprint.roof.form = 'An open ceremonial court with covered altar and service wings';
  return blueprint;
}

const sunlintel = {
  title: 'Sunlintel Temple of the Procession', biome: 'desert', variation: 3, width: 50, depth: 42, entryX: 17,
  parts: [[7, 1, 29, 14], [12, 11, 36, 29], [1, 15, 16, 34], [32, 18, 48, 35], [13, 27, 34, 40]],
  partitions: [['z', 14, 12, 29, [17, 18, 23, 24]], ['x', 14, 15, 29, [21, 22, 25, 26]],
    ['x', 34, 18, 29, [21, 22, 26, 27]], ['z', 29, 13, 34, [19, 20, 26, 27]], ['z', 27, 1, 13, [8, 9]]],
  posts: [[11, 5], [16, 7], [21, 6], [25, 6], [14, 10], [19, 11], [26, 11],
    [17, 16], [20, 17], [25, 16], [30, 16], [32, 21], [31, 26], [25, 27], [19, 26], [17, 23],
    [5, 18], [10, 18], [7, 22], [10, 24], [5, 25], [5, 30], [10, 31],
    [38, 21], [43, 21], [45, 24], [40, 25], [37, 29], [42, 30], [45, 32],
    [17, 33], [22, 32], [27, 33], [31, 34], [18, 37], [24, 37], [30, 37]],
  fixtures: [[12, 7, 'north register table', table], [21, 8, 'pilgrim seat', seat], [25, 10, 'entrance seat', seat],
    [17, 21, 'court seat', seat], [28, 24, 'open court offerings table', table], [32, 25, 'court-side seat', seat],
    [6, 20, 'votive preparation table', table], [10, 23, 'votive supplies', stock], [8, 30, 'western record chest', stock],
    [39, 22, 'pilgrim rest bench', seat], [45, 26, 'blessing table', table], [42, 32, 'assembly chest', stock],
    [24, 36, 'procession altar', altar], [19, 34, 'ceremony seat', seat], [28, 36, 'altar vessels table', table]],
  decor: [[10, 4], [21, 10], [25, 9], [16, 18], [22, 21], [24, 23], [31, 23], [5, 23], [11, 31],
    [37, 22], [43, 25], [39, 32], [20, 35], [25, 37]],
  rooms: [['Broad north procession porch', 'public-circulation', [8, 2, 28, 13], [19, 9]],
    ['Open noon procession court', 'ceremonial-space', [15, 15, 33, 28], [24, 24]],
    ['West votive preparation wing', 'votive-preparation', [2, 16, 13, 26], [8, 23]],
    ['West written registry', 'records', [2, 28, 13, 33], [8, 31]],
    ['East shaded pilgrims hall', 'reading', [35, 19, 47, 34], [41, 26]],
    ['Deep south processional altar', 'altar', [14, 30, 33, 39], [24, 34]]],
  links: [['public-circulation', 'ceremonial-space', 'two paired courtyard approaches'], ['ceremonial-space', 'votive-preparation', 'west arcaded openings'],
    ['votive-preparation', 'records', 'rear registry doors'], ['ceremonial-space', 'reading', 'east shaded passages'],
    ['ceremonial-space', 'altar', 'two south altar aisles']],
  courtyard: [20, 19, 29, 23],
  ridges: [[7, 1, 29, 14, 'z', 2, 3], [1, 15, 14, 34, 'x', 2, 3], [34, 18, 48, 35, 'x', 2, 3], [13, 29, 34, 40, 'x', 2, 3]],
  signature: 'A broad porch opens into a sunlit court, with a west registry, east rest hall and two parallel approaches to the deep south altar.',
};

const birchvotive = {
  title: 'Birchvotive Lantern Cloister', biome: 'enchanted-forest', variation: 3, width: 49, depth: 42, entryX: 31,
  parts: [[24, 1, 45, 15], [13, 10, 36, 30], [1, 14, 17, 31], [32, 19, 47, 34], [12, 27, 35, 40]],
  partitions: [['x', 27, 10, 15, [12, 13]], ['x', 15, 14, 30, [19, 20, 25, 26]],
    ['x', 34, 19, 30, [23, 24]], ['z', 29, 12, 35, [21, 22, 27, 28]], ['x', 24, 30, 40, [34, 35]]],
  posts: [[28, 5], [33, 6], [38, 6], [42, 8], [32, 10], [37, 12], [42, 12],
    [18, 13], [22, 14], [25, 16], [29, 15], [31, 18], [21, 19], [20, 25], [26, 26], [30, 24], [32, 28],
    [4, 18], [9, 18], [12, 19], [6, 23], [10, 24], [7, 27], [12, 28], [37, 22], [41, 23], [44, 24],
    [39, 26], [43, 28], [37, 30], [43, 32], [16, 33], [20, 34], [16, 37], [21, 37], [28, 33], [32, 34], [30, 37]],
  fixtures: [[30, 5, 'pilgrim registry table', table], [39, 9, 'entrance bench', seat], [34, 9, 'entry seat', seat],
    [18, 17, 'court readers bench', seat], [20, 22, 'cloister seat', seat], [29, 23, 'lantern seat', seat],
    [7, 19, 'votive table', table], [9, 27, 'votive cabinet', stock], [40, 24, 'forest text table', table],
    [42, 31, 'written register chest', stock], [20, 36, 'birch altar', altar], [17, 35, 'altar bench', seat],
    [28, 34, 'altar preparation table', table], [32, 37, 'sealed vessels chest', stock]],
  decor: [[26, 4], [37, 8], [18, 16], [23, 20], [27, 22], [31, 25], [5, 22], [10, 28], [38, 23], [44, 29], [17, 37], [33, 36]],
  rooms: [['Northeast forest pilgrim entry', 'public-circulation', [28, 2, 44, 14], [32, 8]],
    ['Cloister lantern court', 'ceremonial-space', [16, 14, 33, 28], [26, 23]],
    ['West votive gifts hall', 'votive-preparation', [2, 15, 14, 30], [8, 24]],
    ['East text and chanting hall', 'reading', [35, 20, 46, 33], [41, 26]],
    ['Southwest birch altar hall', 'altar', [13, 30, 23, 39], [19, 36]],
    ['Southeast vessel storage', 'records', [25, 30, 34, 39], [30, 35]]],
  links: [['public-circulation', 'ceremonial-space', 'offset cloister entrance'], ['ceremonial-space', 'votive-preparation', 'two west vestibules'],
    ['ceremonial-space', 'reading', 'east chant hall doors'], ['ceremonial-space', 'altar', 'southwest altar passage'],
    ['ceremonial-space', 'records', 'southeast records passage'], ['altar', 'records', 'side vessels opening']],
  courtyard: [22, 19, 28, 23],
  ridges: [[24, 1, 45, 15, 'x', 2, 3], [1, 14, 15, 31, 'z', 2, 3], [34, 19, 47, 34, 'z', 2, 3],
    [12, 29, 24, 40, 'x', 2, 3], [25, 29, 35, 40, 'z', 2, 2]],
  signature: 'A staggered northeast entrance joins a small lantern court and a split altar wing with a physically separate vessel room.',
};

const rootcrown = {
  title: 'Rootcrown Hall of Branches', biome: 'enchanted-forest', variation: 4, width: 42, depth: 48, entryX: 9,
  parts: [[3, 1, 21, 15], [10, 11, 27, 35], [1, 19, 13, 33], [24, 17, 40, 34], [12, 31, 31, 46]],
  partitions: [['z', 14, 10, 21, [14, 15]], ['x', 12, 19, 33, [23, 24]],
    ['x', 25, 17, 34, [22, 23, 29, 30]], ['z', 35, 12, 31, [19, 20]], ['z', 38, 12, 31, [17, 18, 24, 25]]],
  posts: [[6, 5], [10, 6], [15, 6], [18, 8], [12, 11], [17, 12],
    [14, 17], [18, 18], [22, 18], [15, 22], [20, 23], [22, 25], [16, 27], [22, 29], [19, 31],
    [5, 22], [9, 23], [5, 27], [8, 28], [7, 31], [29, 20], [33, 20], [38, 21], [29, 25], [34, 25],
    [36, 28], [30, 31], [36, 31], [16, 33], [23, 33], [28, 34],
    [16, 41], [21, 41], [26, 41], [17, 44], [23, 44], [28, 43]],
  fixtures: [[8, 7, 'north records desk', table], [15, 8, 'entry bench', seat], [17, 11, 'visitor seat', seat], [15, 19, 'nave bench', seat],
    [19, 21, 'ceremony bench', seat], [22, 27, 'reading seat', seat], [16, 30, 'nave bench', seat],
    [7, 24, 'leaf offerings table', table], [8, 30, 'votive supplies', stock], [29, 22, 'chanting table', table],
    [35, 26, 'chanting seat', seat], [34, 30, 'lectern-side text chest', stock],
    [15, 37, 'anteroom seat', seat], [25, 36, 'ceremony arrangements', table],
    [22, 43, 'crown altar', altar], [17, 42, 'altar bench', seat], [28, 44, 'altar service chest', stock]],
  decor: [[5, 4], [17, 9], [13, 16], [19, 19], [18, 24], [22, 28], [6, 26], [11, 29], [27, 21], [34, 23], [32, 29],
    [14, 33], [20, 37], [18, 41], [25, 43]],
  rooms: [['Long northwest reception', 'public-circulation', [4, 2, 20, 13], [10, 9]],
    ['Lengthwise covered root nave', 'ceremonial-space', [13, 15, 24, 34], [19, 25]],
    ['West preparations bay', 'votive-preparation', [2, 20, 11, 32], [8, 25]],
    ['East high chanting gallery', 'reading', [26, 18, 39, 33], [32, 26]],
    ['Narrow altar anteroom', 'offerings', [13, 36, 30, 37], [22, 36]],
    ['Deep enclosed crown altar', 'altar', [13, 39, 30, 45], [23, 42]]],
  links: [['public-circulation', 'ceremonial-space', 'offset nave entry'], ['ceremonial-space', 'votive-preparation', 'west gift passage'],
    ['ceremonial-space', 'reading', 'two east gallery approaches'], ['ceremonial-space', 'offerings', 'south threshold'],
    ['offerings', 'altar', 'two separate cella doors']],
  ridges: [[3, 1, 21, 15, 'x', 2, 3], [11, 14, 26, 35, 'x', 2, 3], [1, 19, 12, 33, 'z', 2, 2],
    [25, 17, 40, 34, 'z', 2, 3], [12, 35, 31, 46, 'x', 2, 3]],
  signature: 'An extended enclosed nave splits into votive and chanting branches and continues through paired thresholds to a deep southern altar.',
};

const granitelamp = {
  title: 'Granitelamp Pass Cloister', biome: 'mountain', variation: 2, width: 51, depth: 40, entryX: 23,
  parts: [[16, 1, 33, 15], [8, 12, 39, 27], [1, 15, 13, 33], [34, 16, 49, 32], [13, 24, 35, 38]],
  partitions: [['z', 14, 16, 33, [23, 24]], ['x', 12, 15, 27, [19, 20]],
    ['x', 36, 16, 27, [20, 21, 24, 25]], ['z', 27, 13, 35, [19, 20, 28, 29]], ['x', 26, 28, 38, [31, 32]]],
  posts: [[19, 5], [24, 6], [28, 5], [22, 10], [27, 11], [30, 9], [15, 16], [20, 16], [26, 17],
    [31, 16], [33, 20], [16, 21], [20, 24], [25, 24], [30, 24], [5, 18], [9, 19], [5, 23], [8, 25],
    [5, 29], [9, 30], [40, 19], [44, 19], [47, 22], [40, 24], [44, 25], [40, 29], [45, 29],
    [16, 31], [21, 32], [23, 35], [16, 35], [30, 31], [32, 34], [29, 36]],
  fixtures: [[20, 6, 'mountain register desk', table], [26, 8, 'entry bench', seat], [18, 18, 'cloister seat', seat],
    [27, 19, 'cloister reader seat', seat], [31, 22, 'assembly seat', seat], [6, 20, 'pass altar', altar],
    [9, 24, 'altar bench', seat], [8, 29, 'altar service chest', stock], [41, 21, 'pilgrims study table', table],
    [44, 24, 'rest bench', seat], [46, 29, 'pilgrims stores', stock], [16, 33, 'scribe table', table],
    [22, 35, 'records chest', stock], [31, 33, 'offerings table', table], [31, 36, 'offering vessels chest', stock]],
  decor: [[18, 4], [28, 8], [14, 17], [20, 20], [24, 20], [29, 23], [5, 21], [8, 28], [38, 22], [43, 28], [18, 34], [30, 34]],
  rooms: [['Tall north pass portal', 'public-circulation', [17, 2, 32, 13], [24, 9]],
    ['Wide central lamp court', 'ceremonial-space', [13, 15, 35, 26], [24, 23]],
    ['Long western altar room', 'altar', [2, 16, 11, 32], [7, 23]],
    ['Wider east pilgrim hall', 'reading', [37, 17, 48, 31], [42, 24]],
    ['Southwest written register', 'records', [14, 28, 25, 37], [20, 33]],
    ['Southeast offerings store', 'offerings', [27, 28, 34, 37], [30, 33]]],
  links: [['public-circulation', 'ceremonial-space', 'tall portal passage'], ['ceremonial-space', 'altar', 'west altar doors'],
    ['ceremonial-space', 'reading', 'two east passages'], ['ceremonial-space', 'records', 'southwest writing room doors'],
    ['ceremonial-space', 'offerings', 'southeast offerings approach'], ['records', 'offerings', 'lower service connection']],
  courtyard: [20, 18, 27, 22],
  ridges: [[16, 1, 33, 15, 'x', 2, 3], [1, 15, 12, 33, 'x', 2, 3], [36, 16, 49, 32, 'z', 2, 3],
    [13, 27, 26, 38, 'x', 2, 2], [26, 27, 35, 38, 'z', 2, 2]],
  signature: 'A broad transverse lamp court faces a west altar and an east pilgrim hall, with two lower connecting service cells.',
};

const snowbell = {
  title: 'Snowbell Twin Nave Temple', biome: 'snow', variation: 2, width: 46, depth: 44, entryX: 13,
  parts: [[6, 1, 26, 14], [10, 11, 37, 30], [2, 17, 16, 34], [31, 14, 44, 35], [14, 27, 35, 42]],
  partitions: [['z', 14, 10, 26, [13, 14, 20, 21]], ['x', 15, 17, 30, [23, 24]],
    ['x', 24, 15, 30, [19, 20, 25, 26]], ['x', 34, 15, 30, [21, 22]], ['z', 30, 14, 35, [21, 22, 28, 29]],
    ['z', 36, 14, 35, [26, 27]]],
  posts: [[9, 5], [14, 6], [19, 6], [23, 7], [12, 11], [17, 10], [23, 11],
    [18, 17], [21, 18], [18, 22], [21, 24], [18, 27], [22, 28], [28, 17], [31, 17],
    [28, 21], [31, 23], [29, 27], [6, 20], [11, 20], [7, 24], [10, 26], [7, 30], [11, 31],
    [37, 18], [41, 19], [37, 23], [41, 24], [39, 28], [42, 29],
    [18, 33], [24, 33], [29, 33], [32, 34], [18, 39], [24, 40], [30, 40]],
  fixtures: [[10, 6, 'winter pilgrim register', table], [19, 8, 'warming seat', seat], [23, 9, 'foyer bench', seat],
    [17, 19, 'west nave seat', seat], [20, 23, 'west nave seat', seat], [21, 27, 'nave readers table', table],
    [27, 19, 'east nave bench', seat], [30, 22, 'east nave bench', seat], [32, 26, 'east nave seat', seat],
    [7, 21, 'winter votive table', table], [9, 30, 'votive supplies chest', stock], [38, 21, 'east record table', table],
    [41, 27, 'sealed books', stock], [19, 34, 'altar approach bench', seat], [30, 34, 'altar approach bench', seat],
    [25, 39, 'double nave altar', altar], [30, 39, 'winter altar table', table]],
  decor: [[8, 4], [18, 10], [17, 17], [22, 21], [19, 26], [26, 20], [27, 26],
    [5, 24], [10, 29], [37, 22], [42, 27], [20, 35], [27, 38], [31, 40]],
  rooms: [['Sheltered winter narthex', 'public-circulation', [7, 2, 25, 13], [14, 9]],
    ['West covered main nave', 'ceremonial-space', [16, 15, 23, 29], [19, 23]],
    ['East companion prayer nave', 'prayer-hall', [25, 15, 33, 29], [29, 24]],
    ['West winter gift preparation', 'votive-preparation', [3, 18, 14, 33], [9, 24]],
    ['East enclosed written records', 'records', [35, 16, 43, 34], [39, 25]],
    ['Deep southern altar foyer', 'offerings', [15, 31, 34, 35], [25, 34]],
    ['Protected south altar', 'altar', [15, 37, 34, 41], [23, 39]]],
  links: [['public-circulation', 'ceremonial-space', 'winter narthex doors'], ['ceremonial-space', 'prayer-hall', 'two cross-nave passages'],
    ['ceremonial-space', 'votive-preparation', 'west preparation doors'], ['prayer-hall', 'records', 'east record room threshold'],
    ['ceremonial-space', 'offerings', 'west altar approach'], ['prayer-hall', 'offerings', 'east altar approach'],
    ['offerings', 'altar', 'covered altar doors']],
  ridges: [[6, 1, 26, 14, 'x', 2, 3], [10, 14, 24, 30, 'x', 2, 3], [25, 14, 36, 30, 'x', 2, 3],
    [2, 17, 15, 34, 'z', 2, 2], [34, 14, 44, 35, 'x', 2, 3], [14, 30, 35, 42, 'z', 2, 3]],
  signature: 'Two connected covered naves shelter loosely independent routes into an enclosed southern altar hall and separate exterior wings.',
};

const meadowveil = {
  title: 'Meadowveil Three Gate Sanctuary', biome: 'temperate', variation: 3, width: 48, depth: 43, entryX: 26,
  parts: [[18, 1, 40, 14], [10, 10, 35, 30], [1, 17, 15, 33], [31, 18, 46, 36], [10, 29, 30, 41]],
  partitions: [['x', 22, 10, 14, [11, 12]], ['x', 13, 17, 30, [21, 22, 26, 27]],
    ['x', 33, 18, 30, [22, 23, 27, 28]], ['z', 30, 10, 30, [16, 17, 21, 22, 26, 27]], ['x', 19, 31, 41, [34, 35]]],
  posts: [[21, 5], [26, 6], [31, 5], [36, 6], [25, 10], [30, 10], [35, 11],
    [14, 14], [18, 15], [23, 16], [28, 15], [30, 18], [17, 20], [17, 24], [26, 23], [21, 28], [25, 27], [30, 26],
    [5, 20], [9, 20], [5, 24], [9, 27], [6, 29], [10, 31], [37, 21], [41, 22], [44, 24],
    [37, 25], [40, 27], [44, 29], [37, 32], [42, 33], [13, 33], [16, 35], [14, 38], [22, 33], [26, 34], [22, 38], [27, 38]],
  fixtures: [[23, 6, 'pilgrim greeting table', table], [29, 8, 'entry bench', seat], [35, 9, 'covered entry seat', seat],
    [16, 18, 'court choir bench', seat], [28, 23, 'court assembly bench', seat], [29, 27, 'ceremonial table', table],
    [7, 21, 'west records table', table], [8, 29, 'west records chest', stock], [38, 23, 'east votive table', table],
    [41, 26, 'offering chest', stock], [42, 31, 'votive seat', seat], [14, 35, 'preparation bench', seat],
    [16, 38, 'sealed altar vessels chest', stock], [25, 37, 'meadow altar', altar], [27, 39, 'chanting bench', seat]],
  decor: [[20, 4], [33, 8], [15, 17], [19, 20], [22, 21], [25, 22], [29, 25], [6, 24], [10, 28], [38, 24],
    [44, 27], [39, 33], [15, 37], [23, 36], [25, 39]],
  rooms: [['Northeast visitors narthex', 'public-circulation', [23, 2, 39, 13], [27, 8]],
    ['Open meadow ceremony hall', 'ceremonial-space', [14, 15, 32, 29], [23, 24]],
    ['West historical register', 'records', [2, 18, 12, 32], [8, 25]],
    ['East votive and offering hall', 'offerings', [34, 19, 45, 35], [40, 24]],
    ['Southwest preparations chamber', 'votive-preparation', [11, 31, 18, 40], [14, 36]],
    ['South main meadow altar', 'altar', [20, 31, 29, 40], [24, 35]]],
  links: [['public-circulation', 'ceremonial-space', 'offset narthex gates'], ['ceremonial-space', 'records', 'paired west passages'],
    ['ceremonial-space', 'offerings', 'paired east passages'], ['ceremonial-space', 'votive-preparation', 'southwest passage'],
    ['ceremonial-space', 'altar', 'two lower altar entrances'], ['votive-preparation', 'altar', 'side preparation access']],
  courtyard: [19, 18, 26, 22],
  ridges: [[18, 1, 40, 14, 'x', 2, 3], [1, 17, 13, 33, 'z', 2, 3], [33, 18, 46, 36, 'z', 2, 3],
    [10, 30, 19, 41, 'x', 2, 2], [19, 30, 30, 41, 'x', 2, 3]],
  signature: 'An offset narthex reaches an open assembly court organized around three paired south doors and a separately roofed altar.',
};

export function buildSunlintelTemple() { return buildLargeTemple(sunlintel); }
export function buildBirchvotiveTemple() { return buildLargeTemple(birchvotive); }
export function buildRootcrownTemple() { return buildLargeTemple(rootcrown); }
export function buildGranitelampTemple() { return buildLargeTemple(granitelamp); }
export function buildSnowbellTemple() { return buildLargeTemple(snowbell); }
export function buildMeadowveilTemple() { return buildLargeTemple(meadowveil); }

export function buildLargeTempleCourtCohort() {
  return [sunlintel, birchvotive, rootcrown, granitelamp, snowbell, meadowveil].map(buildLargeTemple);
}
