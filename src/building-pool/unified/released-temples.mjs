import { buildTradePlan } from './workshops-and-markets.mjs';

const seat = 'pack4:058';
const table = 'pack4:059';
const chest = 'pack4:057';
const altar = 'pack1:002';

function buildTemple(spec) {
  const { width, depth, entryX, rooms, links, ...plan } = spec;
  const blueprint = buildTradePlan({
    ...plan, category: 'temple', extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, use, bounds, target]) => [name, [use], bounds, target]),
    links: [['exterior', 'public-circulation', 'paired entrance doors'], ...links],
  });
  if (plan.courtyard) blueprint.roof.form = 'Open ceremonial court flanked by separate covered roofs';
  return blueprint;
}

const duskroot = {
  title: 'Duskroot Split Grove Shrine', biome: 'enchanted-forest', size: 'small', variation: 4, width: 38, depth: 29, entryX: 23,
  parts: [[18, 1, 32, 10], [11, 8, 27, 20], [2, 13, 15, 26], [25, 16, 36, 26]],
  partitions: [['z', 10, 18, 27, [21, 22]], ['x', 13, 13, 20, [16, 17]],
    ['x', 26, 16, 20, [18, 19]]],
  posts: [[21, 4], [26, 4], [29, 7], [22, 7], [15, 11], [19, 12], [24, 13], [17, 16], [21, 17],
    [5, 17], [8, 19], [5, 23], [11, 23], [29, 19], [33, 19], [29, 23], [33, 23]],
  fixtures: [[24, 5, 'grove register', table], [28, 8, 'entry bench', seat],
    [19, 15, 'court seat', seat], [7, 21, 'votive chest', chest], [8, 23, 'offering table', table],
    [31, 23, 'grove altar', altar], [32, 21, 'shrine bench', seat]],
  decor: [[20, 3], [30, 5], [16, 12], [19, 18], [6, 18], [11, 21], [28, 21], [33, 24]],
  courtyard: [18, 13, 22, 16],
  rooms: [['Offset wooded entry', 'public-circulation', [19, 2, 31, 9], [24, 7]],
    ['Open grove crossing', 'ceremonial-space', [14, 11, 25, 19], [20, 16]],
    ['Western votive store', 'offerings', [3, 14, 12, 25], [8, 21]],
    ['Eastern grove altar', 'altar', [27, 17, 35, 25], [31, 22]]],
  links: [['public-circulation', 'ceremonial-space', 'gate to grove court'],
    ['ceremonial-space', 'offerings', 'west votive arch'], ['ceremonial-space', 'altar', 'east altar arch']],
  ridges: [[18, 1, 32, 10, 'z', 2, 2], [2, 13, 13, 26, 'x', 2, 3], [27, 16, 36, 26, 'z', 2, 2]],
  signature: 'An east-offset entry meets an open grove court. Low offering sheds and a taller side altar leave the rear exposed to the trees.',
};

const shalechoir = {
  title: 'Shalechoir Ridge Shrine', biome: 'mountain', size: 'small', variation: 3, width: 27, depth: 38, entryX: 9,
  parts: [[4, 1, 19, 11], [7, 9, 20, 28], [1, 17, 11, 29], [9, 26, 25, 36]],
  partitions: [['z', 11, 7, 19, [12, 13]], ['x', 9, 17, 27, [21, 22]],
    ['z', 28, 10, 23, [15, 16]], ['x', 19, 29, 36, [32, 33]]],
  posts: [[7, 5], [12, 5], [16, 6], [9, 8], [16, 9], [10, 14], [16, 14],
    [13, 18], [17, 19], [12, 23], [17, 24], [4, 20], [5, 25], [13, 31], [17, 33], [22, 32]],
  fixtures: [[10, 6, 'ridge register', table], [14, 7, 'warming bench', seat],
    [14, 15, 'choir bench', seat], [15, 23, 'reader seat', seat], [6, 22, 'offering table', table],
    [14, 33, 'ridge altar', altar], [22, 33, 'song relic chest', chest]],
  decor: [[6, 3], [16, 8], [11, 16], [17, 22], [5, 24], [11, 30], [22, 34]],
  rooms: [['Ridge gate', 'public-circulation', [5, 2, 18, 10], [12, 7]],
    ['Long seated choir', 'ceremonial-space', [10, 12, 19, 27], [15, 21]],
    ['Low offering hall', 'offerings', [2, 18, 8, 28], [6, 23]],
    ['South ridge altar', 'altar', [10, 29, 18, 35], [15, 32]],
    ['Sealed choir records', 'records', [20, 29, 24, 35], [22, 31]]],
  links: [['public-circulation', 'ceremonial-space', 'long choir approach'],
    ['ceremonial-space', 'offerings', 'west offering arch'],
    ['ceremonial-space', 'altar', 'rear stone lintel'], ['altar', 'records', 'vessel service door']],
  ridges: [[4, 1, 19, 11, 'z', 2, 2], [10, 12, 20, 27, 'x', 2, 2], [1, 17, 9, 29, 'z', 2, 2],
    [9, 28, 25, 36, 'x', 2, 3]],
  signature: 'The narrow ridge choir is offset from a deep stone altar wing and has a low annex for winter offerings.',
};

