import { buildTradePlan } from './workshops-and-markets.mjs';

const counter = 'pack5:086';
const display = 'pack5:087';
const table = 'pack4:059';
const bench = 'pack4:058';
const stock = 'pack4:057';

function buildTailor(spec) {
  const { width, depth, entryX, rooms, links, ...plan } = spec;
  const blueprint = buildTradePlan({
    ...plan, category: 'tailor', extents: { x: width, y: 13, z: depth },
    entry: [[entryX, 1], [entryX + 1, 1]],
    rooms: rooms.map(([name, uses, bounds, target]) => [name, [uses].flat(), bounds, target]),
    links: [['exterior', 'sales-floor', 'paired storefront doors'], ...links],
  });
  if (plan.courtyard) blueprint.roof.form = 'An open cloth yard under separate covered working wings';
  return blueprint;
}

const sandhem = {
  title: 'Sandhem Cloth Court', biome: 'desert', size: 'large', variation: 3, width: 46, depth: 38, entryX: 22,
  parts: [[12, 1, 33, 14], [8, 10, 35, 26], [1, 16, 13, 31], [31, 16, 44, 33], [13, 24, 29, 36]],
  partitions: [['z', 13, 12, 33, [21, 22]], ['x', 12, 16, 26, [20, 21]],
    ['x', 33, 16, 26, [20, 21]], ['z', 26, 13, 29, [19, 20, 24, 25]]],
  posts: [[15, 5], [20, 6], [25, 6], [29, 7], [17, 10], [24, 10], [29, 11],
    [16, 15], [19, 16], [23, 15], [28, 16], [15, 22], [20, 24], [25, 24], [29, 22],
    [4, 19], [8, 19], [5, 24], [9, 26], [7, 28], [36, 19], [40, 20], [37, 23], [40, 26], [38, 29],
    [17, 29], [22, 30], [26, 30], [18, 33], [25, 33]],
  fixtures: [[17, 7, 'sales counter', counter], [23, 6, 'fine cloth display', display], [29, 9, 'finished robe display', display],
    [16, 19, 'cloth inspection table', table], [29, 20, 'open yard garment rack', display],
    [6, 20, 'fitting seat', bench], [7, 25, 'fitting workbench', table], [8, 29, 'finished garment stock', stock],
    [37, 21, 'cutting table', table], [41, 25, 'pattern table', table], [39, 29, 'cloth roll chest', stock],
    [19, 30, 'receiving ledger', counter], [24, 32, 'stock chest', stock]],
  decor: [[14, 5], [21, 9], [27, 11], [16, 17], [21, 20], [26, 20], [6, 22], [36, 22], [41, 28], [20, 32]],
  rooms: [['North sales hall', ['sales-floor', 'service-counter'], [13, 2, 32, 12], [22, 8]],
    ['Open cloth inspection gallery', 'garment-display', [13, 14, 32, 25], [24, 22]],
    ['West fitting wing', 'fitting-area', [2, 17, 11, 30], [8, 23]],
    ['East cutting hall', 'workroom', [34, 17, 43, 32], [38, 24]],
    ['Rear stock yard room', 'work-stock', [14, 27, 28, 35], [22, 32]]],
  links: [['sales-floor', 'garment-display', 'court passage'], ['garment-display', 'fitting-area', 'west fitting doors'],
    ['garment-display', 'workroom', 'east workroom doors'], ['garment-display', 'work-stock', 'rear stock approaches']],
  courtyard: [20, 17, 27, 21],
  ridges: [[12, 1, 33, 14, 'x', 2, 3], [1, 16, 12, 31, 'x', 2, 2], [33, 16, 44, 33, 'z', 2, 3], [13, 26, 29, 36, 'z', 2, 2]],
  signature: 'A wide shaded showroom frames a sunny cloth inspection yard shared by fitting and cutting wings with separate eaves.',
};

