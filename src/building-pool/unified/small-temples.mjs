import { buildTradePlan } from './workshops-and-markets.mjs';

const bench = 'pack4:058';
const table = 'pack4:059';
const crate = 'pack4:057';
const altar = 'pack1:002';

function compileTemple(spec) {
  const { width, depth, entrance: [x, z], spaces, connections, ...plan } = spec;
  return buildTradePlan({
    ...plan, category: 'temple', size: 'small', extents: { x: width, y: 13, z: depth },
    entry: [[x, z], [x + 1, z]],
    rooms: spaces.map(([name, use, bounds, route]) => [name, [use], bounds, route]),
    links: [['exterior', 'public-circulation', 'north paired doors'],
      ...connections.map(([from, to, label]) => [from, to, label ?? 'paired hall threshold'])],
  });
}

const dunesignet = {
  biome: 'desert', variation: 5, title: 'Dunesignet Procession Court',
  width: 37, depth: 35, entrance: [9, 1],
  parts: [[3, 1, 16, 13], [5, 10, 28, 24], [24, 18, 35, 30], [8, 22, 20, 33]],
  partitions: [['z', 13, 5, 16, [9, 10]], ['x', 25, 18, 24, [20, 21]], ['z', 24, 8, 20, [13, 14]]],
  posts: [[6, 5], [12, 6], [11, 10], [9, 16], [13, 17], [20, 13], [24, 15], [23, 21],
    [11, 21], [16, 22], [28, 22], [32, 23], [28, 26], [32, 27], [12, 27], [17, 28], [15, 31]],
  fixtures: [[7, 6, 'pilgrim seat', bench], [12, 8, 'entry table', table], [11, 18, 'court seat', bench],
    [22, 20, 'offering table', table], [28, 23, 'offering cabinet', crate], [31, 26, 'processional altar', altar],
    [11, 29, 'record table', table], [17, 30, 'sealed records', crate]],
  decor: [[5, 4], [13, 9], [14, 16], [19, 18], [17, 21], [30, 21], [13, 29]],
  spaces: [['Sheltered procession entrance', 'public-circulation', [4, 2, 15, 12], [10, 8]],
    ['Open sandstone court', 'ceremonial-space', [6, 14, 24, 23], [16, 18]],
    ['East processional altar', 'altar', [26, 19, 34, 29], [30, 24]],
    ['South offering records', 'records', [9, 25, 19, 32], [14, 28]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'altar', 'east procession doors'], ['ceremonial-space', 'records']],
  courtyard: [14, 16, 19, 20],
  signature: 'A long northern screen bends toward an open sandstone court and a raised-roof eastern altar.',
  ridges: [[3, 1, 16, 13, 'x', 2, 2], [25, 18, 35, 30, 'z', 2, 3], [8, 24, 20, 33, 'x', 2, 2]],
};

const ferncorona = {
  biome: 'enchanted-forest', variation: 2, title: 'Ferncorona Lantern Shrine',
  width: 35, depth: 34, entrance: [24, 1],
  parts: [[18, 1, 33, 14], [7, 10, 23, 22], [2, 16, 15, 29], [20, 20, 30, 32]],
  partitions: [['x', 20, 10, 14, [11, 12]], ['x', 13, 16, 22, [18, 19]], ['z', 21, 20, 23, [21, 22]]],
  posts: [[22, 5], [27, 6], [29, 10], [23, 10], [11, 13], [15, 13], [17, 17],
    [6, 19], [8, 24], [11, 25], [23, 25], [27, 24], [26, 29]],
  fixtures: [[21, 5, 'welcome bench', bench], [29, 7, 'arrival offerings table', table], [16, 16, 'lit reading bench', bench],
    [9, 20, 'fern offerings table', table], [5, 24, 'fern votive chest', crate], [24, 28, 'lantern altar', altar],
    [28, 27, 'service bench', bench]],
  decor: [[24, 4], [30, 8], [15, 15], [15, 19], [5, 21], [11, 23], [23, 27], [27, 30]],
  spaces: [['Northeast arrival pavilion', 'public-circulation', [21, 2, 32, 13], [25, 8]],
    ['Fern lantern hall', 'ceremonial-space', [14, 11, 19, 21], [16, 19]],
    ['West votive wing', 'votive-preparation', [3, 17, 12, 28], [8, 23]],
    ['South lantern altar', 'altar', [21, 22, 29, 31], [25, 26]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'votive-preparation'], ['ceremonial-space', 'altar']],
  signature: 'A recessed northeast entrance joins a central lantern hall with two dark timber wings on different roof lines.',
  ridges: [[19, 1, 33, 14, 'z', 2, 2], [2, 16, 15, 29, 'x', 2, 3], [20, 22, 30, 32, 'x', 2, 2]],
};