const snowcairn = {
  title: 'Snowcairn Bell and Hearth Shrine', biome: 'snow', size: 'small', variation: 5, width: 37, depth: 31, entryX: 11,
  parts: [[5, 1, 22, 11], [8, 9, 24, 24], [21, 12, 35, 24], [15, 22, 28, 29], [2, 15, 10, 24]],
  partitions: [['z', 11, 8, 22, [12, 13]], ['x', 23, 12, 23, [16, 17, 20, 21]],
    ['x', 9, 15, 23, [18, 19]], ['z', 24, 15, 28, [20, 21]]],
  posts: [[8, 4], [14, 4], [19, 5], [10, 8], [17, 8], [12, 14], [17, 14],
    [20, 15], [13, 19], [19, 21], [26, 15], [30, 15], [32, 18], [27, 20], [32, 22],
    [5, 18], [5, 21], [18, 26], [24, 26]],
  fixtures: [[12, 6, 'arrival seat', seat], [18, 7, 'warm greeting table', table],
    [16, 17, 'winter nave bench', seat], [18, 19, 'candle bench', seat], [6, 20, 'lamp oil chest', chest],
    [29, 19, 'east memorial altar', altar], [30, 21, 'memorial seats', seat], [22, 27, 'bell cord table', table]],
  decor: [[8, 3], [15, 8], [14, 14], [18, 21], [5, 17], [26, 18], [32, 20], [21, 26]],
  rooms: [['Heated north entry', 'public-circulation', [6, 2, 21, 10], [13, 7]],
    ['Central winter nave', 'ceremonial-space', [10, 12, 22, 23], [17, 18]],
    ['Western lamp stores', 'records', [3, 16, 8, 23], [6, 19]],
    ['East memorial altar', 'altar', [24, 13, 34, 23], [29, 18]],
    ['Roofed bell room', 'bell-service', [16, 25, 27, 28], [21, 27]]],
  links: [['public-circulation', 'ceremonial-space', 'warm nave doors'], ['ceremonial-space', 'records', 'lamp store arch'],
    ['ceremonial-space', 'altar', 'two memorial approaches'], ['ceremonial-space', 'bell-service', 'south bell approach']],
  ridges: [[5, 1, 22, 11, 'x', 2, 2], [10, 12, 23, 23, 'z', 2, 2],
    [24, 12, 35, 24, 'x', 2, 2], [15, 24, 28, 29, 'x', 2, 3]],
  signature: 'A heated entrance opens to a low nave with a side memorial altar and a separate rear bell room under deep snow eaves.',
};

