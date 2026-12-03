import { buildTradePlan } from './workshops-and-markets.mjs';

const seat = 'pack4:058';
const table = 'pack4:059';
const records = 'pack4:057';
const altar = 'pack1:002';

function buildTemple(spec) {
  const { width, depth, entryX, rooms, links, ...plan } = spec;
  const blueprint = buildTradePlan({
    ...plan, category: 'temple', size: 'medium', extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, use, bounds, target]) => [name, [use], bounds, target]),
    links: [['exterior', 'public-circulation', 'paired entrance doors'], ...links],
  });
  if (plan.courtyard) blueprint.roof.form = 'An open ceremonial court with separate covered wings';
  return blueprint;
}

const azurarch = {
  title: 'Azurarch Court of Noon', biome: 'desert', variation: 3, width: 44, depth: 38, entryX: 15,
  parts: [[8, 1, 25, 13], [12, 10, 35, 27], [1, 15, 15, 30], [32, 17, 42, 31], [15, 25, 33, 36]],
  partitions: [['z', 13, 12, 25, [16, 17]], ['x', 14, 15, 26, [22, 23]], ['x', 33, 17, 27, [21, 22]],
    ['z', 27, 15, 33, [21, 22, 26, 27]]],
  posts: [[12, 5], [16, 6], [20, 7], [14, 10], [22, 10], [16, 16], [19, 17], [24, 16], [28, 16],
    [18, 23], [23, 25], [27, 24], [31, 22], [5, 18], [10, 18], [5, 24], [9, 26], [11, 28],
    [37, 20], [39, 23], [37, 26], [39, 28], [19, 30], [23, 31], [27, 31], [29, 33]],
  fixtures: [[13, 6, 'entry acknowledgment table', table], [19, 8, 'pilgrim bench', seat],
    [17, 20, 'court bench', seat], [28, 23, 'ceremony seat', seat], [7, 19, 'votive gifts table', table],
    [8, 25, 'sealed votive chest', records], [36, 22, 'text bench', seat], [39, 27, 'ceremony records chest', records],
    [25, 33, 'noon altar', altar], [21, 32, 'altar step-side bench', seat]],
  decor: [[11, 4], [19, 9], [16, 18], [20, 20], [22, 21], [28, 19], [5, 22], [37, 22], [23, 33], [30, 34]],
  rooms: [['North shaded narthex', 'public-circulation', [9, 2, 24, 12], [17, 9]],
    ['Courtyard for the noon procession', 'ceremonial-space', [15, 14, 32, 26], [24, 22]],
    ['West gift and votive hall', 'votive-preparation', [2, 16, 13, 29], [8, 23]],
    ['East ceremony records', 'records', [34, 18, 41, 30], [37, 24]],
    ['South noon altar', 'altar', [16, 28, 32, 35], [24, 32]]],
  links: [['public-circulation', 'ceremonial-space', 'paired court passage'], ['ceremonial-space', 'votive-preparation', 'west gift arch'],
    ['ceremonial-space', 'records', 'east records arch'], ['ceremonial-space', 'altar', 'two southern altar aisles']],
  courtyard: [20, 18, 27, 22],
  ridges: [[8, 1, 25, 13, 'x', 2, 3], [1, 15, 14, 30, 'x', 2, 3], [33, 17, 42, 31, 'z', 2, 2], [15, 27, 33, 36, 'z', 2, 3]],
  signature: 'A long shaded approach opens into a daylit processional court with two small service halls and a rear altar under its own ridge.',
};

