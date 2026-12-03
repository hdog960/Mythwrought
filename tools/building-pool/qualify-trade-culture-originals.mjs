import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { comparePackedWallVolumes, packWallVolume } from '../../src/building-pool/builder-3/session14-wall-volume.mjs';
import { buildCragwickPlayhouse, buildFenwillowBookshop, buildRedwashProvisionHouse } from '../../src/building-pool/unified/trade-culture-originals.mjs';
import { buildFrostbloomSanctuary, buildSunshaleFiveLamps } from '../../src/building-pool/unified/temple-sanctuary-originals.mjs';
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
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const files = ['bound-roadmap-2b.json', 'recovered-published-sources.json', 'recovered-sunquill-lineage.json'];
const releasedTemples = process.argv.includes('--released-temples');
const largeTempleHalls = releasedTemples || process.argv.includes('--large-temple-halls');
const largeTempleCourts = process.argv.includes('--large-temple-courts');
const theaters = process.argv.includes('--regional-theaters');
const tailors = process.argv.includes('--regional-tailors');
const mediumTemples = process.argv.includes('--medium-temples');
const shops = process.argv.includes('--bookshops-and-butchers');
const jewelers = process.argv.includes('--regional-jewelers');
const regionalMarkets = process.argv.includes('--regional-markets');
if (regionalMarkets || jewelers || shops || mediumTemples || tailors || theaters || largeTempleCourts || largeTempleHalls) files.push('recovered-ironpass-market.json');
const records = await Promise.all(files.map(async name => JSON.parse(await readFile(new URL(name, docs)))));
const sources = records.flatMap(record => record.rows).filter(source => source.slot.startsWith('roadmap-2b/'));
assert.equal(sources.length, regionalMarkets || jewelers || shops || mediumTemples || tailors || theaters || largeTempleCourts || largeTempleHalls ? 334 : 333);
assert.equal(new Set(sources.map(row => row.canonicalId)).size, sources.length);

const sha = value => createHash('sha256').update(value).digest('hex');
const digest = blueprint => sha(JSON.stringify(blueprint));
const pack = ({ id, voxels }) => packWallVolume({ id, modules: [{ cells: voxels.map(({ x, y, z }) => [x, y, z]) }] });
const temples = process.argv.includes('--temples');
const regional = process.argv.includes('--regional-venues');
const market = process.argv.includes('--workshops-and-markets');
const smallTemples = process.argv.includes('--small-temples');
const tradeOriginals = [buildFenwillowBookshop(), buildRedwashProvisionHouse(), buildCragwickPlayhouse()];
const templeOriginals = [buildSunshaleFiveLamps(), buildFrostbloomSanctuary()];
const originals = releasedTemples ? buildReleasedTempleCohort()
  : largeTempleHalls ? buildLargeTempleHallCohort() : largeTempleCourts ? buildLargeTempleCourtCohort() : theaters ? buildRegionalTheaterCohort() : tailors ? buildRegionalTailorCohort() : mediumTemples ? buildMediumTempleCohort() : shops ? buildBookshopButcherCohort() : jewelers ? buildRegionalJewelerCohort() : regionalMarkets ? buildRegionalMarketCohort()
  : smallTemples ? buildSmallTempleCohort() : market ? buildWorkshopMarketCohort()
  : regional ? buildRegionalVenues() : temples ? templeOriginals : tradeOriginals;
const established = [...tradeOriginals, ...templeOriginals];
const postTempleOriginals = () => [...established, ...buildRegionalVenues(), ...buildWorkshopMarketCohort(), ...buildSmallTempleCohort()];
const postJewelerOriginals = () => [...postTempleOriginals(), ...buildRegionalMarketCohort(), ...buildRegionalJewelerCohort()];
const postShopOriginals = () => [...postJewelerOriginals(), ...buildBookshopButcherCohort()];
const postMediumTempleOriginals = () => [...postShopOriginals(), ...buildMediumTempleCohort()];
const postTailorOriginals = () => [...postMediumTempleOriginals(), ...buildRegionalTailorCohort()];
const postTheaterOriginals = () => [...postTailorOriginals(), ...buildRegionalTheaterCohort()];
const earlierOriginals = releasedTemples ? [...postTheaterOriginals(), ...buildLargeTempleCourtCohort(), ...buildLargeTempleHallCohort()]
  : largeTempleHalls ? [...postTheaterOriginals(), ...buildLargeTempleCourtCohort()]
  : largeTempleCourts ? postTheaterOriginals()
  : theaters ? postTailorOriginals()
  : tailors ? postMediumTempleOriginals()
  : mediumTemples ? postShopOriginals()
  : shops ? postJewelerOriginals()
  : jewelers ? [...postTempleOriginals(), ...buildRegionalMarketCohort()]
  : regionalMarkets
  ? postTempleOriginals()
  : smallTemples ? [...established, ...buildRegionalVenues(), ...buildWorkshopMarketCohort()]
  : market ? [...established, ...buildRegionalVenues()]
  : regional ? [...tradeOriginals, ...templeOriginals] : temples ? tradeOriginals : [];
const work = originals.map(blueprint => ({ id: blueprint.id, blueprint, volume: pack(blueprint), comparisons: [] }));
const limit = 0.85;

