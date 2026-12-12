import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { review as snowFixtureReview } from '../../assets/civilization/seed27193-v55-snow/review.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { isHearthLiveMaterial } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite, readSettlementBearingColumn,
  settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { surveySettlement } from '../../src/civilization/settlement-survey.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthCityPlot, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { DEFAULT_WORLD_SEED } from '../../src/seeds.mjs';
import { rankFoundationCenters, rankLevelFoundationCenters } from './foundation-survey-centers.mjs';
import { prepareOriginalCivicHall, prepareOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openPavedSettlementSource, probeNaturalHearthEntrance, probeNaturalTradeEntrance, replaySurveyedSettlement } from './village-plot-replay.mjs';

const [builder, region, ...flags] = process.argv.slice(2);
const [seed, regionX, regionZ] = (region ?? '').split(',').map(Number);
const generator = flags.includes('--current-alpha') ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR : WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR;
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const poseFlag = flags.find(flag => flag.startsWith('--poses='));
const priorFlag = flags.find(flag => flag.startsWith('--after-paving='));
const priorPath = priorFlag?.slice('--after-paving='.length);
const resumeFlag = flags.find(flag => flag.startsWith('--resume-poses='));
const biomeFlag = flags.find(flag => flag.startsWith('--biome='));
const widthFlag = flags.find(flag => flag.startsWith('--district-width='));
const boundedFlag = flags.find(flag => flag.startsWith('--bounded-source='));
const sheetFlag = flags.find(flag => flag.startsWith('--candidate-sheet='));
const housingFlag = flags.find(flag => flag.startsWith('--housing-target='));
const scoutFlag = flags.find(flag => flag.startsWith('--scout-homes=') || flag.startsWith('--scout-trade='));
const tradeScout = scoutFlag?.startsWith('--scout-trade=') ?? false;
const supplementalHomesFlag = flags.find(flag => flag.startsWith('--supplemental-homes='));
const civicHallFlag = flags.find(flag => flag.startsWith('--supplemental-civic-halls='));
const scoutCentersFlag = flags.find(flag => flag.startsWith('--scout-centers='));
const compareCitySearch = flags.includes('--compare-city-search');
const defaultCitySearch = flags.includes('--default-city-search');
const adaptiveTownSearch = flags.includes('--adaptive-town-search');
const adaptiveCitySearch = flags.includes('--adaptive-city-search') || adaptiveTownSearch;
const classification = adaptiveTownSearch ? 'town' : 'city';
const connectTownPlots = flags.includes('--connect-town-plots');
const requireFunctionalComposition = flags.includes('--require-functional-composition');
const rankTownContacts = flags.includes('--town-contact-centers');
const rankClearanceSurfaces = flags.includes('--rank-clearance-surfaces');
const writeLease = flags.includes('--lease');
const startsWithDistricts = defaultCitySearch || adaptiveCitySearch;
const boundedDirectory = boundedFlag?.slice('--bounded-source='.length);
const sheetPath = sheetFlag?.slice('--candidate-sheet='.length);
const housingTarget = housingFlag ? Number(housingFlag.slice('--housing-target='.length)) : 0;
const scoutHomes = scoutFlag?.slice(scoutFlag.indexOf('=') + 1).split(',');
const supplementalHomes = supplementalHomesFlag?.slice('--supplemental-homes='.length).split(',') ?? [];
const civicHalls = new Set(civicHallFlag?.slice('--supplemental-civic-halls='.length).split(',') ?? []);
const supplementalPlots = new Set([...supplementalHomes, ...civicHalls]);
const scoutFoundationContacts = flags.includes('--scout-foundation-contacts');
const contactResume = scoutFoundationContacts && Boolean(resumeFlag) && supplementalPlots.size > 0;
const exactLevelContacts = flags.includes('--exact-level-contacts');
const scoutCenters = scoutCentersFlag ? Number(scoutCentersFlag.slice('--scout-centers='.length)) : 8;
const reserveHomes = flags.includes('--reserve-homes');
const biome = biomeFlag?.slice('--biome='.length) ?? 'desert';
const supportedBiome = ['desert', 'temperate', 'snow'].includes(biome) ||
  adaptiveTownSearch && ['enchanted-forest', 'mountain'].includes(biome);