const pearvesper = {
  title: 'Pearvesper Orchard Door Shrine', biome: 'temperate', size: 'small', variation: 3, width: 40, depth: 27, entryX: 16,
  parts: [[10, 1, 24, 10], [10, 8, 31, 19], [1, 10, 13, 21], [25, 16, 38, 25]],
  partitions: [['z', 10, 10, 24, [17, 18]], ['x', 12, 11, 19, [14, 15]],
    ['z', 19, 25, 36, [29, 30]]],
  posts: [[13, 4], [19, 4], [21, 7], [15, 8], [16, 13], [21, 13], [25, 13], [28, 15], [18, 16], [23, 16],
    [5, 13], [8, 14], [5, 17], [8, 18], [28, 22], [33, 22], [35, 23]],
  fixtures: [[15, 5, 'orchard register', table], [20, 6, 'arrival seat', seat],
    [18, 14, 'vesper bench', seat], [24, 15, 'choir bench', seat],
    [7, 16, 'west offering table', table], [31, 23, 'orchard altar', altar], [35, 21, 'sealed chest', chest]],
  decor: [[12, 3], [22, 6], [17, 13], [23, 17], [4, 15], [8, 20], [27, 20], [34, 24]],
  rooms: [['Orchard door', 'public-circulation', [11, 2, 23, 9], [17, 6]],
    ['Crosswise vesper nave', 'ceremonial-space', [13, 11, 30, 18], [24, 16]],
    ['West fruit offering room', 'offerings', [2, 11, 11, 20], [7, 15]],
    ['Southeast harvest altar', 'altar', [26, 20, 37, 24], [31, 22]]],
  links: [['public-circulation', 'ceremonial-space', 'paired vesper doors'],
    ['ceremonial-space', 'offerings', 'west orchard passage'], ['ceremonial-space', 'altar', 'rear garden-side arch']],
  ridges: [[10, 1, 24, 10, 'z', 2, 2], [13, 10, 31, 19, 'x', 3, 2], [1, 10, 12, 21, 'x', 2, 2],
    [25, 19, 38, 25, 'x', 2, 3]],
  signature: 'A shallow orchard entry reaches a crosswise evening nave. Offerings are received at the west end and carried to the far southeast altar.',
};

const duskglass = {
  title: 'Duskglass Double Court Sanctuary', biome: 'desert', size: 'medium', variation: 5, width: 43, depth: 40, entryX: 28,
  parts: [[21, 1, 39, 12], [12, 10, 32, 26], [1, 16, 15, 31], [23, 24, 41, 32], [11, 28, 29, 38]],
  partitions: [['z', 12, 21, 32, [26, 27]], ['x', 14, 16, 26, [21, 22]],
    ['z', 26, 23, 36, [27, 28]], ['z', 29, 12, 29, [20, 21]]],
  posts: [[24, 5], [30, 5], [36, 6], [25, 9], [34, 9], [16, 14], [21, 14], [27, 16],
    [16, 18], [22, 16], [28, 22], [17, 24], [23, 24], [5, 19], [10, 19], [5, 25], [9, 27],
    [30, 28], [35, 28], [38, 29], [16, 31], [21, 32], [25, 32], [16, 35], [24, 35]],
  fixtures: [[27, 6, 'welcoming table', table], [33, 7, 'shaded bench', seat],
    [19, 18, 'court seat', seat], [25, 22, 'court register', table], [7, 21, 'sealed oil chest', chest],
    [8, 25, 'offerings table', table], [32, 29, 'procession bench', seat],
    [36, 30, 'candle books chest', chest], [21, 35, 'dusk altar', altar]],
  decor: [[23, 4], [33, 8], [19, 17], [24, 20], [27, 23], [7, 26], [31, 27], [39, 30], [18, 34]],
  courtyard: [20, 18, 26, 21],
  rooms: [['Northeast shaded vestibule', 'public-circulation', [22, 2, 38, 11], [28, 8]],
    ['Dusk court', 'ceremonial-space', [15, 13, 31, 25], [24, 22]],
    ['West votive chambers', 'offerings', [2, 17, 13, 30], [8, 22]],
    ['East sunset gallery', 'reading', [24, 27, 40, 31], [34, 30]], ['Rear dusk altar', 'altar', [12, 30, 28, 37], [21, 34]]],
  links: [['public-circulation', 'ceremonial-space', 'offset court doors'], ['ceremonial-space', 'offerings', 'west offering aisle'],
    ['ceremonial-space', 'reading', 'east crossing'], ['ceremonial-space', 'altar', 'south altar threshold']],
  ridges: [[21, 1, 39, 12, 'x', 2, 3], [1, 16, 14, 31, 'z', 2, 3],
    [23, 24, 41, 32, 'z', 2, 2], [11, 29, 29, 38, 'x', 2, 3]],
  signature: 'An northeast arrival opens to a shaded dusk court, then branches into an east reading gallery and a distinct southwest altar roof.',
};

