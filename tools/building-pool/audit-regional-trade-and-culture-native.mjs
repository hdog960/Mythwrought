import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { buildRegionalVenues } from '../../src/building-pool/unified/regional-trade-and-culture.mjs';
import { buildWorkshopMarketCohort } from '../../src/building-pool/unified/workshops-and-markets.mjs';
import { buildSmallTempleCohort } from '../../src/building-pool/unified/small-temples.mjs';
import { buildReleasedTempleCohort } from '../../src/building-pool/unified/released-temples.mjs';
import { buildLargeTempleHallCohort } from '../../src/building-pool/unified/large-temple-halls.mjs';
import { buildLargeTempleCourtCohort } from '../../src/building-pool/unified/large-temple-courts.mjs';
import { buildRegionalTheaterCohort } from '../../src/building-pool/unified/regional-theaters.mjs';
import { buildRegionalTailorCohort } from '../../src/building-pool/unified/regional-tailors.mjs';
import { buildMediumTempleCohort } from '../../src/building-pool/unified/medium-temples.mjs';
import { buildBookshopButcherCohort } from '../../src/building-pool/unified/bookshops-and-butchers.mjs';
import { buildRegionalJewelerCohort } from '../../src/building-pool/unified/regional-jewelers.mjs';
import { buildRegionalMarketCohort } from '../../src/building-pool/unified/regional-markets.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { auditTradeMeshes } from './audit-native-trade-rendering.mjs';
import { replayTradeFixture, replayTradeOnNaturalTerrain } from './native-trade-fixture.mjs';

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const market = process.argv.includes('--workshops-and-markets');
const temple = process.argv.includes('--small-temples');
const released = process.argv.includes('--released-temples');
const largeTempleHalls = process.argv.includes('--large-temple-halls');
const largeTempleCourts = process.argv.includes('--large-temple-courts');
const theaters = process.argv.includes('--regional-theaters');
const tailors = process.argv.includes('--regional-tailors');
const mediumTemples = process.argv.includes('--medium-temples');
const shops = process.argv.includes('--bookshops-and-butchers');
const jewelers = process.argv.includes('--regional-jewelers');
const regionalMarket = process.argv.includes('--regional-markets');
const batch = released ? 'released-temples' : largeTempleHalls ? 'large-temple-halls' : largeTempleCourts ? 'large-temple-courts' : theaters ? 'regional-theaters' : tailors ? 'regional-tailors' : mediumTemples ? 'medium-temples' : shops ? 'bookshops-and-butchers' : jewelers ? 'regional-jewelers' : regionalMarket ? 'regional-markets'
  : temple ? 'small-temples' : market ? 'workshops-and-markets' : 'regional-trade-and-culture';