const thornweave = {
  title: 'Thornweave Drapers Hall', biome: 'enchanted-forest', size: 'large', variation: 1, width: 45, depth: 40, entryX: 29,
  parts: [[23, 1, 41, 15], [14, 10, 33, 32], [2, 14, 17, 32], [29, 19, 43, 31], [11, 29, 31, 38]],
  partitions: [['x', 25, 10, 15, [11, 12]], ['x', 16, 14, 32, [19, 20, 26, 27]],
    ['x', 31, 19, 31, [22, 23]], ['z', 27, 2, 15, [8, 9]], ['z', 32, 11, 31, [20, 21, 26, 27]]],
  posts: [[26, 5], [30, 6], [35, 6], [38, 9], [29, 10], [34, 12], [18, 13], [22, 15], [20, 18],
    [24, 20], [28, 22], [19, 24], [24, 25], [28, 28], [21, 30], [6, 18], [10, 18],
    [6, 22], [11, 23], [13, 25], [6, 29], [11, 30], [36, 22], [40, 23], [35, 27], [40, 28],
    [15, 35], [20, 35], [25, 34], [28, 36]],
  fixtures: [[27, 6, 'cloth orders counter', counter], [34, 7, 'greenwood coat display', display], [38, 11, 'finished wrap display', display],
    [19, 17, 'garment and lining display', display], [24, 18, 'fabrics table', table], [26, 24, 'folded garment display', display],
    [7, 19, 'private fitting seat', bench], [10, 25, 'sizing table', table], [8, 29, 'fitting samples', stock],
    [35, 23, 'pattern and measurement table', table], [39, 26, 'large cloth cutting table', table],
    [17, 34, 'fabric stock table', table], [24, 35, 'fabric chest', stock], [28, 35, 'order reserve', stock]],
  decor: [[25, 4], [35, 9], [17, 16], [23, 22], [26, 26], [7, 23], [10, 28], [35, 21], [41, 27], [18, 36]],
  rooms: [['Northeast cloth orders', ['sales-floor', 'service-counter'], [26, 2, 40, 14], [31, 8]],
    ['Long sample gallery', 'garment-display', [17, 12, 30, 31], [23, 23]],
    ['Northwest fitting room', 'fitting-area', [3, 15, 15, 26], [9, 23]],
    ['West pattern samples', 'patterns', [3, 28, 15, 31], [9, 29]],
    ['East cutting room', 'workroom', [32, 20, 42, 30], [37, 25]],
    ['South fabric storage', 'work-stock', [12, 33, 30, 37], [22, 35]]],
  links: [['sales-floor', 'garment-display', 'offset gallery entry'], ['garment-display', 'fitting-area', 'two west openings'],
    ['fitting-area', 'patterns', 'sample room join'], ['garment-display', 'workroom', 'east cutting passage'],
    ['garment-display', 'work-stock', 'paired stock doors']],
  ridges: [[23, 1, 41, 15, 'x', 2, 3], [14, 14, 31, 32, 'x', 2, 3], [2, 14, 16, 32, 'z', 2, 3],
    [31, 19, 43, 31, 'z', 2, 2], [11, 32, 31, 38, 'x', 2, 1]],
  signature: 'A long sample gallery joins a two-room fitting wing to a separate cutting and clothes-stock wing below staggered forest gables.',
};

const reedstitch = {
  title: 'Reedstitch Fitting Cottage', biome: 'enchanted-forest', size: 'small', variation: 3, width: 32, depth: 34, entryX: 9,
  parts: [[3, 1, 17, 14], [9, 11, 25, 24], [22, 16, 30, 28], [8, 21, 20, 32]],
  partitions: [['z', 13, 9, 17, [12, 13]], ['x', 23, 16, 24, [19, 20]], ['z', 24, 8, 20, [14, 15]]],
  posts: [[6, 5], [10, 6], [14, 8], [12, 11], [13, 16], [16, 16], [20, 18], [16, 21],
    [20, 22], [26, 19], [26, 23], [27, 26], [12, 27], [16, 28], [14, 30]],
  fixtures: [[7, 6, 'village orders counter', counter], [13, 7, 'cloth display', display],
    [15, 18, 'stitched samples display', display], [20, 20, 'sizing samples', display],
    [26, 21, 'fitting bench', bench], [28, 25, 'fitting table', table], [12, 28, 'small sewing table', table],
    [16, 30, 'fabric stock', stock]],
  decor: [[5, 4], [15, 9], [13, 15], [18, 19], [25, 18], [28, 24], [11, 29]],
  rooms: [['North cottage storefront', ['sales-floor', 'service-counter'], [4, 2, 16, 12], [10, 8]],
    ['Compact sample floor', 'garment-display', [10, 14, 22, 23], [18, 17]],
    ['East fitting nook', 'fitting-area', [24, 17, 29, 27], [26, 22]],
    ['South sewing room', 'workroom', [9, 25, 19, 31], [14, 28]]],
  links: [['sales-floor', 'garment-display', 'shop sample passage'], ['garment-display', 'fitting-area', 'east fitting pair'],
    ['garment-display', 'workroom', 'sewing room pair']],
  ridges: [[3, 1, 17, 14, 'x', 2, 3], [10, 12, 23, 24, 'z', 2, 2], [23, 16, 30, 28, 'x', 2, 1],
    [8, 24, 20, 32, 'z', 2, 2]],
  signature: 'A small cottage with a crescent of offset eaves steps from a compact sample gallery into a side fitting nook and rear sewing room.',
};

