import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR,
  WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openSettlementSiteSurvey } from '../../src/civilization/site-survey.mjs';
import { mayHaveSettlementBiome, settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';
import { inspectSettlementCatalogCapacity } from '../../src/civilization/settlement-catalog-offer.mjs';

const args = process.argv.slice(2);
const originalBiomes = ['temperate', 'mountain', 'desert', 'snow', 'enchanted-forest'];
const originalClasses = ['village', 'town', 'city'];
if (args.includes('--catalog-gates')) {
  assert.deepEqual(args, ['--catalog-gates']);
  const began = performance.now();
  const assets = new URL('../../assets/civilization/', import.meta.url);
  const { openOrdinaryDesertProduction } = await import('../../src/civilization/ordinary-desert-production.mjs');
  const reads = [];
  const { catalog, qualifiedVersions, residentCapacity } = await openOrdinaryDesertProduction({
    assets: new URL('http://localhost/assets/civilization/'),
    async fetcher(url) {
      const file = new URL(url).pathname.slice('/assets/civilization/'.length);
      reads.push(file);
      return new Response(await readFile(new URL(file, assets)));
    },
  });
  const combinations = originalBiomes.flatMap(biome => originalClasses.map(classification =>
    inspectSettlementCatalogCapacity({ catalog, biome, classification, residentCapacity })));
  assert.equal(combinations.length, 15);
  const geometryReads = reads.filter(file => /\/[a-f0-9]{64}\.json\.gz$/.test(file)).length;
  assert.equal(geometryReads, 0);
  console.log(JSON.stringify({ evidenceKind: 'Production catalog capacity before terrain and gameplay',
    preservedIdentities: catalog.query({}).length, qualifiedVersions, geometryReads,
    compressedCatalogReads: reads.length, milliseconds: Math.round(performance.now() - began), combinations }, null, 2));
  process.exit(0);
}
const surveyAlternates = args.includes('--mountain-alternates');
const radiusFlag = args.find(arg => /^--radius=\d+$/.test(arg));
const seedFlag = args.find(arg => /^--seed=-?\d+$/.test(arg));
const centerFlag = args.find(arg => /^--region-center=-?\d+,-?\d+$/.test(arg));
const classFlag = args.find(arg => /^--class=(city|town|village)$/.test(arg));
const targetClass = classFlag?.slice('--class='.length);
const biomeFlag = args.find(arg => /^--biome=(temperate|mountain|desert|snow|enchanted-forest)$/.test(arg));
const targetBiome = biomeFlag?.slice('--biome='.length);
const [profile, ...extra] = args.filter(arg => arg !== '--mountain-alternates' && arg !== radiusFlag &&
  arg !== seedFlag && arg !== centerFlag && arg !== classFlag && arg !== biomeFlag);
const connectedGalleries = profile === '--connected-galleries';
const generatedDungeon = profile === '--generated-dungeon';
const currentAlpha = profile === '--current-alpha';
const surveyedFrontier = profile === '--surveyed-frontier';
const rotatedStairs = profile === '--rotated-stairs';
const exactProfile = surveyedFrontier || rotatedStairs;
const extendedDungeon = profile === '--extended-dungeon';
assert.ok(args.length === new Set(args).size && !extra.length &&
  (profile === undefined || connectedGalleries || generatedDungeon || extendedDungeon || currentAlpha || exactProfile),
  'Choose a generator and optional class, biome, region center and radius. Pass --seed=N with --surveyed-frontier or --rotated-stairs.');
const generator = surveyedFrontier ? WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR :
  rotatedStairs ? WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR :
  currentAlpha ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR :
  extendedDungeon ? WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR :
  generatedDungeon ? WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR :
  connectedGalleries ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : WORLD_ASCENSION_PEAKS_GENERATOR;
const exactSeed = seedFlag ? Number(seedFlag.slice('--seed='.length)) : null;
assert.ok((!exactProfile || seedFlag) && (!seedFlag || (currentAlpha || exactProfile) && exactSeed === (exactSeed | 0)),
  'Supply a signed 32-bit seed for the selected ordinary profile');
const seeds = seedFlag ? [exactSeed] : currentAlpha ? [27070, 27193, 27206] :
  extendedDungeon ? [27070] : generatedDungeon ? [27051] :
  [180, -743, 3912, 42, -88, 179, 2026, 10301, 19777, connectedGalleries ? 19 : 9502];
const biomes = targetBiome ? [targetBiome] : originalBiomes;
const kinds = targetClass ? [targetClass] : originalClasses;
const groups = new Map(biomes.flatMap(biome => kinds.map(kind => [`${biome}/${kind}`, []])));
const includeMountainAlternates = exactProfile || currentAlpha || surveyAlternates;
const reach = radiusFlag ? Number(radiusFlag.slice('--radius='.length)) : 4;
assert.ok(reach <= 12, 'Survey radius must be at most 12 regions');
const [centerX, centerZ] = centerFlag ? centerFlag.slice('--region-center='.length).split(',').map(Number) : [0, 0];
assert.ok([centerX, centerZ].every(value => Number.isSafeInteger(value) && Math.abs(value) + reach <= 1_000_000),
  'The survey window must fit the native region bounds');
const bounds = Object.freeze({ minX: centerX - reach, maxX: centerX + reach, minZ: centerZ - reach, maxZ: centerZ + reach });
const surveyOptions = { includeMountainAlternates };
assert.equal(openSettlementSiteSurvey(() => null, { ...bounds, maxX: 40 }), null);
const fields = [];
for (const seed of seeds) {
  let world;
  if (exactProfile) {
    const values = new Map();
    const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
      getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
    ({ world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, generator, storage,
      factory: { databases: async () => [], open() { throw Error('Native site distribution is read-only'); } },
      locks: { request: (name, { mode }, run) => run({ name, mode }) },
      allowSurveyedFrontierFallback: surveyedFrontier, allowRotatedStairFallback: surveyedFrontier }));
  } else world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const original = world.save();
  let active = world, surveyed = 0;
  const sites = [];
  const windows = [];
  if (targetClass || targetBiome) {
    for (let rz = bounds.minZ; rz <= bounds.maxZ; rz++) {
      for (let rx = bounds.minX; rx <= bounds.maxX; rx++) {
        if ((!targetClass || settlementClassAtRegion(seed, rx, rz) === targetClass) &&
          (!targetBiome || mayHaveSettlementBiome(seed, rx, rz, targetBiome, includeMountainAlternates)))
          windows.push({ minX: rx, maxX: rx, minZ: rz, maxZ: rz });
      }
    }
  } else windows.push(bounds);
  for (const window of windows) {
    const survey = openSettlementSiteSurvey(() => active, window, surveyOptions);
    let inWindow = 0;
    while (inWindow < survey.total) {
      const batch = survey.read();
      assert.ok(batch.ok && batch.surveyed > 0 && batch.surveyed <= 16);
      inWindow += batch.surveyed;
      assert.equal(batch.remaining, survey.total - inWindow);
      sites.push(...(targetBiome ? batch.sites.filter(site => site.biome === targetBiome) : batch.sites));
    }
    assert.equal(survey.read().surveyed, 0);
    surveyed += inWindow;
  }
  const ids = new Set();
  for (const site of sites) {
    assert.ok(!ids.has(site.id));
    assert.equal(site.id.split(':')[2], String(seed));
    ids.add(site.id);
    const group = groups.get(`${site.biome}/${site.classification}`);
    group.push({ id: site.id, center: site.center, minY: site.minY, maxY: site.maxY, waterSamples: site.waterSamples });
  }
  assert.deepEqual(world.save(), original);
  if (seed === seeds[0]) {
    const paused = openSettlementSiteSurvey(() => active, bounds, surveyOptions);
    assert.equal(paused.read(5).surveyed, Math.min(5, paused.total));
    active = null;
    assert.deepEqual(paused.read(5), { ok: false, reason: 'stale-source' });
    active = world;
    assert.deepEqual(paused.read(5), { ok: false, reason: 'stale-source' });
    const changed = openSettlementSiteSurvey(() => active, bounds, surveyOptions);
    const cell = [0, 256, 0], before = world.get(...cell);
    assert.equal(before, BLOCK.AIR);
    assert.equal(world.set(...cell, BLOCK.STONE), true);
    assert.equal(world.set(...cell, before), true);
    assert.deepEqual(changed.read(5), { ok: false, reason: 'stale-source' });
    assert.deepEqual(world.save(), original);
  }
  if (currentAlpha || surveyAlternates || radiusFlag) console.error('Seed ' + seed + ': ' + sites.length + ' sites in ' + surveyed + ' regions');
  fields.push({ seed, surveyed, sites: sites.length, ...(exactProfile && { generator: world.base.generationProfile.generator }) });
}
const counts = Object.fromEntries([...groups].map(([group, sites]) => [group, sites.length]));
const totals = Object.fromEntries(kinds.map(kind => [kind, biomes.reduce((total, biome) => total + counts[`${biome}/${kind}`], 0)]));
if (!seedFlag && !radiusFlag && !centerFlag && !targetClass && !targetBiome)
  assert.ok(totals.village > totals.town && totals.town > totals.city);
const belowTen = Object.fromEntries(Object.entries(counts).filter(([, count]) => count < 10));
console.log(JSON.stringify({ generator, bounds, ...(targetClass ? { targetClass } : {}), ...(targetBiome ? { targetBiome } : {}), seeds: fields, totals, counts, belowTen,
  firstWitnesses: Object.fromEntries([...groups].map(([group, sites]) => [group, sites.slice(0, 10)])),
  ...(includeMountainAlternates ? { evidenceKind: 'native-site-shortlist', includeMountainAlternates } : {}),
  sourceRevocationVerified: true, savePreserved: true }, null, 2));