const crownfern = {
  title: 'Crownfern Long Verse Sanctuary', biome: 'enchanted-forest', size: 'medium', variation: 3, width: 34, depth: 45, entryX: 9,
  parts: [[4, 1, 20, 12], [8, 9, 24, 32], [20, 17, 32, 27], [1, 24, 11, 36], [13, 29, 30, 43]],
  partitions: [['z', 12, 8, 21, [13, 14]], ['x', 22, 17, 27, [20, 21]],
    ['x', 10, 24, 32, [27, 28]], ['z', 32, 13, 30, [19, 20, 25, 26]], ['x', 24, 33, 43, [38, 39]]],
  posts: [[7, 5], [12, 5], [17, 6], [8, 9], [15, 9], [12, 16], [17, 16], [20, 17], [13, 21], [18, 22],
    [14, 26], [19, 27], [13, 30], [21, 29], [25, 19], [29, 20], [25, 24], [29, 24],
    [4, 27], [6, 31], [4, 33], [16, 35], [20, 36], [16, 40], [21, 40], [27, 37], [27, 41]],
  fixtures: [[10, 6, 'woodland register', table], [15, 7, 'entry seat', seat], [15, 18, 'verse bench', seat],
    [16, 24, 'chant bench', seat], [27, 22, 'verse text desk', table], [5, 29, 'forest offering table', table],
    [20, 39, 'fern crown altar', altar], [28, 39, 'ritual vessels chest', chest]],
  decor: [[6, 4], [16, 8], [12, 15], [18, 20], [19, 26], [28, 23], [5, 32], [19, 38], [27, 40]],
  rooms: [['North foresters hall', 'public-circulation', [5, 2, 19, 11], [11, 8]],
    ['Long verse nave', 'ceremonial-space', [11, 13, 21, 31], [16, 20]],
    ['East reading alcove', 'reading', [23, 18, 31, 26], [27, 23]], ['West offering annex', 'offerings', [2, 25, 9, 35], [6, 29]],
    ['Southwest fern altar', 'altar', [14, 33, 23, 42], [20, 38]], ['Vessels chamber', 'records', [25, 33, 29, 42], [27, 39]]],
  links: [['public-circulation', 'ceremonial-space', 'paired verse doors'], ['ceremonial-space', 'reading', 'east scribe corridor'],
    ['ceremonial-space', 'offerings', 'west offering gate'], ['ceremonial-space', 'altar', 'covered altar steps'], ['altar', 'records', 'side vessels passage']],
  ridges: [[4, 1, 20, 12, 'z', 2, 2], [8, 12, 24, 32, 'x', 3, 2], [22, 17, 32, 27, 'z', 2, 2],
    [1, 24, 10, 36, 'z', 2, 2], [13, 32, 30, 43, 'x', 2, 3]],
  signature: 'A long timber singing nave climbs visually toward a tall southern altar bay with separate covered records and an east reading wing.',
};