const cliffseam = {
  title: 'Cliffseam Split Loom Shop', biome: 'mountain', size: 'medium', variation: 1, width: 41, depth: 34, entryX: 26,
  parts: [[20, 1, 37, 13], [10, 10, 29, 25], [1, 15, 14, 31], [26, 19, 39, 31]],
  partitions: [['x', 23, 10, 13, [11, 12]], ['x', 12, 15, 25, [18, 19]],
    ['x', 27, 19, 25, [21, 22]], ['z', 24, 1, 12, [7, 8]]],
  posts: [[24, 5], [28, 6], [33, 6], [32, 9], [28, 11], [15, 13], [19, 13], [22, 16],
    [16, 17], [16, 21], [21, 22], [25, 23], [5, 18], [9, 19], [9, 22], [5, 27], [9, 28],
    [31, 22], [35, 23], [32, 26], [36, 28]],
  fixtures: [[25, 6, 'front order counter', counter], [32, 7, 'warm cloth display', display], [34, 10, 'finished wool display', display],
    [18, 16, 'sample display', display], [23, 20, 'sample sorting table', table],
    [6, 18, 'fitting bench', bench], [7, 21, 'private fitting table', table], [7, 27, 'stock carriage chest', stock],
    [31, 23, 'wide cutting table', table], [35, 25, 'fabric cutting board', table], [37, 28, 'unfinished orders box', stock]],
  decor: [[22, 4], [33, 8], [14, 14], [22, 20], [18, 23], [6, 22], [9, 29], [30, 24], [34, 27]],
  rooms: [['East order storefront', ['sales-floor', 'service-counter'], [24, 2, 36, 12], [29, 8]],
    ['Wide central garment floor', 'garment-display', [13, 11, 26, 24], [20, 19]],
    ['West short fitting room', 'fitting-area', [2, 16, 11, 23], [8, 21]],
    ['West stock annex', 'work-stock', [2, 25, 13, 30], [8, 27]],
    ['Southeast double cutting tables', 'workroom', [28, 20, 38, 30], [33, 25]]],
  links: [['sales-floor', 'garment-display', 'offset gallery opening'], ['garment-display', 'fitting-area', 'west fitting approach'],
    ['fitting-area', 'work-stock', 'stock annex door'], ['garment-display', 'workroom', 'cutting room approach']],
  ridges: [[20, 1, 37, 13, 'x', 2, 3], [11, 10, 27, 25, 'z', 2, 3],
    [1, 15, 12, 31, 'x', 2, 2], [27, 19, 39, 31, 'x', 2, 3]],
  signature: 'An east ordering pavilion crosses a wide sample room and splits west fitting and stock from a southeast cutting room under two long ridges.',
};

const snowbobbin = {
  title: 'Snowbobbin Winter Clothing House', biome: 'snow', size: 'large', variation: 2, width: 44, depth: 41, entryX: 15,
  parts: [[7, 1, 25, 15], [13, 12, 34, 31], [2, 17, 17, 33], [31, 18, 42, 33], [16, 28, 33, 39]],
  partitions: [['z', 14, 13, 25, [17, 18]], ['x', 15, 17, 31, [21, 22]],
    ['x', 32, 18, 31, [23, 24]], ['z', 26, 2, 14, [8, 9]], ['z', 31, 16, 33, [22, 23, 27, 28]]],
  posts: [[10, 5], [15, 6], [20, 6], [22, 10], [12, 10], [17, 12],
    [18, 18], [23, 17], [27, 18], [29, 22], [19, 22], [25, 25], [20, 28], [27, 29],
    [5, 20], [9, 20], [12, 22], [6, 24], [7, 29], [12, 30],
    [35, 20], [38, 22], [39, 25], [35, 27], [38, 30], [20, 34], [24, 34], [28, 34], [30, 37]],
  fixtures: [[11, 6, 'covered order desk', counter], [18, 8, 'winter garments case', display], [21, 11, 'waiting bench', bench],
    [20, 19, 'winter layers display', display], [26, 22, 'winter garment rack', display], [22, 27, 'alteration table', table],
    [7, 21, 'fitting seat', bench], [9, 24, 'measurements counter', counter], [9, 29, 'winter fitting stock', stock],
    [36, 23, 'first cutting table', table], [38, 26, 'second cutting table', table], [37, 31, 'cut cloth stock', stock],
    [22, 35, 'clothing order assembly', table], [28, 36, 'finish and dispatch chest', stock]],
  decor: [[9, 4], [18, 10], [17, 17], [24, 21], [26, 27], [5, 22], [8, 28], [34, 23], [39, 28], [25, 35]],
  rooms: [['Sheltered order lobby', ['sales-floor', 'service-counter'], [8, 2, 24, 13], [16, 9]],
    ['Large enclosed winter garments hall', 'garment-display', [16, 15, 31, 30], [25, 23]],
    ['West private fitting hall', 'fitting-area', [3, 18, 14, 25], [9, 23]],
    ['West fitting stock room', 'work-stock', [3, 27, 14, 32], [10, 29]],
    ['East heated cutting wing', 'workroom', [33, 19, 41, 32], [37, 25]],
    ['South completed orders room', 'dispatch', [17, 32, 32, 38], [25, 36]]],
  links: [['sales-floor', 'garment-display', 'windbreak doors'], ['garment-display', 'fitting-area', 'west fitting doors'],
    ['fitting-area', 'work-stock', 'rear fitting stock doors'], ['garment-display', 'workroom', 'east cutting passage'],
    ['garment-display', 'dispatch', 'rear dispatch connection']],
  ridges: [[7, 1, 25, 15, 'x', 2, 3], [13, 14, 32, 31, 'x', 2, 3], [2, 17, 15, 33, 'z', 2, 3],
    [32, 18, 42, 33, 'x', 2, 2], [16, 31, 33, 39, 'x', 2, 3]],
  signature: 'Four overlapping roof ridges enclose a long winter showroom, a private fitting wing, and separate cutting and dispatch rooms.',
};