const moonreed = {
  biome: 'enchanted-forest', variation: 3, title: 'Moonreed Glade Sanctuary',
  width: 38, depth: 34, entrance: [14, 1],
  parts: [[8, 1, 23, 12], [11, 9, 27, 25], [1, 13, 14, 23], [25, 17, 36, 31], [8, 23, 20, 32]],
  partitions: [['z', 12, 11, 23, [15, 16]], ['x', 13, 13, 23, [17, 18]],
    ['x', 26, 17, 25, [20, 21]], ['z', 24, 11, 20, [15, 16]]],
  posts: [[12, 5], [18, 5], [17, 9], [21, 9], [5, 16], [7, 19], [10, 20], [15, 15],
    [18, 21], [23, 21], [23, 15], [29, 20], [32, 22], [31, 26], [33, 28],
    [12, 27], [17, 27], [15, 30]],
  fixtures: [[11, 5, 'pilgrim bench', bench], [20, 7, 'welcome table', table], [15, 18, 'open court seat', bench],
    [6, 17, 'reed offering table', table], [10, 21, 'reed storage', crate], [31, 28, 'crystal glade altar', altar],
    [13, 28, 'south reading table', table]],
  decor: [[10, 3], [20, 8], [18, 17], [21, 19], [23, 17], [5, 20], [34, 23], [16, 29]],
  spaces: [['North reed porch', 'public-circulation', [9, 2, 22, 11], [15, 7]],
    ['Open glade terrace', 'ceremonial-space', [14, 13, 25, 23], [20, 19]],
    ['West offerings room', 'offerings', [2, 14, 12, 22], [8, 18]],
    ['East crystal altar', 'altar', [27, 18, 35, 30], [30, 25]],
    ['South reading room', 'reading', [9, 25, 19, 31], [15, 27]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'offerings'], ['ceremonial-space', 'altar'], ['ceremonial-space', 'reading']],
  courtyard: [17, 16, 22, 20],
  signature: 'A green courtyard receives visitors from a recessed porch and opens to an offset altar among three smaller covered wings.',
  ridges: [[8, 1, 23, 12, 'x', 2, 3], [25, 17, 36, 31, 'z', 2, 3], [8, 24, 20, 32, 'x', 2, 2]],
};

const cragveil = {
  biome: 'mountain', variation: 4, title: 'Cragveil Summit Temple',
  width: 38, depth: 32, entrance: [16, 1],
  parts: [[9, 1, 25, 11], [4, 9, 23, 23], [20, 11, 35, 22], [12, 20, 30, 30]],
  partitions: [['z', 11, 9, 25, [15, 16]], ['x', 21, 12, 22, [15, 16]], ['z', 22, 12, 30, [19, 20, 24, 25]]],
  posts: [[12, 5], [17, 6], [22, 6], [8, 13], [13, 14], [17, 16], [9, 18], [14, 20],
    [24, 14], [28, 15], [32, 15], [26, 19], [32, 19], [16, 25], [21, 27], [26, 26]],
  fixtures: [[13, 4, 'north arrival seat', bench], [23, 8, 'entry aide', table],
    [11, 15, 'nave seat', bench], [13, 18, 'nave seat', bench], [26, 15, 'votive register', table],
    [30, 18, 'votive chest', crate], [22, 26, 'summit altar', altar], [16, 28, 'altar bench', bench]],
  decor: [[11, 3], [23, 7], [7, 16], [17, 18], [28, 14], [31, 20], [19, 27], [27, 27]],
  spaces: [['North stone narthex', 'public-circulation', [10, 2, 24, 10], [16, 7]],
    ['West summit nave', 'ceremonial-space', [5, 12, 20, 21], [15, 17]],
    ['East registry', 'votive-preparation', [22, 12, 34, 21], [29, 17]],
    ['Southern summit altar', 'altar', [13, 23, 29, 29], [21, 25]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'votive-preparation'], ['ceremonial-space', 'altar']],
  signature: 'A closed stone temple with twin rear passages between a broad nave, east registry and elevated altar roof.',
  ridges: [[9, 1, 25, 11, 'z', 2, 2], [4, 11, 21, 22, 'x', 2, 3], [12, 22, 30, 30, 'x', 2, 3]],
};