const rimevigil = {
  title: 'Rimevigil Crosswise Winter Sanctuary', biome: 'snow', size: 'medium', variation: 4, width: 44, depth: 36, entryX: 15,
  parts: [[7, 1, 26, 11], [14, 9, 32, 24], [1, 13, 17, 27], [29, 15, 42, 25], [19, 22, 39, 34]],
  partitions: [['z', 11, 14, 26, [19, 20]], ['x', 15, 13, 24, [18, 19]], ['x', 31, 15, 23, [19, 20]],
    ['z', 24, 19, 39, [24, 25, 34, 35]], ['x', 30, 25, 34, [28, 29]]],
  posts: [[10, 5], [15, 5], [20, 5], [24, 6], [13, 8], [22, 8], [18, 14], [23, 14], [28, 14],
    [20, 19], [25, 18], [27, 21], [5, 16], [11, 16], [8, 19], [5, 22], [10, 24],
    [34, 17], [39, 18], [34, 22], [39, 22], [22, 27], [27, 27], [24, 31], [28, 31], [33, 28], [36, 31]],
  fixtures: [[14, 6, 'vigil register', table], [22, 6, 'entry warming bench', seat], [20, 16, 'vigil nave seat', seat],
    [26, 20, 'second vigil bench', seat], [8, 20, 'lamp service desk', table], [9, 23, 'oil chest', chest],
    [35, 20, 'readers table', table], [24, 30, 'winter vigil altar', altar], [34, 30, 'votive chest', chest]],
  decor: [[10, 4], [23, 7], [18, 16], [27, 17], [8, 21], [39, 20], [23, 29], [36, 29]],
  rooms: [['Warm north arrival', 'public-circulation', [8, 2, 25, 10], [16, 7]],
    ['Crosswise vigil nave', 'ceremonial-space', [16, 12, 30, 23], [22, 18]],
    ['Wide west lamp gallery', 'offerings', [2, 14, 14, 26], [9, 21]], ['East winter readers', 'reading', [32, 16, 41, 24], [36, 20]],
    ['South vigil altar', 'altar', [20, 25, 29, 33], [24, 29]], ['Sheltered rear vessels', 'records', [31, 25, 38, 33], [34, 29]]],
  links: [['public-circulation', 'ceremonial-space', 'north snow doors'], ['ceremonial-space', 'offerings', 'west lamp opening'],
    ['ceremonial-space', 'reading', 'east readers opening'], ['ceremonial-space', 'altar', 'south vigil door'],
    ['altar', 'records', 'short rear aisle']],
  ridges: [[7, 1, 26, 11, 'z', 2, 2], [15, 11, 31, 24, 'x', 2, 3], [1, 13, 15, 27, 'z', 2, 3],
    [32, 15, 42, 25, 'z', 2, 2], [19, 24, 39, 34, 'x', 2, 3]],
  signature: 'Two low cross wings meet a deep snow nave behind the entrance. The rear pair of chambers shelters the vigil altar and service vessels.',
};

const yewlit = {
  title: 'Yewlit Orchard Procession Sanctuary', biome: 'temperate', size: 'medium', variation: 2, width: 46, depth: 36, entryX: 31,
  parts: [[23, 1, 43, 12], [12, 8, 35, 24], [1, 14, 16, 27], [28, 20, 44, 34], [11, 22, 24, 32]],
  partitions: [['z', 12, 23, 35, [28, 29]], ['x', 14, 14, 24, [18, 19, 22, 23]],
    ['z', 24, 11, 24, [18, 19]], ['z', 24, 28, 35, [30, 31]], ['x', 36, 25, 34, [28, 29]]],
  posts: [[26, 5], [31, 5], [36, 5], [40, 6], [27, 9], [34, 9], [17, 12], [22, 13], [27, 14], [32, 15],
    [17, 19], [22, 21], [30, 20], [24, 22], [5, 17], [10, 17], [5, 22], [10, 24],
    [14, 27], [21, 27], [15, 29], [21, 30], [31, 27], [33, 31], [39, 27], [41, 30]],
  fixtures: [[30, 6, 'yew register', table], [38, 8, 'arrival bench', seat], [20, 16, 'procession bench', seat],
    [27, 17, 'candle desk', table], [7, 19, 'garden offering table', table], [9, 23, 'sealed fruit chest', chest],
    [18, 28, 'choir seat', seat], [32, 30, 'yew altar', altar], [40, 29, 'altar service chest', chest]],
  decor: [[26, 4], [37, 8], [19, 15], [24, 17], [27, 21], [6, 21], [16, 28], [31, 29], [40, 32]],
  courtyard: [22, 16, 26, 19],
  rooms: [['Northeast orchard entrance', 'public-circulation', [24, 2, 42, 11], [31, 8]],
    ['Open yew procession court', 'ceremonial-space', [15, 13, 34, 23], [23, 20]],
    ['West orchard offerings', 'offerings', [2, 15, 13, 26], [7, 20]], ['Southwest choir room', 'reading', [12, 25, 23, 31], [18, 27]],
    ['Southeast yew altar', 'altar', [29, 25, 35, 33], [32, 29]], ['East service annex', 'records', [37, 25, 43, 33], [40, 28]]],
  links: [['public-circulation', 'ceremonial-space', 'orchard gate'], ['ceremonial-space', 'offerings', 'two west passages'],
    ['ceremonial-space', 'reading', 'southwest choir doors'], ['ceremonial-space', 'altar', 'southeast altar doors'],
    ['altar', 'records', 'east vessels screen']],
  ridges: [[23, 1, 43, 12, 'x', 2, 3], [1, 14, 14, 27, 'z', 2, 2],
    [11, 24, 24, 32, 'x', 2, 3], [28, 24, 44, 34, 'x', 2, 3]],
  signature: 'A northeast entrance opens onto the yew court. The choir and altar turn into separate rear wings with an east service annex.',
};