const size = widthFlag ? Number(widthFlag.slice('--district-width='.length)) : 576;
const stagePath = stageFlag?.slice(8), posePath = poseFlag?.slice(8) ?? resumeFlag?.slice('--resume-poses='.length);
const expanded = flags.includes('--expanded');
assert.ok(builder && /^-?\d+,-?\d+,-?\d+$/.test(region ?? '') && (!stageFlag || stagePath) &&
  (!priorFlag || priorPath && poseFlag && stagePath) &&
  !(poseFlag && resumeFlag) && (!(poseFlag || resumeFlag) || posePath) && supportedBiome &&
  (!compareCitySearch || !startsWithDistricts && !stageFlag) && !(defaultCitySearch && adaptiveCitySearch) &&
  (!adaptiveTownSearch || flags.includes('--current-alpha') && !flags.includes('--adaptive-city-search') && !priorFlag && !sheetFlag) &&
  (!connectTownPlots || adaptiveTownSearch) &&
  (!rankTownContacts || adaptiveTownSearch && !scoutHomes) &&
  (!(compareCitySearch || startsWithDistricts) || !poseFlag && !resumeFlag) &&
  (!sheetFlag || sheetPath && adaptiveCitySearch && boundedDirectory) &&
  (!housingFlag || (adaptiveCitySearch || resumeFlag) && Number.isSafeInteger(housingTarget) && housingTarget > 0) &&
  (!scoutHomes || (!startsWithDistricts || adaptiveTownSearch) && !connectTownPlots && !compareCitySearch && !stageFlag && !posePath &&
    new Set(scoutHomes).size === scoutHomes.length && scoutHomes.every(id => (tradeScout ?
      /^r2:[a-z-]+:[a-z-]+:(small|medium|large):\d+$/ : /^r1:house:[a-z-]+:(small|medium|large):\d+$/).test(id))) &&
  (!tradeScout || adaptiveTownSearch && scoutFoundationContacts) &&
  (!supplementalHomesFlag || (resumeFlag || adaptiveTownSearch) && new Set(supplementalHomes).size === supplementalHomes.length &&
    supplementalHomes.every(id => /^r1:house:[a-z-]+:(small|medium|large):\d+$/.test(id) && id.split(':')[2] === biome &&
      (adaptiveTownSearch || id.split(':')[3] !== 'small'))) &&
  (!civicHallFlag || resumeFlag && ['desert', 'temperate'].includes(biome) &&
    [...civicHalls].every(id => /^r4:civic-hall:[a-z-]+:(medium|large):\d+$/.test(id) && id.split(':')[2] === biome)) &&
  (!scoutCentersFlag || scoutHomes && Number.isSafeInteger(scoutCenters) && scoutCenters >= 8 && scoutCenters <= 32) &&
  (!reserveHomes || scoutHomes) && (!scoutFoundationContacts || scoutHomes || contactResume) &&
  (!rankClearanceSurfaces || rankTownContacts || scoutFoundationContacts && scoutHomes) &&
  (!exactLevelContacts || contactResume && civicHalls.size > 0 && !supplementalHomes.length) &&
  (!writeLease || sheetPath && stagePath) &&
  Number.isSafeInteger(size) && size >= 576 && size <= 1024 && size % 16 === 0 && (!boundedFlag || boundedDirectory) &&
  flags.length === new Set(flags).size &&
  flags.every(flag => ['--current-alpha', '--expanded', '--compare-city-search', '--default-city-search', '--adaptive-city-search', '--adaptive-town-search', '--connect-town-plots', '--require-functional-composition', '--town-contact-centers', '--rank-clearance-surfaces', '--lease', '--reserve-homes', '--scout-foundation-contacts', '--exact-level-contacts'].includes(flag) ||
    [stageFlag, poseFlag, resumeFlag, priorFlag, biomeFlag, widthFlag, boundedFlag, sheetFlag, housingFlag, scoutFlag,
      scoutCentersFlag, supplementalHomesFlag, civicHallFlag].includes(flag)),
  'Pass pinned Builder and seed,regionX,regionZ. Add --current-alpha for v55 or also --adaptive-town-search for a v55 town. Add --require-functional-composition to check the original role requirements. Use --connect-town-plots to preserve walkable links during town plot selection or --town-contact-centers to search ranked native foundation contacts. Options include --biome=temperate or snow, plus enchanted-forest and mountain for towns, --district-width=704, --bounded-source=DIR, --expanded, --stage=PATH, --poses=PATH, --resume-poses=PATH, --after-paving=PATH, --compare-city-search, --default-city-search or --adaptive-city-search. Add --candidate-sheet=PATH with the adaptive search and bounded geometry for the original catalog rehearsal. Add --lease to exercise the native writer, --housing-target=COUNT to prioritize residential beds, or --scout-homes=ID,ID to inspect original home footprints. Use --scout-trade=ID,ID with the v55 town and ranked foundation options to inspect original trade fixtures. Add --reserve-homes to require the plots and approaches to fit together or --scout-centers=24 to widen their ranked search. Add --scout-foundation-contacts to rank original foundation contacts and reuse authenticated Snow fixture geometry where its exact source matches. With ranked contacts, add --rank-clearance-surfaces to sample the rotated clearance boundary and setbacks. Add --supplemental-homes=ID,ID with --resume-poses to offer additional original medium or large homes, or with --adaptive-town-search to include original small homes. Add --supplemental-civic-halls=ID,ID to offer original civic designs with fully level native footing. Add --scout-foundation-contacts and --exact-level-contacts to check all authored contacts at each shortlisted center.');
const surveyOnly = seed === DEFAULT_WORLD_SEED;
assert.ok(!surveyOnly || !stagePath, 'Use a signed candidate seed separate from the reserved default save seed for staging.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited, eager, createBuildingCatalog, ledger, sources, readSourceBlob }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { traceTradeNavigation }, { validateBlueprint: validateInstitution },
  { validateBlueprint: validateCivicHall }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
  load('src/building-pool/roadmap-4b/schema.mjs'),
  load('src/building-pool/roadmap-4a/schema.mjs'),
]);
const expectedSite = 'civ:surface-v1:' + [seed, regionX, regionZ].join(':');
const { world, priorSave, predecessor } = priorPath ? await openPavedSettlementSource(priorPath,
  { seed, generator, site: expectedSite }) : { world: new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) };
const discoverSite = adaptiveTownSearch ? discoverProceduralSettlementSite : discoverSettlementSite;
const site = discoverSite(world, regionX, regionZ);
assert.ok(site?.classification === classification && site.biome === biome);
const boundedManifest = boundedDirectory && JSON.parse(await readFile(resolve(boundedDirectory, 'manifest.json'), 'utf8'));
const boundedIds = new Set(boundedManifest?.records.map(row => row.canonicalId));
const loadBounded = boundedManifest && createBoundedBuildingSource(boundedManifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(boundedDirectory, path)) });
const sheetBytes = sheetPath && await readFile(sheetPath);
const sheet = sheetBytes && JSON.parse(sheetBytes);
const technicalIds = new Set(sheet?.candidates.map(({ canonicalId }) => canonicalId));
if (sheet) {
  assert.equal(sheet.schema, 'mythwrought.city-catalog-technical-candidates.v1');
  assert.equal(sheet.builderHead, builderHead);
  assert.deepEqual(sheet.scope, { seed, site: site.id, generator });
  assert.equal(technicalIds.size, sheet.candidates.length);
  assert.ok([...technicalIds].every(id => boundedIds.has(id)), 'The package must contain each technical source');
}
const poseBytes = posePath && await readFile(posePath);
const qualifiedPoses = poseBytes && JSON.parse(poseBytes);
const priorReplay = Number.isSafeInteger(qualifiedPoses?.requestedPrefixPlots) &&
  qualifiedPoses.requestedPrefixPlots === qualifiedPoses.replayedPrefixPlots;
const resumedSurvey = resumeFlag && (qualifiedPoses?.defaultCitySearch === true ||
  qualifiedPoses?.productionAdmitted === false && (qualifiedPoses.adaptiveCitySearch || priorReplay)) ? qualifiedPoses : null;