function compare(blueprint, version) {
  const previous = pack(blueprint);
  for (const entry of work) {
    if (entry.id === blueprint.id) continue;
    const result = comparePackedWallVolumes(entry.volume, previous);
    entry.comparisons.push({ id: blueprint.id, version, occupiedCells: result.bCells, maxD4: result.max });
  }
}
const jobs = Map.groupBy(sources, row => [row.sourcePath, row.sourceExport, row.sourceSelection].join('|'));
for (const group of jobs.values()) {
  const { sourcePath, sourceExport, sourceSelection } = group[0];
  let output;
  if (['array', 'cohort', 'effective'].includes(sourceSelection)) {
    const producer = (await import(new URL(sourcePath, root)))[sourceExport];
    const built = sourceSelection === 'array' ? producer : producer();
    const candidates = Array.isArray(built) ? built : [built];
    output = new Map(candidates.map(row => [row.id, sourceSelection === 'effective' ? row.effective : row]));
  }
  for (const source of group) {
    const blueprint = output ? output.get(source.canonicalId) : await loadInheritedBuilding(source);
    assert.equal(blueprint.id, source.canonicalId);
    if (source.versionBasis === 'compiled-cells-and-source') {
      const body = await readFile(new URL(sourcePath, root));
      const blob = createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
      assert.equal(blob, source.sourceBlob, source.canonicalId);
      const signature = digest(blueprint.voxels);
      assert.equal(signature, source.signature, source.canonicalId);
      assert.equal(sha(blob + '\n' + signature), source.version, source.canonicalId);
    } else {
      assert.equal(digest(blueprint), source.version, source.canonicalId);
    }
    compare(blueprint, source.version);
  }
}
for (const blueprint of originals) compare(blueprint, digest(blueprint));
for (const blueprint of earlierOriginals) compare(blueprint, digest(blueprint));

const rows = work.map(({ id, blueprint, volume, comparisons }) => {
  comparisons.sort((a, b) => a.id.localeCompare(b.id));
  assert.equal(comparisons.length, sources.length + earlierOriginals.length + originals.length - 1);
  const violations = comparisons.filter(row => row.maxD4 >= limit);
  return {
    canonicalId: id, version: digest(blueprint), occupiedCells: volume.count, comparisonCount: comparisons.length,
    maxD4: Math.max(...comparisons.map(row => row.maxD4)), violations, comparisons,
  };
});
const report = {
  scope: largeTempleHalls
    ? 'Strict translation-normalized occupied-volume D4 against 403 versioned Roadmap 2B sources and five other new large temples.'
    : largeTempleCourts
    ? 'Strict translation-normalized occupied-volume D4 against 397 versioned Roadmap 2B sources and five other new large temples.'
    : theaters
    ? 'Strict translation-normalized occupied-volume D4 against 390 versioned Roadmap 2B sources and six other theaters.'
    : tailors
    ? 'Strict translation-normalized occupied-volume D4 against 384 versioned Roadmap 2B sources and five other tailors.'
    : mediumTemples
    ? 'Strict translation-normalized occupied-volume D4 against 376 versioned Roadmap 2B sources and seven other medium temples.'
    : shops
    ? 'Strict translation-normalized occupied-volume D4 against 369 versioned Roadmap 2B sources and six other new shops.'
    : jewelers
    ? 'Strict translation-normalized occupied-volume D4 against 363 versioned Roadmap 2B sources and the other five jewelers.'
    : regionalMarkets
    ? 'Strict translation-normalized occupied-volume D4 against 358 versioned Roadmap 2B producers and four other market designs in the batch.'
    : smallTemples
    ? 'Strict translation-normalized occupied-volume D4 against 349 versioned Roadmap 2B producers and seven other small temples in the batch.'
    : market
    ? 'Strict translation-normalized occupied-volume D4 against 343 versioned Roadmap 2B producers and five other designs in the batch.'
    : regional
    ? 'Strict translation-normalized occupied-volume D4 against 338 versioned Roadmap 2B producers and four other originals in the batch.'
    : temples
    ? 'Strict translation-normalized occupied-volume D4 against 336 versioned Roadmap 2B producers and the other temple.'
    : 'Strict translation-normalized occupied-volume D4 across 333 versioned Roadmap 2B producers and this three-building batch.',
  limit, rows,
};
const filename = releasedTemples ? 'released-temples-history' : largeTempleHalls ? 'large-temple-halls-history' : largeTempleCourts ? 'large-temple-courts-history' : theaters ? 'regional-theaters-history' : tailors ? 'regional-tailors-history' : mediumTemples ? 'medium-temples-history' : shops ? 'bookshops-and-butchers-history' : jewelers ? 'regional-jewelers-history' : regionalMarkets ? 'regional-markets-history'
  : smallTemples ? 'small-temples-history' : market ? 'workshops-and-markets-history'
  : regional ? 'regional-trade-and-culture-history'
  : temples ? 'temple-sanctuary-history' : 'trade-culture-originals-history';
const target = new URL(`qualification/${filename}.json`, docs);
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const row of rows) {
  assert.deepEqual(row.violations, []);
  console.log(`${row.canonicalId}: ${row.comparisonCount} occupied-volume comparisons passed`);
}