const emberdune = {
  title: 'Emberdune Long Horizon Temple', biome: 'desert', size: 'large', variation: 4, width: 55, depth: 43, entryX: 12,
  parts: [[6, 1, 28, 13], [12, 11, 37, 28], [1, 19, 15, 36], [33, 17, 52, 30], [22, 26, 46, 41]],
  partitions: [['z', 13, 12, 28, [16, 17, 23, 24]], ['x', 14, 19, 28, [22, 23, 26, 27]],
    ['x', 35, 17, 28, [21, 22, 25, 26]], ['z', 28, 22, 46, [29, 30, 39, 40]], ['x', 36, 29, 41, [33, 34]]],
  posts: [[10, 5], [16, 5], [22, 5], [25, 7], [11, 9], [17, 9], [24, 10], [16, 16], [21, 16], [27, 16],
    [32, 17], [18, 21], [23, 20], [29, 21], [32, 23], [18, 25], [23, 25], [31, 25],
    [5, 22], [10, 22], [5, 27], [10, 28], [5, 32], [11, 33],
    [39, 20], [44, 20], [49, 21], [38, 25], [44, 25], [49, 26],
    [25, 31], [31, 31], [34, 31], [25, 36], [30, 37], [33, 37], [38, 31], [43, 31], [40, 36], [44, 37]],
  fixtures: [[13, 6, 'dune gate register', table], [20, 7, 'shade bench', seat], [24, 9, 'pilgrim bench', seat],
    [19, 18, 'procession bench', seat], [24, 20, 'ember court seat', seat], [29, 24, 'reading bench', seat],
    [7, 24, 'west gifts desk', table], [9, 31, 'sealed sand jars', chest], [42, 23, 'reading table', table],
    [46, 27, 'candle register', chest], [29, 37, 'ember altar', altar], [26, 38, 'altar bench', seat],
    [41, 34, 'service table', table], [43, 38, 'altar vessels chest', chest]],
  decor: [[8, 4], [20, 9], [17, 18], [23, 22], [27, 22], [32, 22], [7, 29], [43, 22], [48, 28], [28, 35], [42, 36]],
  courtyard: [24, 17, 28, 22],
  rooms: [['Wide horizon entry', 'public-circulation', [7, 2, 27, 12], [16, 8]],
    ['Ember procession court', 'ceremonial-space', [15, 14, 34, 27], [25, 23]],
    ['West gifts wing', 'offerings', [2, 20, 13, 35], [8, 26]],
    ['East readers gallery', 'reading', [36, 18, 51, 29], [42, 24]],
    ['Broad southern ember altar', 'altar', [23, 29, 35, 40], [29, 36]],
    ['Southeast vessels', 'records', [37, 29, 45, 40], [41, 35]]],
  links: [['public-circulation', 'ceremonial-space', 'two north procession doors'], ['ceremonial-space', 'offerings', 'west gifts openings'],
    ['ceremonial-space', 'reading', 'east gallery openings'], ['ceremonial-space', 'altar', 'south altar approach'],
    ['altar', 'records', 'screened vessels access']],
  ridges: [[6, 1, 28, 13, 'x', 2, 3], [1, 19, 14, 36, 'z', 2, 3], [35, 17, 52, 30, 'x', 2, 3],
    [22, 28, 36, 41, 'x', 2, 3], [36, 28, 46, 41, 'z', 2, 2]],
  signature: 'A long horizon entry reaches a central sky court. A far western gifts hall and broad east readers roof lead to a split altar and vessels wing.',
};