const stoneflute = {
  biome: 'mountain', variation: 5, title: 'Stoneflute Switchback Shrine',
  width: 30, depth: 38, entrance: [9, 1],
  parts: [[3, 1, 16, 13], [10, 10, 22, 24], [2, 18, 14, 32], [18, 22, 28, 36]],
  partitions: [['z', 13, 10, 16, [12, 13]], ['x', 12, 18, 24, [20, 21]], ['z', 24, 18, 22, [19, 20]]],
  posts: [[6, 5], [12, 5], [6, 9], [16, 15], [18, 19], [16, 22], [20, 21],
    [6, 22], [8, 25], [5, 28], [11, 29], [21, 28], [25, 28], [22, 32], [24, 34]],
  fixtures: [[7, 6, 'arrival bench', bench], [12, 8, 'wind shelf', table], [17, 20, 'court offering seat', bench],
    [6, 24, 'preparation table', table], [10, 28, 'preparation chest', crate],
    [23, 32, 'ridge altar', altar], [20, 30, 'altar bench', bench]],
  decor: [[5, 3], [13, 7], [14, 17], [18, 17], [8, 21], [5, 30], [23, 29], [24, 33]],
  spaces: [['North switchback entry', 'public-circulation', [4, 2, 15, 12], [10, 8]],
    ['Open rock court', 'ceremonial-space', [13, 14, 21, 23], [17, 17]],
    ['West preparation wing', 'preparation', [3, 19, 11, 31], [8, 23]],
    ['High southeast altar', 'altar', [19, 25, 27, 35], [23, 30]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'preparation'], ['ceremonial-space', 'altar']],
  courtyard: [14, 16, 19, 18],
  signature: 'A narrow processional route turns around a true open rock court, below a tall offset altar roof.',
  ridges: [[3, 1, 16, 13, 'z', 2, 2], [2, 18, 14, 32, 'x', 2, 3], [18, 24, 28, 36, 'z', 2, 3]],
};

const whitespur = {
  biome: 'snow', variation: 4, title: 'Whitespur Winter Temple',
  width: 36, depth: 36, entrance: [19, 1],
  parts: [[12, 1, 26, 14], [5, 11, 28, 23], [1, 17, 14, 29], [20, 20, 34, 34]],
  partitions: [['z', 14, 12, 26, [18, 19]], ['x', 12, 17, 23, [20, 21]], ['z', 23, 20, 28, [23, 24]]],
  posts: [[15, 5], [20, 6], [23, 8], [16, 10], [8, 14], [11, 15], [17, 17], [22, 17],
    [25, 18], [8, 21], [5, 24], [8, 26], [24, 26], [28, 25], [31, 27], [26, 30], [30, 31]],
  fixtures: [[15, 7, 'warming bench', bench], [22, 5, 'winter register', table],
    [14, 16, 'nave bench', bench], [20, 19, 'nave bench', bench], [7, 23, 'linen chest', crate],
    [6, 26, 'linen bench', bench], [26, 28, 'winter altar', altar], [30, 30, 'altar-side bench', bench]],
  decor: [[14, 4], [24, 10], [9, 13], [20, 16], [24, 20], [5, 20], [22, 28], [31, 30]],
  spaces: [['Enclosed warming entry', 'public-circulation', [13, 2, 25, 13], [19, 8]],
    ['Crosswise winter nave', 'ceremonial-space', [13, 15, 27, 22], [18, 19]],
    ['West linen gallery', 'linen-storage', [2, 18, 11, 28], [7, 25]],
    ['Southeast winter altar', 'altar', [21, 24, 33, 33], [27, 29]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'linen-storage'], ['ceremonial-space', 'altar']],
  signature: 'A winter vestibule, broad enclosed nave and southeast altar wing share three steep snow-shedding roof masses.',
  ridges: [[12, 1, 26, 14, 'x', 2, 3], [5, 11, 28, 23, 'z', 2, 3], [20, 23, 34, 34, 'x', 2, 3]],
};

