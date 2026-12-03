import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels, hearthsDeckDistances } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { buildBrumewickSnowHouseDoorOverlay, buildSiltarchLanternInnDoorOverlay } from '../../src/building-pool/unified/housing-hospitality-originals.mjs';
import { buildRegionalSmallHouseOverlays } from '../../src/building-pool/unified/regional-small-houses.mjs';
import { buildCourtsAndHallsOverlays } from '../../src/building-pool/unified/regional-courts-and-halls.mjs';
import { buildHospitalityCourtyardOverlays } from '../../src/building-pool/unified/hospitality-courtyards.mjs';
import { buildInnTavernOverlays } from '../../src/building-pool/unified/inns-and-taverns.mjs';
import { buildGuesthouseTaproomOverlays } from '../../src/building-pool/unified/guesthouses-and-taprooms.mjs';
import { buildPearbarrowHouseOverlays } from '../../src/building-pool/unified/pearbarrow-house.mjs';
import { buildWinterTemperateLargeHouseOverlays } from '../../src/building-pool/unified/winter-and-temperate-large-houses.mjs';
import { buildTaluskeepHouseOverlays } from '../../src/building-pool/unified/taluskeep-house.mjs';
import { buildHighlandWinterLargeHouseOverlays } from '../../src/building-pool/unified/highland-and-winter-large-houses.mjs';
import { buildLargeDesertWoodlandHouseOverlays } from '../../src/building-pool/unified/desert-and-woodland-large-houses.mjs';
import { buildTemperateMediumDwellingOverlays } from '../../src/building-pool/unified/temperate-medium-dwellings.mjs';
import { buildMountainSnowDwellingOverlays } from '../../src/building-pool/unified/mountain-and-snow-dwellings.mjs';
import { buildDesertWoodlandDwellingOverlays } from '../../src/building-pool/unified/desert-and-woodland-dwellings.mjs';
import { buildMediumDwellingOverlays } from '../../src/building-pool/unified/medium-dwellings.mjs';
import { buildSmallDwellingOverlays } from '../../src/building-pool/unified/small-dwellings.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { gradeHearthTestPad, planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const rows = [];
const regionalSites = {
  desert: { origin: [353, 12, -43], turns: 3 },
  'enchanted-forest': { origin: [-32, 11, -511], turns: 3 },
  mountain: { origin: [-545, 17, 128], turns: 0 },
  temperate: { origin: [91, 11, 36], turns: 0 },
};