const resumedHomes = resumeFlag && qualifiedPoses?.reservedTogether === true ? qualifiedPoses : null;
if (resumedHomes) {
  assert.ok(housingTarget && Array.isArray(resumedHomes.screened) && resumedHomes.screened.every(row => row.candidate),
    'Use a complete joint home scout with a housing target');
  assert.equal(resumedHomes.district.size, size);
}
const resumedPlots = resumedSurvey?.selected ?? resumedHomes?.screened.map(({ id, sourceVersion, candidate }) =>
  ({ id, sourceVersion, origin: candidate.origin, turns: candidate.turns }));
const poseRows = resumedPlots ? resumedPlots.map(({ id, origin, turns }) => [id, origin, turns]) : qualifiedPoses?.selections;
if (posePath) assert.ok(Array.isArray(poseRows) && poseRows.every(row => Array.isArray(row) && [2, 3].includes(row.length)),
  'Expected city pose rows with identities, origins and optional turns');
const poses = poseRows && new Map(poseRows);
const poseTurns = new Map((poseRows ?? []).filter(row => row.length === 3)
  .map(([id, , turns]) => [id, turns]));
if (poses) {
  assert.equal((resumedSurvey ?? resumedHomes)?.site.id ?? qualifiedPoses.site, site.id);
  assert.ok(poses.size >= (resumeFlag ? 1 : 20) && poses.size <= 30 && poses.size === poseRows.length);
  assert.ok([...poses.values()].every(row => Array.isArray(row) && row.length === 3 && row.every(Number.isSafeInteger)));
  assert.ok([...poseTurns.values()].every(turns => Number.isInteger(turns) && turns >= 0 && turns <= 3));
}
if (resumedPlots) {
  assert.equal((resumedSurvey ?? resumedHomes).builderHead, builderHead);
  assert.equal((resumedSurvey ?? resumedHomes).generator, generator);
  for (const { id, sourceVersion } of resumedPlots)
    assert.equal(inherited.get(id)?.sourceVersion, sourceVersion, 'Resumed city source changed for ' + id);
}
const [cx, , cz] = site.center;
const minX = size > 768 ? cx - size / 2 : Math.max(regionX * 768, Math.min(cx - size / 2, (regionX + 1) * 768 - size));
const minZ = size > 768 ? cz - size / 2 : Math.max(regionZ * 768, Math.min(cz - size / 2, (regionZ + 1) * 768 - size));
const outside = (x, z) => x < minX || z < minZ || x >= minX + size || z >= minZ + size;
const neighborSites = [];
for (let rz = Math.floor(minZ / 768); rz <= Math.floor((minZ + size - 1) / 768); rz++) {
  for (let rx = Math.floor(minX / 768); rx <= Math.floor((minX + size - 1) / 768); rx++) {
    if (rx === regionX && rz === regionZ) continue;
    const neighbor = discoverSite(world, rx, rz);
    if (neighbor) neighborSites.push(neighbor);
  }
}
const reservedDistrict = (x, z) => outside(x, z) || neighborSites.some(({ center, radius }) =>
  (x - center[0]) ** 2 + (z - center[2]) ** 2 <= radius ** 2);
const before = world.save();

const categories = new Set(['house', 'inn', 'tavern', 'bathhouse', 'farm-barn', 'greenhouse', 'stable', 'bakery', 'bank',
  'general-store', 'magic-shop', 'pet-shop', 'potion-shop', 'bookshop', 'butcher', 'jeweler', 'market-square', 'tailor', 'temple', 'theater']);
const supplementalHearths = { desert: [
  'r1:house:desert:medium:002', 'r1:house:desert:medium:003', 'r1:house:desert:medium:004', 'r1:house:desert:medium:005',
  'r1:house:desert:large:002', 'r1:house:desert:large:003', 'r1:house:desert:large:004', 'r1:house:desert:large:005',
  'r1:inn:desert:medium:001', 'r1:bathhouse:desert:large:001', 'r1:bathhouse:desert:medium:001',
  'r1:farm-barn:desert:medium:001', 'r1:greenhouse:desert:medium:001',
  'r1:stable:desert:large:003', 'r1:stable:desert:medium:002',
], temperate: [
  'r1:house:temperate:medium:002', 'r1:house:temperate:medium:004', 'r1:house:temperate:medium:005',
  'r1:house:temperate:medium:006', 'r1:house:temperate:medium:007', 'r1:house:temperate:medium:008',
  'r1:house:temperate:medium:013', 'r1:house:temperate:medium:014', 'r1:house:temperate:medium:017',
  'r1:house:temperate:large:002', 'r1:house:temperate:large:003', 'r1:house:temperate:large:004',
  'r1:house:temperate:large:005', 'r1:house:temperate:large:006', 'r1:house:temperate:large:007',
  'r1:house:temperate:large:014', 'r1:house:temperate:large:015', 'r1:house:temperate:large:017',
  'r1:house:temperate:large:018', 'r1:house:temperate:large:019',
  'r1:bathhouse:temperate:medium:001', 'r1:bathhouse:temperate:large:001',
  'r1:farm-barn:temperate:medium:001', 'r1:farm-barn:temperate:large:001',
  'r1:greenhouse:temperate:medium:001', 'r1:greenhouse:temperate:large:001',
  'r1:stable:temperate:medium:002', 'r1:stable:temperate:large:003',
], snow: [
  'r1:house:snow:medium:013', 'r1:house:snow:medium:014', 'r1:house:snow:medium:017',
  'r1:house:snow:large:014', 'r1:house:snow:large:015', 'r1:house:snow:large:018',
  'r1:farm-barn:snow:medium:001', 'r1:farm-barn:snow:large:001',
  'r1:bathhouse:snow:medium:001', 'r1:bathhouse:snow:large:001',
  'r1:greenhouse:snow:medium:001', 'r1:greenhouse:snow:large:001',
  'r1:stable:snow:medium:002', 'r1:stable:snow:large:003',
] };
const extraHearths = new Set(supplementalHearths[biome]);
for (const id of scoutHomes ?? []) extraHearths.add(id);
for (const id of supplementalHomes) {
  assert.ok(inherited.get(id), 'Missing original supplemental house ' + id);
  extraHearths.add(id);
}
for (const id of civicHalls) assert.ok(inherited.get(id), 'Missing original civic hall ' + id);
if (housingTarget && expanded && biome === 'desert' && classification === 'city') {
  extraHearths.add('r1:house:desert:large:015');
}
if (biome === 'snow') {
  for (const [size, count] of [['medium', 9], ['large', 8]]) {
    for (let variant = 2; variant < count + 2; variant++) {
      extraHearths.add('r1:house:snow:' + size + ':' + String(variant).padStart(3, '0'));
    }
  }
}
if (expanded && biome === 'desert') for (const id of [
  'r1:house:desert:medium:006', 'r1:house:desert:medium:007', 'r1:house:desert:medium:008',
  'r1:house:desert:large:006', 'r1:house:desert:large:007', 'r1:house:desert:large:008', 'r1:house:desert:large:009',
]) extraHearths.add(id);
let fixtures = null;
const institutions = new Set();
if (biome !== 'desert') {
  const index = JSON.parse(await readFile(resolve(builder,
    'docs/building-pool/unified/qualification/fixture-placement-candidates.json'), 'utf8'));
  fixtures = new Set(index.rows.map(row => row.canonicalId));
  for (const type of ['healers-house', 'library', 'schoolhouse']) institutions.add('r4:' + type + ':' + biome + ':medium:01');
}
const entries = new Map(), geometry = new Map(), expectedTradePositions = new Map(), sourceRefusals = [];
const reusedFixtureSources = new Map();
const candidates = inherited.query({ biome: site.biome }).filter(entry => extraHearths.has(entry.canonicalId) ||
  institutions.has(entry.canonicalId) || civicHalls.has(entry.canonicalId) ||
  (adaptiveTownSearch || entry.size !== 'small') && (categories.has(entry.category) ||
    requireFunctionalComposition && representedSettlementFunctions(classification, [entry.category]).length > 0) &&
  (fixtures ? fixtures.has(entry.canonicalId) : entry.disposition === 'provisional'));

