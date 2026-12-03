import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { compareHearthsHistory } from '../../src/building-pool/builder-b-hearths/session48-history-metrics.mjs';
import { structuralFingerprint } from '../../src/building-pool/roadmap-1a/legacy-schema.mjs';
import { buildBrumewickSnowHouse, buildSiltarchLanternInn } from '../../src/building-pool/unified/housing-hospitality-originals.mjs';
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
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';

const root = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', root);
const earlierRecords = ['bound-roadmap-1a.json', 'recovered-published-sources.json', 'authored-sunreed.json'];
const housingRecords = [...earlierRecords, 'authored-brumewick.json', 'authored-siltarch.json'];
const regionalRecords = [...housingRecords, 'authored-brookmere.json', 'authored-fernweft.json', 'authored-marrowdune.json', 'authored-shalewind.json'];
const courtRecords = [...regionalRecords, 'authored-boughcross.json', 'authored-emberwell.json',
  'authored-granitefold.json', 'authored-reedfold.json', 'authored-rimesill.json'];
const courtyardRecords = [...courtRecords, 'authored-alderlamps.json', 'authored-brassfan.json',
  'authored-ivorybirch.json', 'authored-slatehook.json', 'authored-willowspan.json'];
const innRecords = [...courtyardRecords, 'authored-hawthorn.json', 'authored-quarrystone.json', 'authored-meltglass.json',
  'authored-spinnerbrook.json', 'authored-saffroncup.json', 'authored-clovercask.json'];
const guesthouseRecords = [...innRecords, 'authored-elmguard.json', 'authored-ridgekettle.json',
  'authored-cloudhollow.json', 'authored-snowhaven.json', 'authored-ochrebowl.json',
  'authored-duneflute.json', 'authored-hearthspruce.json'];
const smallDwellingRecords = [...guesthouseRecords, 'authored-micasill.json', 'authored-saltbough.json',
  'authored-greenbriar.json', 'authored-wrenfold.json', 'authored-ferncourt.json',
  'authored-larkhollow.json', 'authored-shalefinch.json', 'authored-flintwater.json', 'authored-reedwarm.json'];
const mediumDwellingRecords = [...smallDwellingRecords, 'authored-sundrift.json', 'authored-clayarch.json',
  'authored-gladesill.json', 'authored-amberbough.json', 'authored-basaltmere.json', 'authored-slateverge.json',
  'authored-birchrime.json', 'authored-stormwillow.json', 'authored-millreed.json'];
const desertWoodlandRecords = [...mediumDwellingRecords, 'authored-datecourt.json', 'authored-clayrill.json',
  'authored-sandglass.json', 'authored-coppershade.json', 'authored-rootporch.json', 'authored-gleamleaf.json',
  'authored-fernbridge.json', 'authored-shadebough.json', 'authored-screecrest.json'];
const mountainSnowRecords = [...desertWoodlandRecords, 'authored-flagstone.json', 'authored-cragbeam.json',
  'authored-talusgarden.json', 'authored-snowfallow.json', 'authored-windheath.json', 'authored-icebirch.json',
  'authored-frostwoven.json', 'authored-softsnow.json'];
const temperateMediumRecords = [...mountainSnowRecords, 'authored-hazelbarrow.json', 'authored-meadowford.json',
  'authored-bramblebend.json', 'authored-orchardgate.json', 'authored-ashdell.json', 'authored-cloverridge.json'];
const largeDesertWoodlandRecords = [...temperateMediumRecords, 'authored-dunewillow.json', 'authored-sandvault.json',
  'authored-ochreland.json', 'authored-saltlinden.json', 'authored-saffronwell.json', 'authored-redcistern.json',
  'authored-mossdrift.json', 'authored-elderweft.json', 'authored-wildplum.json'];
const buildFinalHighlandWinterHouseOverlays = () => {
  const [taluskeep] = buildTaluskeepHouseOverlays();
  return buildHighlandWinterLargeHouseOverlays().map(overlay =>
    overlay.original.id === taluskeep.original.id ? taluskeep : overlay);
};
const largeHighlandWinterRecords = [...largeDesertWoodlandRecords, 'authored-briarwake.json', 'authored-flintledge.json',
  'authored-taluskeep.json', 'authored-graniteweir.json', 'authored-craghewn.json', 'authored-hoarfir.json',
  'authored-coldmoss.json', 'authored-glacierrill.json'];