const courtSites = {
  desert: { origin: [357, 11, -43], turns: 3 },
  'enchanted-forest': { origin: [-28, 10, -511], turns: 2 },
  mountain: { origin: [-545, 17, 128], turns: 0 },
  snow: { origin: [-162, 10, 630], turns: 0 },
  temperate: { origin: [95, 11, 36], turns: 0 },
};
const hospitalitySites = {
  desert: { origin: [353, 12, -43], turns: 3 },
  'enchanted-forest': { origin: [-28, 10, -515], turns: 3 },
  mountain: { origin: [-545, 17, 128], turns: 0 },
  snow: { origin: [-158, 11, 626], turns: 0 },
  temperate: { origin: [95, 11, 36], turns: 0 },
};
const innTavernSites = {
  'r1:inn:enchanted-forest:small:005': { origin: [72, 10, -395], turns: 1 },
  'r1:inn:mountain:medium:002': { origin: [-553, 17, 120], turns: 2 },
  'r1:inn:snow:medium:005': { origin: [-74, 10, 506], turns: 0 },
  'r1:inn:temperate:medium:004': { origin: [95, 11, 36], turns: 0 },
  'r1:tavern:desert:medium:001': { origin: [731, 11, 7], turns: 0 },
  'r1:tavern:temperate:large:002': { origin: [95, 11, 36], turns: 0 },
};
const guesthouseTaproomSites = {
  'r1:inn:enchanted-forest:medium:004': { origin: [-40, 10, -395], turns: 2 },
  'r1:inn:mountain:medium:003': { origin: [-553, 17, 128], turns: 0 },
  'r1:inn:mountain:medium:004': { origin: [-545, 17, 128], turns: 0 },
  'r1:inn:snow:large:003': { origin: [-66, 10, 498], turns: 3 },
  'r1:tavern:desert:large:001': { origin: [361, 11, -137], turns: 1, graded: true },
  'r1:tavern:desert:large:002': { origin: [341, 12, -27], turns: 0 },
  'r1:tavern:snow:medium:001': { origin: [-74, 10, 506], turns: 0 },
};
const dwellingSites = {
  'r1:house:desert:small:015': { origin: [739, 10, 215], turns: 3 },
  'r1:house:desert:small:016': { origin: [739, 11, 199], turns: 1 },
  'r1:house:enchanted-forest:small:014': { origin: [-176, 8, -395], turns: 0 },
  'r1:house:enchanted-forest:small:017': { origin: [-40, 10, -379], turns: 2 },
  'r1:house:enchanted-forest:small:018': { origin: [72, 10, -395], turns: 2 },
  'r1:house:enchanted-forest:small:020': { origin: [-40, 10, -395], turns: 2 },
  'r1:house:mountain:small:016': { origin: [-441, 12, 128], turns: 1 },
  'r1:house:mountain:small:017': { origin: [-545, 17, 128], turns: 0 },
  'r1:house:snow:small:015': { origin: [-74, 10, 514], turns: 0 },
};
const mediumDwellingSites = {
  'r1:house:desert:medium:010': { origin: [731, 11, 7], turns: 0 },
  'r1:house:desert:medium:011': { origin: [349, 12, -27], turns: 2 },
  'r1:house:enchanted-forest:medium:012': { origin: [72, 10, -395], turns: 1 },
  'r1:house:enchanted-forest:medium:013': { origin: [-40, 10, -395], turns: 3 },
  'r1:house:mountain:medium:010': { origin: [-553, 17, 120], turns: 2 },
  'r1:house:mountain:medium:011': { origin: [-545, 17, 128], turns: 3 },
  'r1:house:snow:medium:012': { origin: [-74, 10, 506], turns: 3 },
  'r1:house:snow:medium:013': { origin: [-50, 9, 482], turns: 3 },
  'r1:house:temperate:medium:011': { origin: [87, 10, 124], turns: 3 },
};
const desertWoodlandSites = {
  'r1:house:desert:medium:014': { origin: [731, 11, 3], turns: 0 },
  'r1:house:desert:medium:015': { origin: [347, 12, -39], turns: 1 },
  'r1:house:desert:medium:018': { origin: [472, 10, 0], turns: 3 },
  'r1:house:desert:medium:019': { origin: [339, 12, -25], turns: 0 },
  'r1:house:enchanted-forest:medium:001': { origin: [102, 10, -379], turns: 2 },
  'r1:house:enchanted-forest:medium:015': { origin: [94, 10, -379], turns: 2 },
  'r1:house:enchanted-forest:medium:016': { origin: [78, 10, -379], turns: 1 },
  'r1:house:enchanted-forest:medium:017': { origin: [70, 10, -395], turns: 1 },
  'r1:house:mountain:medium:015': { origin: [-553, 17, 128], turns: 0 },
};
const mountainSnowSites = {
  'r1:house:mountain:medium:016': { origin: [-553, 17, 120], turns: 0 },
  'r1:house:mountain:medium:018': { origin: [-553, 17, 144], turns: 0 },
  'r1:house:mountain:medium:019': { origin: [-545, 17, 136], turns: 3 },
  'r1:house:snow:medium:001': { origin: [-50, 9, 482], turns: 2 },
  'r1:house:snow:medium:014': { origin: [-66, 10, 498], turns: 3 },
  'r1:house:snow:medium:017': { origin: [-66, 10, 498], turns: 3 },
  'r1:house:snow:medium:018': { origin: [-50, 9, 482], turns: 2 },
  'r1:house:snow:medium:020': { origin: [-66, 10, 506], turns: 3 },
};
const temperateMediumSites = {
  'r1:house:temperate:medium:012': { origin: [-584, 10, -436], turns: 3 },
  'r1:house:temperate:medium:015': { origin: [-416, 9, -540], turns: 0 },
  'r1:house:temperate:medium:016': { origin: [-584, 10, -444], turns: 0 },
  'r1:house:temperate:medium:018': { origin: [87, 11, 36], turns: 0 },
  'r1:house:temperate:medium:019': { origin: [-568, 10, -412], turns: 2 },
  'r1:house:temperate:medium:020': { origin: [-73, 9, 100], turns: 3 },
};
const largeDesertWoodlandSites = {
  'r1:house:desert:large:001': { origin: [731, 13, 7], turns: 1, graded: true },
  'r1:house:desert:large:012': { origin: [405, 9, -72], turns: 1, graded: true },
  'r1:house:desert:large:013': { origin: [361, 9, -137], turns: 1, graded: true },
  'r1:house:desert:large:014': { origin: [731, 14, 7], turns: 1, graded: true },
  'r1:house:desert:large:017': { origin: [731, 15, 7], turns: 1, graded: true },
  'r1:house:desert:large:018': { origin: [731, 9, 7], turns: 1, graded: true },
  'r1:house:enchanted-forest:large:011': { origin: [86, 10, -379], turns: 0 },
  'r1:house:enchanted-forest:large:012': { origin: [78, 10, -379], turns: 0 },
  'r1:house:enchanted-forest:large:015': { origin: [94, 10, -379], turns: 0 },
};
const largeHighlandWinterSites = {
  'r1:house:enchanted-forest:large:016': { origin: [86, 10, -379], turns: 0 },
  'r1:house:mountain:large:001': { origin: [-553, 17, 136], turns: 0 },
  'r1:house:mountain:large:013': { origin: [-549, 17, 128], turns: 3, maxFoundationCells: 3440 },
  'r1:house:mountain:large:014': { origin: [-433, 17, -24], turns: 0, maxFoundationCells: 4492 },
  'r1:house:mountain:large:019': { origin: [-549, 17, 136], turns: 3, maxFoundationCells: 4496 },
  'r1:house:snow:large:001': { origin: [86, 10, 354], turns: 0, maxFoundationCells: 3587 },
  'r1:house:snow:large:015': { origin: [-66, 10, 490], turns: 3 },
  'r1:house:snow:large:016': { origin: [86, 10, 354], turns: 3, maxFoundationCells: 4132 },
};
const largeWinterTemperateSites = {
  'r1:house:snow:large:017': { origin: [-66, 10, 490], turns: 3 },
  'r1:house:snow:large:019': { origin: [-202, 9, 602], turns: 1 },
  'r1:house:temperate:large:001': { origin: [-200, 10, -16], turns: 0, maxFoundationCells: 3173 },
  'r1:house:temperate:large:013': { origin: [-73, 9, 76], turns: 1 },
  'r1:house:temperate:large:014': { origin: [95, 9, 36], turns: 1, graded: true },
  'r1:house:temperate:large:015': { origin: [95, 8, 36], turns: 1, graded: true },
  'r1:house:temperate:large:018': { origin: [-200, 10, -16], turns: 0, maxFoundationCells: 3148 },
  'r1:house:temperate:large:019': { origin: [95, 9, 36], turns: 1, graded: true },
};
const naturalFixtures = (overlays, sites) => overlays.map(overlay => ({
  overlay, graded: false, ...(sites[overlay.original.id] ?? sites[overlay.original.biome]),
}));
const buildFinalHighlandWinterHouseOverlays = () => {
  const [taluskeep] = buildTaluskeepHouseOverlays();
  return buildHighlandWinterLargeHouseOverlays().map(overlay =>
    overlay.original.id === taluskeep.original.id ? taluskeep : overlay);
};
const buildFinalWinterTemperateHouseOverlays = () => {
  const [pearbarrow] = buildPearbarrowHouseOverlays();
  return buildWinterTemperateLargeHouseOverlays().map(overlay =>
    overlay.original.id === pearbarrow.original.id ? pearbarrow : overlay);
};
const batches = {
  'housing-hospitality-originals': {
    scope: 'Standalone bearing, isolated generated-terrain placement and native saved collision replay for two provisional Roadmap 1A originals.',
    fixtures: () => [
      { overlay: buildBrumewickSnowHouseDoorOverlay(), origin: [-162, 11, 626], turns: 0, graded: false },
      { overlay: buildSiltarchLanternInnDoorOverlay(), origin: [361, 11, -130], turns: 1, graded: true },
    ],
  },
  'regional-small-houses': {
    scope: 'Bearing, natural terrain placement and saved native collision replay for four provisional regional houses.',
    fixtures: () => naturalFixtures(buildRegionalSmallHouseOverlays(), regionalSites),
  },
  'regional-courts-and-halls': {
    scope: 'Bearing, natural terrain placement and saved native collision replay for five provisional houses across the five biomes.',
    fixtures: () => naturalFixtures(buildCourtsAndHallsOverlays(), courtSites),
  },
  'hospitality-courtyards': {
    scope: 'Bearing, natural terrain placement and saved native collision replay for two inns and three houses.',
    fixtures: () => naturalFixtures(buildHospitalityCourtyardOverlays(), hospitalitySites),
  },
  'inns-and-taverns': {
    scope: 'Native collision and save replay for six hospitality buildings on generated terrain, with source bearing and door checks.',
    fixtures: () => naturalFixtures(buildInnTavernOverlays(), innTavernSites),
  },
  'guesthouses-and-taprooms': {
    scope: 'Bearing and native save replay for seven hospitality designs on six natural sites and one graded desert fixture.',
    fixtures: () => naturalFixtures(buildGuesthouseTaproomOverlays(), guesthouseTaproomSites),
  },
  'small-dwellings': {
    scope: 'Source bearing and native save replay for nine variant small houses on generated terrain.',
    fixtures: () => naturalFixtures(buildSmallDwellingOverlays(), dwellingSites),
  },
  'medium-dwellings': {
    scope: 'Source bearing and native save replay for nine variant medium houses on generated terrain.',
    fixtures: () => naturalFixtures(buildMediumDwellingOverlays(), mediumDwellingSites),
  },
  'desert-and-woodland-dwellings': {
    scope: 'Source bearing and native save replay for nine medium desert, woodland and mountain houses on generated terrain.',
    fixtures: () => naturalFixtures(buildDesertWoodlandDwellingOverlays(), desertWoodlandSites),
  },
  'mountain-and-snow-dwellings': {
    scope: 'Source structural backing and native save replay for eight mountain and snow medium houses on generated terrain.',
    fixtures: () => naturalFixtures(buildMountainSnowDwellingOverlays(), mountainSnowSites),
  },
  'temperate-medium-dwellings': {
    scope: 'Source backing and native save replay for the final six temperate medium houses on generated terrain.',
    fixtures: () => naturalFixtures(buildTemperateMediumDwellingOverlays(), temperateMediumSites),
  },
  'desert-and-woodland-large-houses': {
    scope: 'Source bearing and native save replay for six large desert houses on graded pads and three large woodland houses on natural sites.',
    fixtures: () => naturalFixtures(buildLargeDesertWoodlandHouseOverlays(), largeDesertWoodlandSites),
  },
  'highland-and-winter-large-houses': {
    scope: 'Source support and native save replay for eight large woodland, mountain and snow houses on natural terrain.',
    fixtures: () => naturalFixtures(buildFinalHighlandWinterHouseOverlays(), largeHighlandWinterSites),
  },
  'winter-and-temperate-large-houses': {
    scope: 'Source structure and native save replay for eight large snow and temperate houses on five natural sites and three graded pads.',
    fixtures: () => naturalFixtures(buildFinalWinterTemperateHouseOverlays(), largeWinterTemperateSites),
  },
};
const batch = process.argv.includes('--large-winter-temperate-houses') ? 'winter-and-temperate-large-houses'
  : process.argv.includes('--large-highland-winter-houses') ? 'highland-and-winter-large-houses'
  : process.argv.includes('--large-desert-woodland-houses') ? 'desert-and-woodland-large-houses'
  : process.argv.includes('--temperate-medium-dwellings') ? 'temperate-medium-dwellings'
  : process.argv.includes('--mountain-snow-dwellings') ? 'mountain-and-snow-dwellings'
  : process.argv.includes('--desert-woodland-dwellings') ? 'desert-and-woodland-dwellings'
  : process.argv.includes('--medium-dwellings') ? 'medium-dwellings'
  : process.argv.includes('--small-dwellings') ? 'small-dwellings'
  : process.argv.includes('--guesthouses-and-taprooms') ? 'guesthouses-and-taprooms'
  : process.argv.includes('--inns-and-taverns') ? 'inns-and-taverns'
  : process.argv.includes('--hospitality-courtyards') ? 'hospitality-courtyards'
  : process.argv.includes('--courts-and-halls') ? 'regional-courts-and-halls'
  : process.argv.includes('--regional-houses') ? 'regional-small-houses' : 'housing-hospitality-originals';