function unsupportedHearthMaterial(overlay) {
  const verified = new Set();
  for (const { asset, numericId, orientation, variant, supportAt, at } of overlay.staticPlacements) {
    if (isHearthLiveMaterial(asset)) continue;
    const key = JSON.stringify([asset, numericId, orientation, variant, Boolean(supportAt)]);
    if (verified.has(key)) continue;
    try {
      const physical = resolveManualFivePackAsset(asset, {
        numericId, orientation: orientation === 'none' ? 'north' : orientation, variant,
      });
      if (physical.supportPolicy === 'vertical-face' && !supportAt) {
        return { asset, at, reason: 'The original wall-mounted material requires its authored adjacent support' };
      }
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError) &&
          !/^(Pack 5 requires an explicit authored variant|Ambiguous manual family)/.test(error.message)) throw error;
      return { asset, at, reason: error.message };
    }
    verified.add(key);
  }
  return null;
}

for (const item of candidates) {
  const { canonicalId: id, sourceVersion: version } = item;
  if (poseFlag && !poses.has(id) || sheet && !technicalIds.has(id) || scoutHomes && !scoutHomes.includes(id)) continue;
  if (institutions.has(id) || civicHalls.has(id)) {
    const blueprint = boundedIds.has(id) ? await loadBounded({ ...eager.find(row => row.canonicalId === id), sourceSelection: 'bounded' }) :
      await inherited.inspectBlueprint(id, version);
    assert.equal(sha(JSON.stringify(blueprint)), version);
    assert.equal(await inherited.loadBlueprint(id, { settlement: classification, version }), null);
    const civic = civicHalls.has(id);
    (civic ? validateCivicHall : validateInstitution)(blueprint);
    const prepare = civic ? prepareOriginalCivicHall : prepareOriginalInstitution;
    const { contract: placement, overlay } = prepare(blueprint, version, createPlacementContract);
    const missing = !civic && unsupportedHearthMaterial(overlay);
    if (missing) {
      sourceRefusals.push({ id, ...missing });
      continue;
    }
    entries.set(id, { ...item, placement, settlements: [classification] });
    geometry.set(id, { blueprint, overlay, institution: true });
    continue;
  }
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  const supplemental = extraHearths.has(id);
  if (tradeScout && !fixture) {
    sourceRefusals.push({ id, reason: 'Original trade fixture lacks a pinned placement contract' });
    continue;
  }
  if (!fixture && !supplemental) continue;
  if (!blueprint || !Array.isArray(blueprint.voxels) && !Array.isArray(blueprint.placements)) {
    sourceRefusals.push({ id, reason: 'Original source has no native city materializer for its schema' });
    continue;
  }
  assert.equal(sha(JSON.stringify(blueprint)), version);
  assert.equal(await inherited.loadBlueprint(id, { settlement: classification, version }), null);
  const trade = Array.isArray(blueprint.voxels);
  let overlay, placement;
  if (trade) {
    const raw = readSourceBlob('docs/building-pool/unified/' + fixture.testedSite.evidence);
    assert.equal(sha(raw), fixture.testedSite.evidenceSha256);
    const native = JSON.parse(raw).rows.find(row => row.canonicalId === id);
    const expected = native.replay.navigation?.reachedPositions;
    if (!expected) continue;
    expectedTradePositions.set(id, expected);
  } else {
    try {
      const reviewed = scoutFoundationContacts && biome === 'snow' && snowFixtureReview.builderHead === builderHead &&
        snowFixtureReview.fixtureOverlays?.[id]?.sourceVersion === version;
      if (reviewed) {
        overlay = buildReviewedHearthOverlay(blueprint, version, snowFixtureReview, buildHearthsDoorSuccessor);
        reusedFixtureSources.set(id, snowFixtureReview.scope);
      } else overlay = blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
        { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
    } catch (error) {
      const unsupportedPortal = ['Unknown historical jamb material', 'No authentic portal approach',
        'Static approach obstructed'].some(reason => error.message.startsWith(reason));
      if (error.message !== 'Missing unique historical stowed leaf' &&
          !(supplemental && unsupportedPortal)) throw error;
      sourceRefusals.push({ id, reason: error.message });
      continue;
    }
    // A missing authored dependency makes every terrain pose equivalent.
    const missing = (biome !== 'desert' || startsWithDistricts || resumeFlag || scoutHomes) && unsupportedHearthMaterial(overlay);
    if (missing) {
      sourceRefusals.push({ id, ...missing });
      continue;
    }
  }
  try {
    placement = fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
      sourceVersion: version, turns: 0, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
    });
  } catch (error) {
    if (!supplemental) throw error;
    sourceRefusals.push({ id, reason: 'Original fixture portal or bearing contract refused' });
    continue;
  }
  entries.set(id, { ...item, placement, settlements: [classification] });
  geometry.set(id, { blueprint, trade, overlay });
}
if (poses) assert.ok([...poses.keys()].every(id => entries.has(id)), 'Every shortlisted position needs the original source contract');
let catalog = {
  get: id => entries.get(id),
  query: () => [...entries.values()],
  loadBlueprint: (id, { version }) => entries.get(id)?.sourceVersion === version ? geometry.get(id).blueprint : null,
  planPlacement: (id, { origin, turns }, terrain) => planBuildingPlacement(entries.get(id).placement, { origin, turns }, terrain),
};
if (sheet) {
  assert.equal(entries.size, technicalIds.size, 'Every technical candidate must pass source screening');
  const projectedSources = [...technicalIds].map(id => ({ ...sources.get(id), sourceSelection: 'bounded' }));
  assert.throws(() => createBuildingCatalog(ledger, { sources: projectedSources, loadSource: loadBounded,
    admissions: sheet.candidates }), /Admission evidence is incomplete or stale/);
  catalog = createBuildingCatalog(ledger, { sources: projectedSources, loadSource: loadBounded,
    admissions: sheet.candidates.map(candidate => ({ ...candidate,
      receipts: { ...candidate.receipts, approval: 'isolated-planner-rehearsal-only' },
    })),
  });
  assert.equal(catalog.query({ biome: site.biome, settlement: 'city' }).length, entries.size);
}