const saffronvault = {
  title: 'Saffronvault Hall of Quiet', biome: 'desert', variation: 4, width: 37, depth: 43, entryX: 22,
  parts: [[16, 1, 34, 11], [16, 9, 31, 32], [4, 15, 20, 25], [11, 29, 31, 41]],
  partitions: [['z', 11, 16, 31, [22, 23]], ['x', 18, 15, 25, [19, 20]],
    ['z', 27, 16, 31, [23, 24]], ['z', 32, 11, 31, [20, 21, 25, 26]], ['x', 18, 33, 41, [37, 38]]],
  posts: [[19, 5], [25, 6], [29, 6], [31, 8], [22, 14], [26, 15], [28, 19], [22, 19], [24, 23], [28, 24],
    [7, 18], [11, 19], [8, 22], [14, 22], [21, 29], [25, 29], [28, 30], [15, 36], [21, 36], [26, 36], [29, 38]],
  fixtures: [[20, 5, 'entry seat', seat], [28, 7, 'arrival register', table],
    [20, 17, 'nave bench', seat], [26, 20, 'great hall bench', seat], [23, 25, 'quiet seat', seat],
    [10, 18, 'copying table', table], [12, 23, 'prayer text crate', records], [27, 29, 'side offering table', table],
    [14, 37, 'sealed texts chest', records], [25, 38, 'saffron stone altar', altar], [28, 37, 'chant bench', seat]],
  decor: [[18, 3], [28, 9], [21, 16], [25, 21], [20, 23], [7, 20], [14, 20], [27, 30], [16, 34], [25, 37]],
  rooms: [['Offset north entrance', 'public-circulation', [17, 2, 33, 10], [23, 8]],
    ['Long enclosed quiet nave', 'ceremonial-space', [19, 12, 30, 26], [25, 22]],
    ['West copying hall', 'reading', [5, 16, 17, 24], [11, 21]],
    ['Offering antechamber', 'offerings', [17, 28, 30, 31], [24, 30]],
    ['Southwest sealed texts', 'records', [12, 33, 17, 40], [15, 38]],
    ['Southeast altar chapel', 'altar', [19, 33, 30, 40], [24, 37]]],
  links: [['public-circulation', 'ceremonial-space', 'north nave doors'], ['ceremonial-space', 'reading', 'west reading passage'],
    ['ceremonial-space', 'offerings', 'south divider'], ['offerings', 'altar', 'paired altar openings'],
    ['altar', 'records', 'side text access']],
  ridges: [[16, 1, 34, 11, 'z', 2, 2], [16, 11, 31, 32, 'x', 2, 3], [4, 15, 18, 25, 'z', 2, 2],
    [11, 32, 31, 41, 'z', 2, 2]],
  signature: 'An enclosed axial route through a narrow nave and offering antechamber culminates in a chapel shared with a secluded text store.',
};

const elderglade = {
  title: 'Elderglade Three Eave Sanctuary', biome: 'enchanted-forest', variation: 4, width: 42, depth: 36, entryX: 9,
  parts: [[3, 1, 18, 13], [9, 10, 29, 24], [24, 13, 40, 27], [2, 17, 13, 31], [15, 22, 28, 34]],
  partitions: [['z', 13, 9, 18, [12, 13]], ['x', 12, 17, 24, [19, 20]],
    ['x', 26, 13, 24, [17, 18]], ['z', 24, 15, 28, [20, 21]]],
  posts: [[6, 5], [11, 6], [15, 7], [13, 10], [16, 15], [20, 14], [22, 18], [17, 20], [24, 21],
    [5, 20], [9, 22], [6, 26], [9, 28], [30, 16], [34, 16], [37, 18], [31, 21], [35, 23], [38, 23],
    [18, 27], [22, 27], [25, 29], [20, 31]],
  fixtures: [[7, 6, 'arrival seat', seat], [15, 8, 'entrance ledger', table], [15, 17, 'ceremony bench', seat],
    [20, 19, 'chanting bench', seat], [7, 22, 'offerings preparation table', table], [8, 27, 'votive chest', records],
    [31, 18, 'elder altar', altar], [35, 21, 'altar readers seat', seat], [38, 22, 'ritual text box', records],
    [19, 28, 'record table', table], [24, 31, 'record box', records]],
  decor: [[5, 4], [13, 8], [15, 16], [22, 20], [6, 23], [28, 17], [33, 20], [39, 25], [24, 28]],
  rooms: [['Fern entry shelter', 'public-circulation', [4, 2, 17, 12], [10, 8]],
    ['Bent central speaking hall', 'ceremonial-space', [13, 14, 25, 23], [18, 19]],
    ['West votive preparation wing', 'votive-preparation', [3, 18, 11, 30], [7, 24]],
    ['East elder altar hall', 'altar', [27, 14, 39, 26], [33, 19]],
    ['Rear ritual records', 'records', [16, 25, 27, 33], [22, 29]]],
  links: [['public-circulation', 'ceremonial-space', 'short central entry'], ['ceremonial-space', 'votive-preparation', 'west workroom doors'],
    ['ceremonial-space', 'altar', 'east altar aisle'], ['ceremonial-space', 'records', 'south archive threshold']],
  ridges: [[3, 1, 18, 13, 'x', 2, 3], [2, 17, 12, 31, 'x', 2, 2], [26, 13, 40, 27, 'z', 2, 3], [15, 24, 28, 34, 'x', 2, 2]],
  signature: 'A short western shelter leads into a bent timber hall with separate eaves over the votive room, side-facing altar and rear records room.',
};