const { scope, fixtures } = batches[batch];
for (const { overlay, origin, turns, graded, maxFoundationCells = 3000 } of fixtures()) {
  const { original, staticPlacements, doors } = overlay;
  const version = digest(original);
  const solid = new Set(staticPlacements.filter(cell => cell.occupancy.kind === 'full-cell').map(cell => cell.at.join(',')));
  const roof = staticPlacements.filter(cell => cell.role === 'roof');
  for (const { at: [x, y, z] } of roof) {
    for (let lower = 4; lower < y; lower++) {
      assert.ok(solid.has([x, lower, z].join(',')), `Roof backing missing at ${x},${lower},${z}`);
    }
  }
  const { max, beyond5, deck } = hearthsDeckDistances(staticPlacements);
  assert.equal(deck, roof.length);
  assert.equal(beyond5, 0, `${original.id} contains unsupported deck distances`);
  const lintels = auditHearthsLintels(overlay);
  assert.ok(lintels.every(row => row.lintel && row.left && row.right));
  const { exteriorNotches, outdoorCourtyard } = original.architecturalIdentity;
  const contains = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  for (const { at: [x, y, z] } of staticPlacements) {
    assert.ok(exteriorNotches.every(rect => !contains(rect, x, z)));
    if (outdoorCourtyard && contains(outdoorCourtyard, x, z)) assert.equal(y, 0);
  }
  for (const room of original.rooms) {
    assert.ok(original.walkable.some(at => at.every((value, axis) => value >= room.min[axis] && value < room.max[axis])));
  }
  const site = graded ? gradeHearthTestPad(baseline, profile, origin, original.footprint) : { world, grading: null };
  const before = site.world.save();
  const { plan, contactColumns, approach } = planHearthTerrain(site.world, original, {
    sourceVersion: version, origin, turns, maxFoundationCells,
  });
  const replay = replayHearthFixture(stageHearthFoundation(before, profile, plan), profile, overlay, plan);
  assert.equal(replay.reachableFromEntrance, original.walkable.length);
  assert.equal(replay.preservedDoorPairs, doors.length);
  assert.equal(replay.blockedRouteEdges, 0);
  assert.deepEqual(site.world.save(), before);
  rows.push({
    canonicalId: original.id, version, cells: original.placements.length, rooms: original.rooms.length,
    roofContacts: roof.length, maxBearingDistance: max, supportedLintels: lintels.length,
    naturalTerrain: !graded, grading: site.grading, origin, turns, contactColumns,
    ...(maxFoundationCells === 3000 ? {} : { maxFoundationCells }),
    entrance: plan.entrances[0], foundationFillVoxels: plan.foundationCells, roadApproach: approach, replay,
  });
}
assert.deepEqual(world.save(), baseline);
const target = new URL(`../../docs/building-pool/unified/qualification/${batch}-native.json`, import.meta.url);
const report = { scope, profile, rows };
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.reachableFromEntrance} reachable after native save replay`);