const housingById = new Map();
let offeredBeds = 0, selectedBeds = 0;
if (housingTarget) {
  for (const { canonicalId: id, category } of entries.values()) {
    if (category !== 'house') continue;
    const count = geometry.get(id).overlay?.staticPlacements.filter(cell => cell.role === 'furnishing' && cell.asset === 'pack5:082').length ?? 0;
    housingById.set(id, count);
    offeredBeds += count;
  }
  if (offeredBeds < housingTarget) {
    console.log(JSON.stringify({ builderHead, site, state: 'insufficient-authored-beds', housingTarget, offeredBeds }, null, 2));
    process.exit(1);
  }
}

if (compareCitySearch) {
  const compare = options => {
    const columns = new Set();
    const survey = surveySettlement({ getWorld: () => world, regionX, regionZ, catalog, isGeographicallyEligible: () => true,
      isReserved: reservedDistrict, candidatesPerPlot: 24, ...options,
      observeBearingColumn(observedWorld, x, z) {
        columns.add(x + ',' + z);
        return readSettlementBearingColumn(observedWorld, x, z);
      },
    });
    assert.deepEqual(world.save(), before);
    return { state: survey.state ?? 'connected', plots: survey.plots?.length ?? survey.plotsFound, columns: columns.size,
      ...(survey.ok ? { links: survey.links.map(route => route.length),
        selections: survey.plots.map(({ entry, candidate }) => [entry.canonicalId, candidate.plan.origin]) } : {}) };
  };
  const siteCenter = compare({ plotOptions: () => ({}) });
  const districts = compare({});
  console.log(JSON.stringify({ builderHead, generator, site, offered: entries.size, siteCenter, districts }, null, 2));
  process.exit(0);
}

const heights = new Int16Array(size * size), materials = new Uint16Array(heights.length), edge = size + 1;
const water = new Uint8Array(heights.length);
const usable = new Int32Array(edge * edge);
const rankedContactScout = scoutHomes && scoutFoundationContacts;
const contactColumns = new Map();
let censusReady = false, fallbackAfter;
function prepareCensus() {
  if (censusReady) return;
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const wx = minX + x, wz = minZ + z;
    const column = !reservedDistrict(wx, wz) && settlementBiomeAt(wx, wz, seed) === site.biome ?
      readSettlementBearingColumn(world, wx, wz) : null;
    const dry = column && !column.water;
    const index = z * size + x;
    if (dry) {
      heights[index] = column.topY;
      materials[index] = column.id;
    } else if (column?.water) water[index] = 1;
    const corner = (z + 1) * edge + x + 1;
    usable[corner] = usable[corner - 1] + usable[corner - edge] - usable[corner - edge - 1] + Number(Boolean(dry));
  }
  censusReady = true;
}
if ((!startsWithDistricts || scoutHomes) && !contactResume && !rankedContactScout) prepareCensus();


// Use only the natural columns captured at the start of this survey. The
// native cohort preflight independently reads the live owner at each pose.
function observeBearingColumn(observed, x, z) {
  assert.equal(observed, world);
  if (rankedContactScout || rankTownContacts) {
    const key = `${x},${z}`;
    if (!contactColumns.has(key)) {
      if (contactColumns.size >= 65536) contactColumns.clear();
      const column = !reservedDistrict(x, z) && settlementBiomeAt(x, z, seed) === site.biome
        ? readSettlementBearingColumn(world, x, z) : null;
      contactColumns.set(key, column);
    }
    return contactColumns.get(key);
  }
  if (contactResume && (reservedDistrict(x, z) || settlementBiomeAt(x, z, seed) !== site.biome)) return null;
  if (!censusReady || outside(x, z)) return readSettlementBearingColumn(world, x, z);
  const index = (z - minZ) * size + x - minX;
  if (water[index]) return { water: true };
  return materials[index] ? { topY: heights[index], id: materials[index] } : null;
}