const cairnstar = {
  title: 'Cairnstar Chapel of the Pass', biome: 'mountain', variation: 3, width: 42, depth: 40, entryX: 27,
  parts: [[20, 1, 37, 15], [12, 12, 31, 31], [2, 15, 16, 30], [10, 28, 28, 38], [28, 24, 39, 36]],
  partitions: [['z', 15, 20, 31, [26, 27]], ['x', 14, 15, 30, [20, 21]],
    ['x', 30, 24, 31, [26, 27]], ['z', 31, 10, 28, [17, 18, 23, 24]]],
  posts: [[23, 5], [27, 6], [33, 6], [26, 10], [31, 11], [35, 12], [21, 14], [17, 16], [22, 17], [27, 18],
    [18, 22], [23, 24], [27, 24], [20, 28], [25, 29], [6, 18], [10, 18], [7, 23], [10, 25], [11, 28],
    [34, 27], [36, 30], [33, 33], [37, 33], [14, 34], [19, 34], [23, 34], [25, 36]],
  fixtures: [[24, 6, 'north travelers bench', seat], [33, 8, 'chapel ledger', table], [20, 19, 'nave seat', seat],
    [24, 21, 'nave seat', seat], [27, 27, 'hymn table', table], [7, 20, 'offering table', table], [9, 27, 'offerings chest', records],
    [35, 29, 'pass records table', table], [37, 31, 'storage chest', records], [20, 35, 'pass altar', altar], [24, 35, 'vestry seat', seat]],
  decor: [[22, 4], [33, 10], [19, 17], [26, 22], [19, 26], [5, 22], [11, 27], [33, 26], [35, 32], [18, 36]],
  rooms: [['Northeast stepped entry hall', 'public-circulation', [21, 2, 36, 14], [28, 10]],
    ['Long high pass nave', 'ceremonial-space', [15, 16, 29, 30], [22, 23]],
    ['Western votive chamber', 'offerings', [3, 16, 13, 29], [9, 24]],
    ['Southeast records room', 'records', [31, 25, 38, 35], [35, 31]],
    ['South altar platform', 'altar', [11, 32, 27, 37], [21, 34]]],
  links: [['public-circulation', 'ceremonial-space', 'long nave approach'], ['ceremonial-space', 'offerings', 'western offering doors'],
    ['ceremonial-space', 'records', 'southeast archive doors'], ['ceremonial-space', 'altar', 'paired south aisles']],
  ridges: [[20, 1, 37, 15, 'x', 2, 3], [14, 15, 31, 31, 'x', 2, 3], [2, 15, 14, 30, 'z', 2, 2],
    [10, 31, 28, 38, 'z', 2, 2], [30, 24, 39, 36, 'x', 2, 2]],
  signature: 'A steep pass chapel uses staggered wings along a long covered nave, with a sheltered south altar reached by two aisle doors.',
};