const buildFinalWinterTemperateHouseOverlays = () => {
  const [pearbarrow] = buildPearbarrowHouseOverlays();
  return buildWinterTemperateLargeHouseOverlays().map(overlay =>
    overlay.original.id === pearbarrow.original.id ? pearbarrow : overlay);
};
const batches = {
  'housing-hospitality-originals': {
    recordFiles: earlierRecords, sourceCount: 355,
    candidates: () => [buildBrumewickSnowHouse(), buildSiltarchLanternInn()],
    scope: 'Each original compared to the 355 versioned historical Roadmap 1A sources and the other new original.',
  },
  'regional-small-houses': {
    recordFiles: housingRecords, sourceCount: 357,
    candidates: () => buildRegionalSmallHouseOverlays().map(overlay => overlay.original),
    scope: 'Each original compared with 357 versioned Roadmap 1A sources and the other three new houses.',
  },
  'regional-courts-and-halls': {
    recordFiles: regionalRecords,
    sourceCount: 361, candidates: () => buildCourtsAndHallsOverlays().map(overlay => overlay.original),
    scope: 'Each original compared with 361 versioned Roadmap 1A sources and the other four houses in its batch.',
  },
  'hospitality-courtyards': {
    recordFiles: courtRecords,
    sourceCount: 366, candidates: () => buildHospitalityCourtyardOverlays().map(overlay => overlay.original),
    scope: 'Each inn and house compared with 366 versioned Roadmap 1A sources and the other four buildings in its batch.',
  },
  'inns-and-taverns': {
    recordFiles: courtyardRecords,
    sourceCount: 371, candidates: () => buildInnTavernOverlays().map(overlay => overlay.original),
    scope: 'Each original compared with 371 versioned Roadmap 1A sources and the other five hospitality designs in its batch.',
  },
  'guesthouses-and-taprooms': {
    recordFiles: innRecords,
    sourceCount: 377, candidates: () => buildGuesthouseTaproomOverlays().map(overlay => overlay.original),
    scope: 'Each original compared with 377 versioned Roadmap 1A sources and the other six hospitality designs in its batch.',
  },
  'small-dwellings': {
    recordFiles: guesthouseRecords,
    sourceCount: 384, candidates: () => buildSmallDwellingOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 384 versioned Roadmap 1A sources and eight other houses in the batch.',
  },
  'medium-dwellings': {
    recordFiles: smallDwellingRecords,
    sourceCount: 393, candidates: () => buildMediumDwellingOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 393 versioned Roadmap 1A sources and eight other houses in the batch.',
  },
  'desert-and-woodland-dwellings': {
    recordFiles: mediumDwellingRecords, sourceCount: 402,
    candidates: () => buildDesertWoodlandDwellingOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 402 versioned Roadmap 1A sources and eight other houses in the batch.',
  },
  'mountain-and-snow-dwellings': {
    recordFiles: desertWoodlandRecords, sourceCount: 411,
    candidates: () => buildMountainSnowDwellingOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 411 versioned Roadmap 1A sources and seven other houses in the batch.',
  },
  'temperate-medium-dwellings': {
    recordFiles: mountainSnowRecords, sourceCount: 419,
    candidates: () => buildTemperateMediumDwellingOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 419 versioned Roadmap 1A sources and five other houses in the batch.',
  },
  'desert-and-woodland-large-houses': {
    recordFiles: temperateMediumRecords, sourceCount: 425,
    candidates: () => buildLargeDesertWoodlandHouseOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 425 versioned Roadmap 1A sources and eight other houses in the batch.',
  },
  'highland-and-winter-large-houses': {
    recordFiles: largeDesertWoodlandRecords, sourceCount: 434,
    candidates: () => buildFinalHighlandWinterHouseOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 434 versioned Roadmap 1A sources and seven other houses in the batch.',
  },
  'winter-and-temperate-large-houses': {
    recordFiles: largeHighlandWinterRecords, sourceCount: 442,
    candidates: () => buildFinalWinterTemperateHouseOverlays().map(overlay => overlay.original),
    scope: 'Each house compared with 442 versioned Roadmap 1A sources and seven other houses in the batch.',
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
const { recordFiles, sourceCount, candidates: buildCandidates, scope } = batches[batch];
const records = await Promise.all(recordFiles.map(async name => JSON.parse(await readFile(new URL(name, docs)))));
const sources = records.flatMap(record => record.rows).filter(row => row.slot.startsWith('roadmap-1a/'));
assert.equal(sources.length, sourceCount);
assert.equal(new Set(sources.map(row => row.canonicalId)).size, sources.length);

const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const candidates = buildCandidates();
function forComparison(blueprint) {
  return {
    id: blueprint.id,
    voxels: blueprint.placements.map(({ at: [x, y, z], role }) => ({ x, y, z, kind: role })),
    fingerprint: structuralFingerprint(blueprint),
  };
}
const geometry = candidates.map(forComparison);
const rows = candidates.map(() => []);
function compare(prior, priorVersion) {
  const results = compareHearthsHistory(geometry.filter(candidate => candidate.id !== prior.id)
    .map(b => ({ b, version: 'original' })), [prior], candidate => candidate.fingerprint);
  for (const result of results) {
    const index = candidates.findIndex(candidate => candidate.id === result.id);
    rows[index].push({ ...result.records[0], priorVersion });
  }
}
const jobs = Map.groupBy(sources, row => [row.sourcePath, row.sourceExport, row.sourceSelection].join('|'));
for (const cohort of jobs.values()) {
  const { sourcePath, sourceExport, sourceSelection } = cohort[0];
  let blueprints;
  if (['cohort', 'effective', 'array'].includes(sourceSelection)) {
    const producer = (await import(new URL(sourcePath, root)))[sourceExport];
    const output = sourceSelection === 'array' ? producer : producer();
    const group = Array.isArray(output) ? output : [output];
    blueprints = new Map(group.map(item => [item.id, sourceSelection === 'effective' ? item.effective : item]));
  }
  for (const source of cohort) {
    const blueprint = blueprints ? blueprints.get(source.canonicalId) : await loadInheritedBuilding(source);
    assert.equal(blueprint.id, source.canonicalId);
    if (source.versionBasis === 'compiled-cells-and-source') {
      const bytes = await readFile(new URL(sourcePath, root));
      const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
      assert.equal(blob, source.sourceBlob, source.canonicalId);
      const signature = digest(blueprint.placements);
      assert.equal(signature, source.signature, source.canonicalId);
      assert.equal(createHash('sha256').update(blob + '\n' + signature).digest('hex'), source.version, source.canonicalId);
    } else {
      assert.equal(digest(blueprint), source.version, source.canonicalId);
    }
    compare(forComparison(blueprint), source.version);
  }
}
for (const [index, blueprint] of candidates.entries()) compare(geometry[index], digest(blueprint));

const output = {
  scope,
  thresholds: { d4: 0.89, silhouette: 0.975, wall: 0.88 },
  rows: candidates.map((blueprint, index) => {
    const comparisons = rows[index].sort((a, b) => a.id.localeCompare(b.id));
    assert.equal(comparisons.length, sources.length + candidates.length - 1);
    assert.equal(new Set(comparisons.map(row => row.id)).size, comparisons.length);
    return {
      canonicalId: blueprint.id, version: digest(blueprint), comparisonCount: comparisons.length,
      maxima: Object.fromEntries(['d4', 'silhouette', 'wall'].map(metric =>
        [metric, Math.max(...comparisons.map(comparison => comparison[metric]))])),
      failures: comparisons.filter(comparison => !comparison.within), comparisons,
    };
  }),
};
const target = new URL(`qualification/${batch}-history.json`, docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
for (const result of output.rows) {
  assert.deepEqual(result.failures, []);
  console.log(`${result.canonicalId} passed ${result.comparisonCount} source history comparisons`);
}