const ranked = new Map(), selected = [], reservations = [], refused = {};
const supplementBearing = new Map(), supplementCenters = {}, levelContacts = {};
const occupied = new Uint8Array(size * size);
const occupancy = new Int32Array(edge * edge);
const distance = ([x, , z]) => Math.abs(x - cx) + Math.abs(z - cz);
const separation = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]);
function reserveCandidate(candidate) {
  const reserves = hearthPlotReservation(candidate);
  reservations.push(reserves);
  if (!expanded || contactResume) return;
  const { min: [x0, , z0], max: [x1, , z1] } = candidate.plan.bounds;
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    if (!outside(x, z) && reserves(x, z)) occupied[(z - minZ) * size + x - minX] = 1;
  }
  for (const lane of candidate.approaches) for (const [x, , z] of lane) {
    if (!outside(x, z)) occupied[(z - minZ) * size + x - minX] = 1;
  }
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const corner = (z + 1) * edge + x + 1;
    occupancy[corner] = occupancy[corner - 1] + occupancy[corner - edge] - occupancy[corner - edge - 1] + occupied[z * size + x];
  }
}
function potentialCenters(width, depth) {
  const key = width + ',' + depth;
  if (ranked.has(key)) return ranked.get(key);
  const points = [];
  for (let z = 0; z <= size - depth; z += 4) for (let x = 0; x <= size - width; x += 4) {
    const end = (z + depth) * edge + x + width;
    if (usable[end] - usable[end - width] - usable[z * edge + x + width] + usable[z * edge + x] !== width * depth) continue;
    let min = Infinity, max = -Infinity;
    for (let row = z; row < z + depth; row++) for (let column = x; column < x + width; column++) {
      const top = heights[row * size + column];
      min = Math.min(min, top);
      max = Math.max(max, top);
    }
    const center = [minX + x + Math.floor(width / 2), max + 1, minZ + z + Math.floor(depth / 2)];
    points.push({ center, rise: max - min, width, depth });
  }
  ranked.set(key, points);
  return points;
}
function plotCenters(contract, limit = 8) {
  const [width, , depth] = contract.dimensions, clearance = 2 * contract.setbacks;
  const shapes = new Map(contract.orientations.map(turn => {
    const shape = (turn % 2 ? [depth, width] : [width, depth]).map(size => size + clearance);
    return [shape.join(','), shape];
  }));
  const scores = [...shapes.values()].flatMap(([w, d]) => potentialCenters(w, d))
    .sort((a, b) => a.rise - b.rise || distance(a.center) - distance(b.center));
  const centers = [];
  for (const { center, width, depth } of scores) {
    const halfWidth = Math.floor(width / 2), halfDepth = Math.floor(depth / 2);
    const [cx, , cz] = center;
    if (expanded) {
      const x = cx - minX - halfWidth, z = cz - minZ - halfDepth;
      const end = (z + depth) * edge + x + width;
      if (occupancy[end] - occupancy[end - width] - occupancy[z * edge + x + width] + occupancy[z * edge + x]) continue;
    } else if ([cx - halfWidth, cx, cx + halfWidth - 1].some(x =>
        [cz - halfDepth, cz, cz + halfDepth - 1].some(z => reservations.some(reserves => reserves(x, z))))) continue;
    if (centers.every(prior => separation(prior, center) >= 42)) centers.push(center);
    if (centers.length === limit) break;
  }
  return centers;
}

const poseOrder = poses ? [...poses.keys()] : null;
function exactPlotOptions({ canonicalId: id, placement }) {
  // The recorded replay retains the original attachment order of its roads.
  const nextPose = poseOrder?.[selected.length];
  if (nextPose && id !== nextPose) return { centers: [] };
  const { trade, institution } = geometry.get(id);
  const pose = poses?.get(id);
  const exactTurn = poseTurns.get(id);
  if (contactResume && !pose) {
    if (!supplementalPlots.has(id)) return { centers: [] };
    const isReserved = (x, z) => reservedDistrict(x, z) || reservations.some(covers => covers(x, z));
    const reach = Math.min(exactLevelContacts ? 256 : 320, size / 2 - 16);
    const criteria = { reach, separation: 32, isReserved };
    const level = exactLevelContacts && rankLevelFoundationCenters(site, placement,
      (x, z) => observeBearingColumn(world, x, z), criteria);
    const centers = level ? level.centers : rankFoundationCenters(world, site, placement, supplementBearing, criteria);
    if (level) levelContacts[id] = { tested: level.tested, eligible: level.eligible, columns: level.columns, reach, stride: 4 };
    supplementCenters[id] = centers;
    return { centers, radius: level ? 2 : 6, stride: 1, supportApproach: !institution, tradeApproach: Boolean(institution),
      detourApproach: !institution };
  }
  const centers = pose ? placement.orientations.map(turn => {
    const [w, , d] = placement.dimensions;
    return [pose[0] + Math.floor((turn % 2 ? d : w) / 2), pose[1], pose[2] + Math.floor((turn % 2 ? w : d) / 2)];
  }) : plotCenters(placement, scoutCenters);
  return { centers, radius: pose ? 2 : 6, stride: 2, supportApproach: !trade && !institution,
    tradeApproach: Boolean(trade || institution),
    acceptPlacement: ({ plan }) => (!pose || plan.origin.every((value, axis) => value === pose[axis])) &&
      (exactTurn === undefined || plan.turns === exactTurn) };
}