const ledgelight = {
  title: 'Ledgelight Cross Court Temple', biome: 'mountain', variation: 4, width: 46, depth: 34, entryX: 18,
  parts: [[11, 1, 26, 13], [6, 10, 39, 24], [1, 14, 14, 30], [32, 18, 44, 28], [19, 22, 34, 32]],
  partitions: [['z', 13, 11, 26, [18, 19]], ['x', 13, 14, 24, [17, 18]],
    ['x', 34, 18, 24, [20, 21]], ['z', 24, 19, 34, [24, 25, 28, 29]]],
  posts: [[14, 5], [19, 6], [22, 6], [17, 10], [23, 10], [18, 15], [22, 18], [27, 16],
    [29, 19], [17, 21], [23, 22], [31, 22], [5, 17], [9, 19], [5, 23], [8, 27], [11, 25],
    [37, 21], [40, 22], [39, 25], [23, 28], [27, 27], [31, 29]],
  fixtures: [[15, 6, 'travelers register', table], [21, 8, 'entry bench', seat], [19, 19, 'ceremony bench', seat],
    [28, 18, 'east court bench', seat], [31, 20, 'readers table', table], [7, 19, 'ledge altar', altar],
    [9, 23, 'altar bench', seat], [6, 25, 'offerings chest', records], [38, 23, 'records table', table],
    [41, 25, 'records chest', records], [23, 27, 'votive preparation table', table], [30, 28, 'votive supplies', records]],
  decor: [[13, 4], [24, 7], [17, 17], [25, 18], [28, 20], [11, 21], [7, 27], [36, 22], [28, 29]],
  rooms: [['Narrow travelers entry', 'public-circulation', [12, 2, 25, 12], [19, 8]],
    ['Broad open ledge court', 'ceremonial-space', [14, 14, 33, 23], [25, 21]],
    ['West ledge altar', 'altar', [2, 15, 12, 29], [8, 21]],
    ['East records pavilion', 'records', [35, 19, 43, 27], [39, 23]],
    ['Rear votive preparation', 'votive-preparation', [20, 25, 33, 31], [26, 28]]],
  links: [['public-circulation', 'ceremonial-space', 'court doors'], ['ceremonial-space', 'altar', 'west altar passage'],
    ['ceremonial-space', 'records', 'east archive entrance'], ['ceremonial-space', 'votive-preparation', 'south votive doors']],
  courtyard: [21, 16, 28, 19],
  ridges: [[11, 1, 26, 13, 'x', 2, 3], [1, 14, 13, 30, 'x', 2, 3], [34, 18, 44, 28, 'z', 2, 2],
    [19, 24, 34, 32, 'x', 2, 2]],
  signature: 'An unusually wide open court turns worshippers sideways toward a tall western altar with low records and preparation galleries opposite.',
};