const singleSite = released || largeTempleHalls || largeTempleCourts || theaters || tailors || mediumTemples || shops || jewelers || regionalMarket || temple || market;
const sites = {
  'r2:temple:enchanted-forest:small:04': { origin: [94, 10, -379], turns: 2, fill: 560 },
  'r2:temple:mountain:small:03': { origin: [-553, 17, 136], turns: 0, fill: 483 },
  'r2:temple:snow:small:05': { origin: [-194, 9, 610], turns: 3, fill: 927 },
  'r2:temple:temperate:small:03': { origin: [-528, 10, -388], turns: 2, fill: 461 },
  'r2:temple:desert:medium:05': { origin: [341, 12, -43], turns: 3, fill: 2081 },
  'r2:temple:enchanted-forest:medium:03': { origin: [102, 10, -379], turns: 0, fill: 914 },
  'r2:temple:snow:medium:04': { origin: [-194, 9, 610], turns: 3, fill: 1222 },
  'r2:temple:temperate:medium:02': { origin: [-528, 10, -388], turns: 0, fill: 1238 },
  'r2:temple:desert:large:04': { origin: [880, 12, 624], turns: 3, fill: 3649, maxFoundationCells: 3649 },
  'r2:temple:snow:large:03': { origin: [-178, 11, 602], turns: 0, fill: 2976 },
  'r2:temple:temperate:large:05': { origin: [-81, 10, 76], turns: 1, fill: 3627, maxFoundationCells: 3627 },
  'r2:butcher:enchanted-forest:small:03': { origin: [-28, 10, -515], turns: 1, fill: 1090 },
  'r2:jeweler:mountain:small:02': { origin: [-545, 17, 128], turns: 0, fill: 797 },
  'r2:tailor:snow:small:04': { origin: [-194, 9, 626], turns: 3, fill: 809 },
  'r2:temple:desert:small:04': { origin: [341, 12, -35], turns: 0, fill: 1348 },
  'r2:theater:temperate:small:02': { origin: [95, 11, 36], turns: 2, fill: 1432 },
  'r2:bookshop:snow:medium:03': { origin: [-194, 9, 618], turns: 1, fill: 912 },
  'r2:butcher:mountain:medium:01': { origin: [-553, 17, 144], turns: 3, fill: 994 },
  'r2:jeweler:temperate:medium:01': { origin: [95, 11, 36], turns: 0, fill: 1506 },
  'r2:market-square:enchanted-forest:small:03': { origin: [70, 10, -395], turns: 1, fill: 698 },
  'r2:market-square:snow:small:04': { origin: [-194, 9, 618], turns: 3, fill: 882 },
  'r2:tailor:mountain:small:02': { origin: [-553, 17, 128], turns: 1, fill: 688 },
  'r2:temple:desert:small:05': { origin: [739, 12, -1], turns: 1, fill: 2091 },
  'r2:temple:enchanted-forest:small:02': { origin: [70, 10, -387], turns: 2, fill: 506 },
  'r2:temple:enchanted-forest:small:03': { origin: [70, 10, -395], turns: 1, fill: 663 },
  'r2:temple:mountain:small:04': { origin: [-553, 17, 120], turns: 0, fill: 704 },
  'r2:temple:mountain:small:05': { origin: [-553, 17, 120], turns: 2, fill: 675 },
  'r2:temple:snow:small:04': { origin: [-194, 9, 618], turns: 3, fill: 805 },
  'r2:temple:temperate:small:04': { origin: [95, 11, 36], turns: 0, fill: 1190 },
  'r2:temple:temperate:small:05': { origin: [103, 11, 36], turns: 2, fill: 1403 },
  'r2:market-square:desert:large:03': { origin: [341, 12, -43], turns: 1, fill: 2323 },
  'r2:market-square:desert:medium:04': { origin: [731, 11, 7], turns: 2, fill: 1392 },
  'r2:market-square:snow:large:02': { origin: [-194, 10, 610], turns: 3, fill: 2422 },
  'r2:market-square:snow:medium:03': { origin: [-194, 9, 618], turns: 3, fill: 896 },
  'r2:market-square:temperate:large:04': { origin: [95, 12, 20], turns: 0, fill: 2089 },
  'r2:jeweler:desert:large:03': { origin: [341, 12, -35], turns: 1, fill: 1928 },
  'r2:jeweler:desert:medium:04': { origin: [731, 11, 7], turns: 2, fill: 1094 },
  'r2:jeweler:enchanted-forest:medium:02': { origin: [70, 10, -395], turns: 1, fill: 528 },
  'r2:jeweler:snow:large:02': { origin: [-194, 10, 618], turns: 3, fill: 2444 },
  'r2:jeweler:snow:medium:03': { origin: [-202, 9, 626], turns: 3, fill: 831 },
  'r2:jeweler:temperate:large:04': { origin: [95, 11, 36], turns: 2, fill: 1884 },
  'r2:bookshop:desert:large:03': { origin: [341, 12, -43], turns: 2, fill: 2407 },
  'r2:bookshop:desert:medium:04': { origin: [739, 11, 7], turns: 1, fill: 1682 },
  'r2:butcher:desert:large:03': { origin: [341, 12, -43], turns: 1, fill: 2483 },
  'r2:butcher:enchanted-forest:large:03': { origin: [94, 11, -395], turns: 2, fill: 1458 },
  'r2:butcher:enchanted-forest:medium:02': { origin: [70, 10, -395], turns: 1, fill: 637 },
  'r2:butcher:mountain:large:04': { origin: [-553, 17, 136], turns: 3, fill: 1516 },
  'r2:butcher:snow:medium:03': { origin: [-194, 9, 618], turns: 0, fill: 897 },
  'r2:temple:desert:medium:03': { origin: [341, 12, -35], turns: 1, fill: 2303 },
  'r2:temple:desert:medium:04': { origin: [341, 12, -43], turns: 1, fill: 1757 },
  'r2:temple:enchanted-forest:medium:04': { origin: [70, 10, -395], turns: 1, fill: 852 },
  'r2:temple:mountain:medium:03': { origin: [-553, 17, 128], turns: 2, fill: 1162 },
  'r2:temple:mountain:medium:04': { origin: [-553, 17, 120], turns: 0, fill: 1536 },
  'r2:temple:snow:medium:03': { origin: [-194, 10, 618], turns: 1, fill: 1734 },
  'r2:temple:temperate:medium:03': { origin: [95, 12, 20], turns: 3, fill: 1968 },
  'r2:temple:temperate:medium:04': { origin: [71, 11, 36], turns: 2, fill: 1828 },
  'r2:tailor:desert:large:03': { origin: [341, 12, -43], turns: 1, fill: 2453 },
  'r2:tailor:enchanted-forest:large:01': { origin: [94, 11, -395], turns: 2, fill: 1653 },
  'r2:tailor:enchanted-forest:small:03': { origin: [70, 10, -387], turns: 1, fill: 379 },
  'r2:tailor:mountain:medium:01': { origin: [-553, 17, 128], turns: 2, fill: 1147 },
  'r2:tailor:snow:large:02': { origin: [-194, 10, 610], turns: 3, fill: 2412 },
  'r2:tailor:snow:medium:03': { origin: [-202, 9, 626], turns: 3, fill: 874 },
  'r2:theater:desert:large:02': { origin: [341, 12, -35], turns: 1, fill: 2512 },
  'r2:theater:desert:large:03': { origin: [341, 12, -43], turns: 1, fill: 2499 },
  'r2:theater:desert:small:01': { origin: [731, 11, 7], turns: 2, fill: 1090 },
  'r2:theater:enchanted-forest:medium:02': { origin: [70, 10, -395], turns: 1, fill: 786 },
  'r2:theater:enchanted-forest:small:03': { origin: [70, 10, -387], turns: 3, fill: 523 },
  'r2:theater:snow:medium:02': { origin: [-194, 10, 618], turns: 1, fill: 2260 },
  'r2:theater:snow:small:03': { origin: [-202, 9, 626], turns: 1, fill: 787 },
  'r2:temple:desert:large:03': { origin: [339, 12, -39], turns: 1, fill: 3154, maxFoundationCells: 3154 },
  'r2:temple:enchanted-forest:large:03': { origin: [78, 10, -379], turns: 0, fill: 1737 },
  'r2:temple:enchanted-forest:large:04': { origin: [78, 10, -379], turns: 2, fill: 1632 },
  'r2:temple:mountain:large:02': { origin: [-553, 17, 128], turns: 0, fill: 2398 },
  'r2:temple:snow:large:02': { origin: [-202, 9, 610], turns: 1, fill: 1782 },
  'r2:temple:temperate:large:03': { origin: [-528, 10, -388], turns: 0, fill: 2019 },
  'r2:temple:enchanted-forest:large:05': { origin: [94, 10, -379], turns: 1, fill: 1348 },
  'r2:temple:mountain:large:03': { origin: [-553, 17, 120], turns: 2, fill: 1528 },
  'r2:temple:mountain:large:04': { origin: [-553, 17, 136], turns: 3, fill: 2124 },
  'r2:temple:snow:large:04': { origin: [-202, 9, 610], turns: 0, fill: 1644 },
  'r2:temple:snow:large:05': { origin: [-202, 9, 610], turns: 1, fill: 1797 },
  'r2:temple:temperate:large:04': { origin: [95, 12, 20], turns: 3, fill: 2861 },
};
const docs = new URL('../../docs/building-pool/unified/qualification/', import.meta.url);
const source = await readFile(new URL(`${batch}-physical.json`, docs));
const sourceRows = new Map(JSON.parse(source).rows.map(row => [row.canonicalId, row]));
const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const rows = [];
const buildings = released ? buildReleasedTempleCohort() : largeTempleHalls ? buildLargeTempleHallCohort() : largeTempleCourts ? buildLargeTempleCourtCohort() : theaters ? buildRegionalTheaterCohort() : tailors ? buildRegionalTailorCohort() : mediumTemples ? buildMediumTempleCohort() : shops ? buildBookshopButcherCohort() : jewelers ? buildRegionalJewelerCohort() : regionalMarket ? buildRegionalMarketCohort()
  : temple ? buildSmallTempleCohort() : market ? buildWorkshopMarketCohort() : buildRegionalVenues();