if (scoutHomes) {
  const scanHome = adaptiveTownSearch ? surveyHearthTownPlot : surveyHearthCityPlot;
  const foundationSamples = new Map();
  const reserved = (x, z) => reservedDistrict(x, z) || reserveHomes && reservations.some(covers => covers(x, z));
  const screened = scoutHomes.map(id => {
    const entry = entries.get(id);
    if (!entry) return { id, state: 'source-unavailable', sourceRefusal: sourceRefusals.find(row => row.id === id) };
    const { blueprint, trade, overlay } = geometry.get(id);
    const options = scoutFoundationContacts ? {
      centers: rankFoundationCenters(world, site, entry.placement, foundationSamples,
        { reach: Math.min(256, size / 2 - 16), separation: 32, limit: scoutCenters, isReserved: reserved, rankClearanceSurfaces }),
      radius: 6, stride: 1, supportApproach: !trade, detourApproach: !trade, tradeApproach: trade,
    } : exactPlotOptions(entry);
    let candidate = null, attempts = 0;
    const refusals = {}, nativeRefusals = {};
    let firstApproachConflict;
    // Submit each ranked batch within the native planner's eight-center limit.
    for (let offset = 0; offset < options.centers.length && !candidate; offset += 8) {
      const result = scanHome(world, site, entry.placement, planBuildingPlacement, {
        ...options, centers: options.centers.slice(offset, offset + 8),
        isReserved: reserved, bearingColumnAt: (x, z) => observeBearingColumn(world, x, z),
        acceptPlacement(plot) {
          try {
            return trade ? probeNaturalTradeEntrance(world, { blueprint, traceTradeNavigation,
              expectedNavigation: expectedTradePositions.get(id) }, plot) :
              probeNaturalHearthEntrance(world, overlay, plot, hearthsDoorCrossing) === true;
          } catch (error) {
            if (!error.message.includes('budget exceeded') &&
                !['House approach is occupied', 'House foundation is occupied', 'House voxel is occupied',
                  'Service foundation is occupied', 'Service voxel is occupied'].includes(error.message)) throw error;
            nativeRefusals[error.message] = (nativeRefusals[error.message] ?? 0) + 1;
            if (error.message === 'House approach is occupied' && !firstApproachConflict) {
              const { plan, approachFill = [] } = plot;
              const overlap = approachFill.flatMap(approach => plan.foundation
                .filter(footing => footing.x === approach.x && footing.z === approach.z &&
                  footing.fromY < approach.toYExclusive && approach.fromY < footing.toYExclusive)
                .map(footing => ({ approach, footing })));
              firstApproachConflict = { origin: plan.origin, turns: plan.turns, overlap };
            }
            return false;
          }
        },
      });
      candidate = result.candidate;
      attempts += result.attempts;
      for (const [reason, count] of Object.entries(result.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
    }
    if (candidate && reserveHomes) reserveCandidate(candidate);
    return { id, sourceVersion: entry.sourceVersion, centers: options.centers.length, attempts, refusals,
      ...(reusedFixtureSources.has(id) ? { fixtureGeometryReview: reusedFixtureSources.get(id) } : {}),
      ...(Object.keys(nativeRefusals).length ? { nativeRefusals } : {}),
      ...(firstApproachConflict ? { firstApproachConflict } : {}), candidate: candidate ? { origin: candidate.plan.origin, turns: candidate.plan.turns,
        foundationCells: candidate.plan.foundationCells, approach: candidate.approaches[0] } : null };
  });
  assert.deepEqual(world.save(), before);
  console.log(JSON.stringify({ builderHead, generator, site, district: { minX, minZ, size,
    ...(censusReady ? { usable: usable.at(-1) } : { screenedBearingColumns: contactColumns.size }) },
    reservedTogether: reserveHomes, scoutCenters, ...(scoutFoundationContacts ? { rankOriginalFoundationContacts: true } : {}),
    ...(rankClearanceSurfaces ? { rankClearanceSurfaces } : {}), ...(tradeScout ? { tradeScout } : {}),
    screened, productionAdmitted: false }, null, 2));
  process.exit(0);
}

const townAnchors = [], townCorridors = new Map(), townLinks = [];
let townRouteRefusals = 0;
function joinSelectedTownPlots(candidate) {
  const reserved = hearthPlotReservation(candidate);
  for (const [x, , z] of townCorridors.values()) if (reserved(x, z)) return null;
  const end = candidate.approaches[0].at(-1);
  if (!townAnchors.length) return { end, link: [] };
  const cost = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
  const nearby = townAnchors.toSorted((a, b) => cost(a) - cost(b)).slice(0, 3);
  for (const start of nearby) {
    const connection = findVillageConnection(world, site, start, end,
      (x, z) => reservedDistrict(x, z) || reserved(x, z) || reservations.some(check => check(x, z)),
      { bearingColumnAt: (x, z) => observeBearingColumn(world, x, z) });
    if (connection?.forward.ok && connection.reverse.ok) return { end, link: connection.route };
  }
  return null;
}

let eligibilityWithdrawn = false;
function townContactOptions({ canonicalId, placement }) {
  const { trade, institution } = geometry.get(canonicalId);
  const centers = rankFoundationCenters(world, site, placement, supplementBearing, {
    reach: Math.min(256, size / 2 - 16), separation: 32, rankClearanceSurfaces,
    isReserved: (x, z) => reservedDistrict(x, z) || reservations.some(covers => covers(x, z)),
  });
  supplementCenters[canonicalId] = centers;
  return { centers, radius: 8, stride: 2, supportApproach: !trade && !institution,
    tradeApproach: Boolean(trade || institution), detourApproach: !trade && !institution };
}
const survey = surveySettlement({ getWorld: () => world, regionX, regionZ, catalog, isGeographicallyEligible: () => !eligibilityWithdrawn,
  requireFunctionalComposition,
  isReserved: reservedDistrict, candidatesPerPlot: resumeFlag || housingTarget || biome === 'snow' || adaptiveTownSearch ? entries.size : 24,
  plotPriority: housingTarget ? ({ canonicalId, placement: { dimensions: [width, , depth] } }) =>
    selectedBeds < housingTarget ? (housingById.get(canonicalId) ?? 0) / (width * depth) : 0 : undefined,
  observeBearingColumn,
  plotOptions: rankTownContacts ? townContactOptions : startsWithDistricts ? undefined : exactPlotOptions,
  fallbackPlotOptions: adaptiveCitySearch && !rankTownContacts ? entry => {
    if (!censusReady) {
      fallbackAfter = selected.length;
      prepareCensus();
    }
    return exactPlotOptions(entry);
  } : undefined,
  verifyPlot({ canonicalId: id, size, category }, candidate) {
    const { blueprint, trade, overlay } = geometry.get(id);
    let walks;
    try {
      walks = trade ? probeNaturalTradeEntrance(world, { blueprint, traceTradeNavigation,
        expectedNavigation: expectedTradePositions.get(id) }, candidate) :
        probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing);
    } catch (error) {
      const occupiedTownPlot = adaptiveTownSearch && ['House approach is occupied', 'House foundation is occupied',
        'House voxel is occupied'].includes(error.message);
      if (!occupiedTownPlot && !extraHearths.has(id) && !error.message.includes('budget exceeded') &&
          !error.message.includes('unresolved')) throw error;
      walks = false;
    }
    if (!walks) {
      refused[id] = (refused[id] ?? 0) + 1;
      return false;
    }
    if (connectTownPlots) {
      const connection = joinSelectedTownPlots(candidate);
      if (!connection) {
        townRouteRefusals++;
        return false;
      }
      townAnchors.push(connection.end);
      if (connection.link.length) {
        townLinks.push(connection.link.length);
        for (const point of connection.link.slice(1, -1)) townCorridors.set(point[0] + ',' + point[2], point);
      }
    }
    if (!defaultCitySearch) reserveCandidate(candidate);
    if (housingTarget) selectedBeds += housingById.get(id) ?? 0;
    const { origin, turns, sourceVersion, foundationCells } = candidate.plan;
    selected.push({ id, sourceVersion, origin, turns, foundationCells, size, category });
    console.error('Surveyed native ' + classification + ' plot', selected.length, id);
    return true;
  },
});
assert.deepEqual(world.save(), before);
const unplacedHomes = [...housingById].filter(([id, beds]) => beds > 0 && !selected.some(plot => plot.id === id))
  .map(([id, beds]) => ({ id, beds, sourceVersion: entries.get(id).sourceVersion }));
const replayedPrefixPlots = resumeFlag && selected.filter(({ id, origin, turns }) => {
  const requested = poses.get(id);
  return requested && origin.every((coordinate, axis) => coordinate === requested[axis]) &&
    (!poseTurns.has(id) || turns === poseTurns.get(id));
}).length;
const incompleteReplay = resumeFlag && replayedPrefixPlots !== poses.size;
const evidence = { builderHead, generator, site, ...(predecessor ? { predecessor } : {}), ...(defaultCitySearch ? { defaultCitySearch } : {}),
  ...(adaptiveCitySearch ? { adaptiveCitySearch: { fallbackAfter: fallbackAfter ?? null } } : {}),
  ...(housingTarget ? { housing: { target: housingTarget, offeredBeds, selectedBeds, unplacedHomes } } : {}),
  ...(sheet ? { originalCatalogRehearsal: { technicalSheetSha256: sha(sheetBytes), missingApprovalRefused: true } } : {}),
  ...(censusReady ? { census: { minX, minZ, size, columns: size ** 2, usable: usable.at(-1) } } : {}),
  ...(neighborSites.length ? { protectedNeighborSites: neighborSites.map(({ id }) => id) } : {}),
  offered: entries.size, expanded, ...(poseBytes ? { shortlistedPosesSha256: sha(poseBytes) } : {}),
  ...(supplementalHomes.length ? { supplementalHomes } : {}),
  ...(civicHalls.size ? { supplementalCivicHalls: [...civicHalls] } : {}),
  ...(contactResume ? { supplementCenters } : {}),
  ...(exactLevelContacts ? { levelContacts } : {}),
  ...(resumeFlag ? { requestedPrefixPlots: poses.size, replayedPrefixPlots } : {}),
  ...(connectTownPlots ? { townPlotConnections: { admitted: townLinks, refused: townRouteRefusals } } : {}),
  ...(rankTownContacts ? { townContactCenters: supplementCenters } : {}),
  ...(rankClearanceSurfaces ? { rankClearanceSurfaces } : {}),
  ...(requireFunctionalComposition ? { requireFunctionalComposition } : {}),
  selected, refused, sourceRefusals, productionAdmitted: false };
if (!survey.ok || surveyOnly || incompleteReplay || selectedBeds < housingTarget) {
  const state = incompleteReplay ? 'incomplete-prefix-replay' :
    !survey.ok ? survey.state : surveyOnly ? 'reserved-default-seed' : 'insufficient-housing';
  console.log(JSON.stringify({ ...evidence, state,
    minimum: survey.minimum, ...(survey.missing ? { missingFunctions: survey.missing } : {}),
    ...(survey.ok ? { surveyedTwoWayLinks: survey.links.length } : {}),
    ...(surveyOnly ? { surveyOnly } : {}) }, null, 2));
  process.exitCode = 1;
} else {
  let placement, paved;
  const nativeWriter = writeLease ? { withdrawEligibility() {
    eligibilityWithdrawn = true;
    return () => { eligibilityWithdrawn = false; };
  } } : undefined;
  const native = await replaySurveyedSettlement({ world, survey, catalog, priorSave,
    buildHearthsDoorSuccessor: blueprint => geometry.get(blueprint.id).overlay, hearthsDoorCrossing, nativeWriter,
    traceTradeNavigation, expectedTradePositions, retainNaturalApproaches: true, measureUpper: true,
    capture: record => { placement = record; }, captureRoad: record => { paved = record; } });
  assert.deepEqual(world.save(), before);
  assert.equal(native.paved?.state, 'staged');
  const scope = { site: site.id, seed, generator };
  const selection = selected.map(({ id: canonicalId, sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns }));
  const tavern = survey.plots.find(({ entry }) => entry.category === 'tavern');
  const tavernWalk = native.buildings.find(({ id }) => id === tavern?.entry.canonicalId)?.exteriorWalk;
  const stockEntrance = tavernWalk && { canonicalId: tavern.entry.canonicalId,
    anchor: tavern.candidate.plan.entrances[0], from: tavernWalk.from };
  const { stage } = openVillagePlacementStage(paved, scope);
  if (stagePath) await writeFile(stagePath, JSON.stringify({ placement, paved, layout: 'natural-' + biome + '-' + classification }), { flag: 'wx' });
  console.log(JSON.stringify({ ...evidence, scope, selection, ...(stockEntrance ? { stockEntrance } : {}),
    placementSha256: sha(placement), placementBytes: Buffer.byteLength(placement),
    pavedSaveSha256: sha(JSON.stringify(stage.staged)), pavedVersion: JSON.parse(paved).version, native }, null, 2));
}