const whitebriar = {
  title: 'Whitebriar Winter Prayer Hall', biome: 'snow', variation: 3, width: 38, depth: 39, entryX: 11,
  parts: [[4, 1, 21, 14], [8, 12, 27, 28], [24, 16, 36, 31], [7, 25, 20, 37]],
  partitions: [['z', 14, 8, 21, [12, 13]], ['x', 25, 16, 28, [20, 21, 24, 25]],
    ['z', 28, 7, 20, [13, 14]], ['x', 14, 2, 12, [6, 7]]],
  posts: [[7, 5], [11, 7], [18, 6], [18, 10], [11, 11], [12, 17], [16, 18], [21, 17],
    [13, 22], [18, 22], [22, 23], [19, 26], [29, 19], [32, 21], [29, 24], [33, 26], [31, 28],
    [11, 31], [15, 31], [12, 34], [16, 34]],
  fixtures: [[8, 6, 'winter welcome bench', seat], [18, 7, 'votive reception table', table],
    [19, 11, 'sealed votive chest', records], [12, 18, 'winter prayer bench', seat],
    [15, 21, 'winter prayer bench', seat], [20, 20, 'winter prayer bench', seat], [21, 25, 'liturgy table', table],
    [30, 23, 'winter altar', altar], [33, 25, 'altar attendant seat', seat], [11, 32, 'scribe table', table], [16, 33, 'cold-season records', records]],
  decor: [[6, 4], [19, 8], [15, 16], [18, 20], [23, 23], [28, 21], [34, 27], [10, 33], [16, 35]],
  rooms: [['Sheltered winter arrival', 'public-circulation', [5, 2, 13, 13], [10, 9]],
    ['East winter reception', 'offerings', [15, 2, 20, 13], [17, 9]],
    ['Covered central prayer hall', 'ceremonial-space', [9, 15, 24, 27], [18, 21]],
    ['Enclosed east winter altar', 'altar', [26, 17, 35, 30], [31, 24]],
    ['Warm rear scribes room', 'records', [8, 29, 19, 36], [14, 33]]],
  links: [['public-circulation', 'offerings', 'sheltered side threshold'], ['public-circulation', 'ceremonial-space', 'winter prayer doors'],
    ['ceremonial-space', 'altar', 'two altar aisles'], ['ceremonial-space', 'records', 'scribes passage']],
  ridges: [[4, 1, 21, 14, 'x', 2, 3], [8, 14, 25, 28, 'x', 2, 3], [25, 16, 36, 31, 'x', 2, 2], [7, 28, 20, 37, 'z', 2, 2]],
  signature: 'The fully roofed and partitioned winter temple shelters prayer benches under a steep continuous ridge and connects to an enclosed east altar.',
};

const willowchoir = {
  title: 'Willowchoir East Narthex Temple', biome: 'temperate', variation: 3, width: 44, depth: 37, entryX: 29,
  parts: [[23, 1, 40, 14], [11, 10, 33, 26], [2, 13, 15, 27], [30, 19, 42, 32], [13, 23, 28, 35]],
  partitions: [['x', 25, 10, 14, [11, 12]], ['x', 13, 13, 26, [17, 18]],
    ['x', 31, 19, 26, [21, 22]], ['z', 26, 13, 28, [19, 20, 24, 25]]],
  posts: [[27, 5], [31, 6], [35, 6], [29, 10], [34, 11], [37, 10],
    [16, 13], [20, 13], [24, 15], [27, 17], [16, 20], [21, 23], [26, 23], [28, 25],
    [5, 16], [8, 19], [10, 17], [6, 23], [10, 24], [35, 22], [39, 23], [35, 26], [38, 29],
    [16, 30], [20, 29], [24, 30], [26, 32]],
  fixtures: [[28, 6, 'narthex bench', seat], [34, 8, 'entry registry table', table], [16, 17, 'choir bench', seat],
    [24, 19, 'court bench', seat], [27, 20, 'ceremony table', table], [6, 18, 'study table', table],
    [8, 24, 'choir readers bench', seat], [35, 23, 'offering station', table], [38, 27, 'offerings chest', records],
    [23, 32, 'willow altar', altar], [18, 31, 'altar bench', seat]],
  decor: [[26, 4], [36, 8], [15, 15], [19, 18], [22, 20], [8, 21], [37, 24], [35, 28], [22, 31]],
  rooms: [['Offset eastern narthex', 'public-circulation', [26, 2, 39, 13], [31, 8]],
    ['Central willow choir court', 'ceremonial-space', [14, 14, 30, 25], [22, 21]],
    ['West choir study', 'reading', [3, 14, 12, 26], [8, 22]],
    ['East offerings chapel', 'offerings', [32, 20, 41, 31], [37, 25]],
    ['South willow altar hall', 'altar', [14, 27, 27, 34], [22, 30]]],
  links: [['public-circulation', 'ceremonial-space', 'offset narthex doors'], ['ceremonial-space', 'reading', 'west choir study doors'],
    ['ceremonial-space', 'offerings', 'east chapel doors'], ['ceremonial-space', 'altar', 'two altar approaches']],
  courtyard: [18, 16, 24, 20],
  ridges: [[23, 1, 40, 14, 'x', 2, 3], [2, 13, 13, 27, 'z', 2, 2], [31, 19, 42, 32, 'x', 2, 3], [13, 26, 28, 35, 'z', 2, 2]],
  signature: 'An offset east narthex leads across a small open choir court to a west reading gallery and double-aisled southern altar.',
};