const woolwind = {
  title: 'Woolwind Alteration House', biome: 'snow', size: 'medium', variation: 3, width: 34, depth: 39, entryX: 22,
  parts: [[17, 1, 32, 13], [14, 8, 29, 27], [2, 13, 18, 26], [8, 23, 24, 37]],
  partitions: [['z', 12, 17, 29, [23, 24]], ['x', 16, 13, 26, [17, 18]],
    ['z', 21, 2, 15, [8, 9]], ['z', 27, 14, 24, [19, 20]], ['x', 15, 28, 37, [32, 33]]],
  posts: [[20, 5], [24, 6], [28, 6], [26, 10], [19, 10], [19, 15], [24, 16], [27, 18],
    [22, 21], [26, 23], [19, 24], [6, 16], [10, 16], [12, 19], [7, 23], [11, 24],
    [11, 29], [12, 34], [19, 30], [21, 33], [19, 35]],
  fixtures: [[21, 6, 'winter alteration counter', counter], [27, 7, 'outerwear display', display], [30, 10, 'entry waiting seat', bench],
    [20, 17, 'fit samples display', display], [25, 19, 'garment sorting bench', table], [23, 24, 'repair display', display],
    [6, 17, 'fitting seat', bench], [11, 18, 'measure table', table], [9, 24, 'fitting stock chest', stock],
    [12, 31, 'completed orders counter', counter], [19, 31, 'alteration bench', table], [21, 34, 'unfinished wool chest', stock]],
  decor: [[19, 3], [24, 9], [18, 14], [22, 18], [25, 22], [7, 19], [12, 23], [10, 30], [20, 35]],
  rooms: [['Sheltered clothes orders', ['sales-floor', 'service-counter'], [18, 2, 31, 11], [24, 8]],
    ['Long sample and repair gallery', 'garment-display', [17, 13, 28, 26], [22, 20]],
    ['West fitting chamber', 'fitting-area', [3, 14, 15, 20], [9, 18]],
    ['West measurement stock', 'work-stock', [3, 22, 15, 25], [9, 23]],
    ['South repair and alteration floor', 'workroom', [16, 28, 23, 36], [20, 33]],
    ['Southwest collection alcove', 'dispatch', [9, 28, 14, 36], [11, 32]]],
  links: [['sales-floor', 'garment-display', 'windbreak entry'], ['garment-display', 'fitting-area', 'west fitting doors'],
    ['fitting-area', 'work-stock', 'stockroom pair'], ['garment-display', 'workroom', 'south workroom doors'],
    ['workroom', 'dispatch', 'side collection opening']],
  ridges: [[17, 1, 32, 13, 'x', 2, 3], [15, 12, 29, 27, 'x', 2, 3], [2, 13, 16, 26, 'z', 2, 2],
    [8, 27, 24, 37, 'z', 2, 2]],
  signature: 'A long roof shelters the sample hall and bends into separate fitting, alteration and collection bays around two offsets.',
};

export function buildSandhemTailor() { return buildTailor(sandhem); }
export function buildThornweaveTailor() { return buildTailor(thornweave); }
export function buildReedstitchTailor() { return buildTailor(reedstitch); }
export function buildCliffseamTailor() { return buildTailor(cliffseam); }
export function buildSnowbobbinTailor() { return buildTailor(snowbobbin); }
export function buildWoolwindTailor() { return buildTailor(woolwind); }

export function buildRegionalTailorCohort() {
  return [sandhem, thornweave, reedstitch, cliffseam, snowbobbin, woolwind].map(buildTailor);
}