const rosequartz = {
  biome: 'temperate', variation: 4, title: 'Rosequartz Wayside Sanctuary',
  width: 38, depth: 31, entrance: [11, 1],
  parts: [[4, 1, 18, 12], [6, 9, 27, 22], [23, 13, 36, 24], [9, 20, 21, 29]],
  partitions: [['z', 12, 6, 18, [10, 11]], ['x', 25, 13, 22, [16, 17]], ['z', 22, 9, 21, [14, 15]]],
  posts: [[8, 5], [14, 6], [10, 9], [9, 15], [13, 15], [15, 19], [21, 13], [22, 18],
    [28, 15], [31, 17], [33, 21], [29, 21], [12, 25], [17, 25], [15, 27]],
  fixtures: [[9, 6, 'wayside bench', bench], [14, 5, 'offering record', table], [11, 17, 'court bench', bench],
    [20, 17, 'court bench', bench], [28, 17, 'east altar preparation', table], [32, 19, 'quartz altar', altar],
    [15, 25, 'south storage chest', crate]],
  decor: [[7, 3], [13, 8], [15, 15], [17, 18], [22, 14], [27, 15], [34, 18], [17, 27]],
  spaces: [['North wayside arrival hall', 'public-circulation', [5, 2, 17, 11], [11, 8]],
    ['Open roadside court', 'ceremonial-space', [7, 13, 24, 21], [17, 17]],
    ['East quartz altar', 'altar', [26, 14, 35, 23], [31, 18]],
    ['South vestry', 'vestry', [10, 23, 20, 28], [15, 26]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'altar'], ['ceremonial-space', 'vestry']],
  courtyard: [14, 15, 19, 18],
  signature: 'A wayside entrance opens to an off-center court, a long east altar and a low, separately roofed vestry.',
  ridges: [[4, 1, 18, 12, 'x', 2, 2], [23, 13, 36, 24, 'z', 2, 3], [9, 22, 21, 29, 'x', 2, 2]],
};

const meadowhymn = {
  biome: 'temperate', variation: 5, title: 'Meadowhymn Cross-Aisle Chapel',
  width: 35, depth: 39, entrance: [21, 1],
  parts: [[16, 1, 31, 12], [9, 9, 25, 24], [2, 15, 14, 27], [12, 22, 26, 37], [23, 27, 33, 34]],
  partitions: [['z', 12, 16, 25, [20, 21]], ['x', 13, 15, 24, [19, 20]],
    ['z', 24, 12, 26, [17, 18]], ['x', 25, 27, 34, [29, 30]]],
  posts: [[19, 5], [24, 5], [28, 7], [18, 9], [12, 13], [18, 15], [21, 16], [17, 19],
    [21, 22], [5, 18], [8, 22], [10, 24], [16, 27], [20, 28], [16, 32], [20, 34],
    [28, 29], [29, 32]],
  fixtures: [[20, 5, 'narthex bench', bench], [26, 6, 'attendant table', table],
    [15, 17, 'cross aisle bench', bench], [20, 20, 'cross aisle bench', bench],
    [6, 21, 'west choir bench', bench], [9, 24, 'choir register', table],
    [18, 34, 'meadow altar', altar], [23, 31, 'altar bench', bench], [30, 29, 'vestry chest', crate]],
  decor: [[18, 4], [28, 8], [12, 15], [22, 18], [6, 17], [10, 25], [14, 31], [23, 33], [31, 31]],
  spaces: [['East recessed narthex', 'public-circulation', [17, 2, 30, 11], [22, 8]],
    ['Central cross aisle', 'ceremonial-space', [14, 13, 24, 23], [18, 18]],
    ['West choir wing', 'choir', [3, 16, 12, 26], [7, 23]],
    ['Long south chancel', 'altar', [13, 25, 24, 36], [19, 32]],
    ['East vestry', 'vestry', [26, 28, 32, 33], [28, 31]]],
  connections: [['public-circulation', 'ceremonial-space'], ['ceremonial-space', 'choir'], ['ceremonial-space', 'altar'], ['altar', 'vestry']],
  signature: 'An enclosed, long chancel is flanked by a raised west choir gable and a separate east vestry.',
  ridges: [[16, 1, 31, 12, 'x', 2, 2], [2, 15, 14, 27, 'z', 2, 2], [12, 22, 26, 37, 'x', 2, 3]],
};

export function buildDunesignetTemple() { return compileTemple(dunesignet); }
export function buildFerncoronaTemple() { return compileTemple(ferncorona); }
export function buildMoonreedTemple() { return compileTemple(moonreed); }
export function buildCragveilTemple() { return compileTemple(cragveil); }
export function buildStonefluteTemple() { return compileTemple(stoneflute); }
export function buildWhitespurTemple() { return compileTemple(whitespur); }
export function buildRosequartzTemple() { return compileTemple(rosequartz); }
export function buildMeadowhymnTemple() { return compileTemple(meadowhymn); }

export function buildSmallTempleCohort() {
  return [dunesignet, ferncorona, moonreed, cragveil, stoneflute, whitespur, rosequartz, meadowhymn].map(compileTemple);
}