for (const blueprint of buildings) {
  const qualification = sourceRows.get(blueprint.id);
  const version = digest(blueprint);
  assert.equal(qualification.version, version);
  const inspectWorld = state => auditTradeMeshes(blueprint, state);
  const rotations = singleSite ? [] : [0, 1, 2, 3].map(turns => replayTradeFixture(blueprint, turns, { inspectWorld }));
  const natural = replayTradeOnNaturalTerrain(
    world, profile, blueprint, sites[blueprint.id], qualification.reachedPositions, inspectWorld,
  );
  for (const replay of [...rotations, natural.replay]) {
    assert.equal(replay.navigation.reachedPositions, qualification.reachedPositions);
    assert.equal(replay.navigation.verifiedStairs, qualification.verifiedStairs);
    assert.equal(replay.preservedDoorPairs, qualification.checkedDoors);
    assert.deepEqual(replay.rendering.refusedSections, []);
  }
  rows.push({ ...natural, replay: { version, ...natural.replay }, ...(singleSite ? {} : { rotations }) });
}
const report = {
  scope: released ? 'Generated terrain native save, navigation and mesh replay for 11 temples released by the creator.'
    : largeTempleHalls ? 'Generated-site native save replay, collision and mesh parity for the final six unreserved temples in the large temple roster.'
    : largeTempleCourts ? 'Generated-site native save replay, collision and mesh parity for six original large temples.'
    : theaters ? 'Generated-site native save replay, route collision, and mesh parity for seven original theaters.'
    : tailors ? 'Generated-site native save replay, route collision, and mesh parity for six original tailors.'
    : mediumTemples ? 'Generated-site native save replay, route collision, and mesh parity for eight original medium temples.'
    : shops ? 'Generated-site native save replay, route collision, and mesh parity for seven original bookshops and butchers.'
    : jewelers ? 'Generated-site native save replay, route collision, and mesh parity for six original jewelers.'
    : regionalMarket ? 'Generated-site native save replay, route collision, and mesh parity for five original regional markets.'
    : temple ? 'Generated-site native save replay, route collision, and mesh parity for the eight small temples.'
    : market ? 'Generated-site native save replay, route collision, and section mesh parity for each workshop and market.'
    : 'Generated-site and four elevated rotations with native save, navigation, collision and section mesh replay.',
  profile, upperSectionBudgetBytes: UPPER_SECTION_BYTES, rows,
};
const target = new URL(`${batch}-native.json`, docs);
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(output, await readFile(target, 'utf8'));
else await writeFile(target, output);
for (const row of rows) console.log(`${row.canonicalId}: ${singleSite ? 'one generated site' : 'four elevated rotations and one generated site'} passed`);