const hollowstar = {
  title: 'Hollowstar Traverse Temple', biome: 'snow', size: 'large', variation: 3, width: 45, depth: 51, entryX: 29,
  parts: [[22, 1, 43, 14], [14, 11, 34, 33], [2, 19, 18, 36], [30, 23, 43, 37], [10, 30, 34, 49]],
  partitions: [['z', 14, 22, 34, [28, 29]], ['x', 16, 19, 32, [23, 24, 28, 29]], ['x', 32, 23, 33, [26, 27]],
    ['z', 33, 10, 34, [19, 20, 27, 28]], ['z', 41, 10, 34, [18, 19, 26, 27]], ['x', 22, 42, 49, [45, 46]]],
  posts: [[25, 5], [30, 5], [35, 5], [40, 6], [25, 10], [31, 10], [37, 10], [40, 11],
    [18, 16], [23, 17], [30, 17], [19, 21], [25, 21], [29, 22], [20, 26], [24, 26], [29, 28], [22, 30],
    [6, 22], [12, 22], [6, 27], [11, 28], [6, 32], [12, 34], [35, 26], [39, 27], [35, 31], [39, 33],
    [14, 35], [20, 35], [25, 36], [30, 36], [15, 39], [22, 39], [29, 39], [14, 44], [19, 44],
    [16, 47], [20, 47], [26, 44], [30, 44], [26, 47], [30, 47]],
  fixtures: [[28, 6, 'winter register', table], [36, 8, 'arrival bench', seat],
    [23, 19, 'nave front bench', seat], [26, 25, 'vigil bench', seat], [25, 30, 'reader table', table],
    [8, 24, 'lamp oil desk', table], [9, 31, 'west provisions chest', chest],
    [36, 29, 'east texts counter', table], [39, 34, 'sealed records chest', chest],
    [19, 37, 'vestment table', table], [26, 39, 'antechamber bench', seat],
    [18, 46, 'hollowstar altar', altar], [28, 46, 'service vessels chest', chest]],
  decor: [[25, 4], [35, 9], [20, 18], [29, 21], [23, 28], [9, 26], [37, 32], [21, 38], [18, 45], [27, 46]],
  rooms: [['Northeast winter vestibule', 'public-circulation', [23, 2, 42, 13], [30, 8]],
    ['Deep traverse nave', 'ceremonial-space', [17, 15, 31, 32], [24, 24]],
    ['West lamp preparations', 'offerings', [3, 20, 15, 35], [8, 25]], ['East texts gallery', 'reading', [33, 24, 42, 36], [37, 29]],
    ['Covered south antechamber', 'vestments', [11, 34, 33, 40], [21, 37]],
    ['Southwest hollowstar altar', 'altar', [11, 42, 21, 48], [17, 45]], ['Southeast service stock', 'records', [23, 42, 33, 48], [28, 45]]],
  links: [['public-circulation', 'ceremonial-space', 'paired traverse entry'], ['ceremonial-space', 'offerings', 'two west doors'],
    ['ceremonial-space', 'reading', 'east archive door'], ['ceremonial-space', 'vestments', 'two south passages'],
    ['vestments', 'altar', 'west altar doors'], ['vestments', 'records', 'east stock doors'], ['altar', 'records', 'shared rear service']],
  ridges: [[22, 1, 43, 14, 'z', 2, 3], [16, 13, 32, 33, 'x', 2, 3], [2, 19, 16, 36, 'z', 2, 3],
    [32, 23, 43, 37, 'x', 2, 2], [10, 33, 34, 49, 'z', 2, 3]],
  signature: 'A crosswise entry turns into a deep winter nave with west lamp stores, an east archive, and a separate warm antechamber leading to the altar.',
};