const barleycross = {
  title: 'Barleycross West Aisle Chapel', biome: 'temperate', variation: 4, width: 46, depth: 31, entryX: 10,
  parts: [[3, 1, 18, 14], [10, 9, 36, 23], [1, 13, 14, 25], [31, 15, 44, 29], [18, 21, 30, 29]],
  partitions: [['x', 15, 9, 14, [11, 12]], ['x', 12, 14, 23, [18, 19]],
    ['x', 33, 15, 23, [18, 19]], ['z', 23, 18, 30, [23, 24]]],
  posts: [[6, 5], [11, 6], [9, 10], [13, 9], [19, 12], [23, 12], [27, 13], [31, 14],
    [17, 16], [21, 17], [25, 20], [29, 18], [30, 21], [5, 16], [8, 17], [5, 21], [9, 22],
    [37, 18], [40, 19], [37, 23], [40, 24], [20, 26], [25, 26], [28, 26]],
  fixtures: [[7, 6, 'arrival bench', seat], [12, 7, 'welcome desk', table],
    [20, 15, 'low nave seats', seat], [24, 16, 'nave seats', seat], [28, 21, 'nave readers table', table],
    [5, 18, 'west weekday altar', altar], [8, 20, 'altar bench', seat], [10, 23, 'altar chest', records],
    [36, 20, 'sacristy table', table], [40, 25, 'sacristy chest', records], [21, 26, 'archive table', table], [27, 27, 'archive chest', records]],
  decor: [[5, 3], [13, 8], [17, 12], [24, 14], [23, 21], [4, 20], [8, 23], [35, 17], [38, 25], [24, 27]],
  rooms: [['West off-axis entrance', 'public-circulation', [4, 2, 14, 13], [10, 8]],
    ['Long crosswise closed nave', 'ceremonial-space', [16, 10, 32, 22], [24, 18]],
    ['West weekday altar', 'altar', [2, 14, 11, 24], [7, 19]],
    ['East sacristy', 'votive-preparation', [34, 16, 43, 28], [38, 21]],
    ['South records annex', 'records', [19, 24, 29, 28], [24, 26]]],
  links: [['public-circulation', 'ceremonial-space', 'offset west passage'], ['ceremonial-space', 'altar', 'western transverse aisle'],
    ['ceremonial-space', 'votive-preparation', 'east sacristy passage'], ['ceremonial-space', 'records', 'short rear passage']],
  ridges: [[3, 1, 18, 14, 'x', 2, 2], [13, 9, 36, 23, 'z', 2, 3], [1, 13, 12, 25, 'z', 2, 2],
    [33, 15, 44, 29, 'x', 2, 3], [18, 23, 30, 29, 'x', 2, 1]],
  signature: 'A shallow crosswise nave connects a west weekday altar to the east sacristy, with an off-axis entrance and low south annex.',
};

export function buildAzurarchTemple() { return buildTemple(azurarch); }
export function buildSaffronvaultTemple() { return buildTemple(saffronvault); }
export function buildEldergladeTemple() { return buildTemple(elderglade); }
export function buildCairnstarTemple() { return buildTemple(cairnstar); }
export function buildLedgelightTemple() { return buildTemple(ledgelight); }
export function buildWhitebriarTemple() { return buildTemple(whitebriar); }
export function buildWillowchoirTemple() { return buildTemple(willowchoir); }
export function buildBarleycrossTemple() { return buildTemple(barleycross); }

export function buildMediumTempleCohort() {
  return [azurarch, saffronvault, elderglade, cairnstar, ledgelight, whitebriar, willowchoir, barleycross].map(buildTemple);
}