const millcandle = {
  title: 'Millcandle Crosswater Temple', biome: 'temperate', size: 'large', variation: 5, width: 57, depth: 42, entryX: 19,
  parts: [[9, 1, 31, 13], [15, 9, 41, 28], [1, 18, 19, 32], [36, 15, 55, 28],
    [12, 29, 29, 40], [27, 24, 49, 38]],
  partitions: [['z', 13, 15, 31, [20, 21, 26, 27]], ['x', 17, 18, 28, [22, 23, 26, 27]],
    ['x', 39, 15, 28, [19, 20, 24, 25]], ['z', 29, 12, 29, [18, 19, 24, 25]],
    ['z', 28, 27, 49, [31, 32, 43, 44]], ['x', 38, 29, 38, [33, 34]]],
  posts: [[13, 5], [18, 5], [24, 5], [28, 6], [13, 9], [18, 9], [24, 9], [28, 10],
    [20, 15], [26, 15], [32, 15], [36, 16], [21, 20], [34, 21], [20, 25], [27, 25], [35, 25],
    [5, 21], [11, 21], [14, 21], [5, 26], [10, 27], [14, 28],
    [42, 17], [47, 18], [52, 19], [43, 22], [48, 22], [52, 24],
    [15, 32], [21, 32], [25, 33], [15, 37], [20, 37], [25, 37],
    [30, 31], [35, 31], [32, 35], [35, 36], [41, 31], [46, 31], [41, 35], [46, 35]],
  fixtures: [[18, 6, 'waterways register', table], [24, 7, 'road bench', seat],
    [21, 17, 'court bench', seat], [30, 24, 'candles table', table], [9, 23, 'mill gifts table', table],
    [12, 28, 'sealed flour offering chest', chest], [44, 20, 'texts table', table], [50, 23, 'texts chest', chest],
    [19, 34, 'waterside choir bench', seat], [23, 37, 'choir register', table],
    [33, 34, 'millcandle altar', altar], [42, 34, 'vessels desk', table], [45, 36, 'vessels chest', chest]],
  decor: [[12, 4], [26, 8], [20, 19], [26, 19], [32, 21], [8, 27], [46, 21], [20, 35], [33, 33], [44, 36]],
  courtyard: [24, 17, 32, 22],
  rooms: [['Broad mill road vestibule', 'public-circulation', [10, 2, 30, 12], [20, 8]],
    ['Crosswater open court', 'ceremonial-space', [18, 14, 38, 27], [27, 23]], ['West mill gifts', 'offerings', [2, 19, 16, 31], [9, 24]],
    ['East records and reading', 'reading', [40, 16, 54, 27], [45, 21]],
    ['Rear choir wing', 'choir', [13, 30, 27, 39], [19, 35]], ['South millcandle altar', 'altar', [28, 29, 37, 37], [32, 34]],
    ['Southeast vessel chamber', 'records', [39, 29, 48, 37], [42, 33]]],
  links: [['public-circulation', 'ceremonial-space', 'two road openings'], ['ceremonial-space', 'offerings', 'two west service doors'],
    ['ceremonial-space', 'reading', 'two east texts doors'], ['ceremonial-space', 'choir', 'rear choir approach'],
    ['ceremonial-space', 'altar', 'south altar gate'], ['altar', 'records', 'rear vessels access']],
  ridges: [[9, 1, 31, 13, 'x', 2, 3], [1, 18, 17, 32, 'z', 2, 3], [39, 15, 55, 28, 'x', 2, 3],
    [12, 29, 29, 40, 'x', 2, 3], [27, 28, 49, 38, 'z', 2, 3]],
  signature: 'A broad mill road vestibule meets an open court and side galleries. A lower choir and a separate altar ridge extend to the rear garden.',
};

export function buildDuskrootTemple() { return buildTemple(duskroot); }
export function buildShalechoirTemple() { return buildTemple(shalechoir); }
export function buildSnowcairnTemple() { return buildTemple(snowcairn); }
export function buildPearvesperTemple() { return buildTemple(pearvesper); }
export function buildDuskglassTemple() { return buildTemple(duskglass); }
export function buildCrownfernTemple() { return buildTemple(crownfern); }
export function buildRimevigilTemple() { return buildTemple(rimevigil); }
export function buildYewlitTemple() { return buildTemple(yewlit); }
export function buildEmberduneTemple() { return buildTemple(emberdune); }
export function buildHollowstarTemple() { return buildTemple(hollowstar); }
export function buildMillcandleTemple() { return buildTemple(millcandle); }

export function buildReleasedTempleCohort() {
  return [duskroot, shalechoir, snowcairn, pearvesper, duskglass, crownfern, rimevigil, yewlit, emberdune, hollowstar, millcandle]
    .map(buildTemple);
}
