import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { known, lootTables, mobIds, resolvePreview } from '../src/age-of-artifice/lr/loot.mjs';
import { catalog as materialCatalog } from '../src/age-of-artifice/rm/catalog.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,
  isGeneratedDungeonGenerator } from '../src/environment-ground.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY } from '../src/seeds.mjs';
import { villagePlacementWitnessKey } from '../src/civilization/placement-owner.mjs';
import { villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { isDerivedVillageRoadStage, openVillagePlacementStage, villagePlacementStageScope, villagePlacementReceiptReference,
  villagePlacementIncludesPack3 } from '../src/civilization/placement-stage.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { PACK5_GPU_RESIDENT_BYTES } from '../src/pack5-integration/terrain-buffer.mjs';
import { DEFAULT_ACTIVE_MOBS, DEFAULT_MOB_ROSTER_SIZE } from '../src/mobs/engine.mjs';

const root = resolve(import.meta.dirname, '..'), scope = '/Mythwrought/';
const serviceArg = process.argv.find(arg => arg.startsWith('--village-service='));
const currentAlphaCity = process.argv.includes('--current-alpha-city');
const alphaCity = currentAlphaCity || process.argv.includes('--alpha-city');
const temperateCity = alphaCity || process.argv.includes('--temperate-city');
const mountainCityArg = process.argv.find(arg => arg.startsWith('--mountain-city='));
const mountainCity = mountainCityArg ? JSON.parse(await readFile(mountainCityArg.slice('--mountain-city='.length), 'utf8')) : null;
const mountainCityEvidence = mountainCity ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-v45-mountain-graded-city-native.json'), 'utf8')) : null;
const frostpinePath = process.argv.find(arg => arg.startsWith('--frostpine='))?.slice('--frostpine='.length);
const frostpine = frostpinePath ? { placement: await readFile(frostpinePath, 'utf8') } : null;
const frostpineEvidence = frostpine ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v328-frostpine-native-repair.json'), 'utf8')) : null;
const winterglassPath = process.argv.find(arg => arg.startsWith('--winterglass='))?.slice('--winterglass='.length);
assert.ok(!winterglassPath || frostpine, 'Winterglass requires the authenticated Frostpine predecessor');
const winterglass = winterglassPath ? JSON.parse(await readFile(winterglassPath, 'utf8')) : null;
const winterglassEvidence = winterglass ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v328-winterglass-linked-native.json'), 'utf8')) : null;
const northglazePath = process.argv.find(arg => arg.startsWith('--northglaze='))?.slice('--northglaze='.length);
assert.ok(!northglazePath || winterglass, 'Northglaze requires the authenticated Winterglass predecessor');
const northglaze = northglazePath ? JSON.parse(await readFile(northglazePath, 'utf8')) : null;
const northglazeEvidence = northglaze ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v328-northglaze-linked-native.json'), 'utf8')) : null;
const snowHouseRoadPath = process.argv.find(arg => arg.startsWith('--snow-house-road='))?.slice('--snow-house-road='.length);
assert.ok(!snowHouseRoadPath || northglaze, 'The snow street requires all three authenticated houses');
const snowHouseRoad = snowHouseRoadPath ? await readFile(snowHouseRoadPath, 'utf8') : null;
const snowHouseRoadEvidence = snowHouseRoad ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v328-snow-house-road-native.json'), 'utf8')) : null;
const avalancheHospitalPath = process.argv.find(arg => arg.startsWith('--avalanche-hospital='))?.slice('--avalanche-hospital='.length);
assert.ok(!avalancheHospitalPath || snowHouseRoad, 'The hospital requires the authenticated paved snow district');
const avalancheHospital = avalancheHospitalPath ? JSON.parse(await readFile(avalancheHospitalPath, 'utf8')) : null;
const avalancheHospitalEvidence = avalancheHospital ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v328-snow-district-infirmary-native.json'), 'utf8')) : null;
const avalancheTreatment = process.argv.includes('--avalanche-treatment');
assert.ok(!avalancheTreatment || avalancheHospital, 'Hospital treatment requires its authenticated original placement');
const rimeglassPath = process.argv.find(arg => arg.startsWith('--rimeglass='))?.slice('--rimeglass='.length);
assert.ok(!rimeglassPath || avalancheHospital, 'Rimeglass requires the authenticated hospital district');
const rimeglass = rimeglassPath ? JSON.parse(await readFile(rimeglassPath, 'utf8')) : null;
const rimeglassEvidence = rimeglass ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v329-rimeglass-district-native.json'), 'utf8')) : null;
const rimeglassVisuals = process.argv.find(arg => arg.startsWith('--rimeglass-visuals='))?.slice('--rimeglass-visuals='.length);
assert.ok(rimeglassVisuals === undefined || rimeglass && rimeglassVisuals, 'Rimeglass capture requires its stage and an output directory');
const snowDistrictStreetsPath = process.argv.find(arg => arg.startsWith('--snow-district-streets='))?.slice('--snow-district-streets='.length);
assert.ok(!snowDistrictStreetsPath || rimeglass, 'The snow street extensions require the authenticated manor district');
const snowDistrictStreets = snowDistrictStreetsPath ? JSON.parse(await readFile(snowDistrictStreetsPath, 'utf8')) : null;
const snowDistrictStreetProof = snowDistrictStreets ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v329-snow-district-streets-native.json'), 'utf8')) : null;
const duneflutePath = process.argv.find(arg => arg.startsWith('--duneflute-town='))?.slice('--duneflute-town='.length);
const dunefluteTown = duneflutePath ? JSON.parse(await readFile(duneflutePath, 'utf8')) : null;
const dunefluteEvidence = dunefluteTown ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v286-duneflute-native.json'), 'utf8')) : null;
const dunefluteResidencePath = process.argv.find(arg => arg.startsWith('--duneflute-residence='))?.slice('--duneflute-residence='.length);
assert.ok(!dunefluteResidencePath || dunefluteTown, 'A Duneflute residence needs the original tavern stage');
const dunefluteInnkeeper = process.argv.includes('--duneflute-innkeeper');
assert.ok(!dunefluteInnkeeper || dunefluteResidencePath, 'The innkeeper requires both exact town placements');
const dunefluteRoad = process.argv.includes('--duneflute-road');
assert.ok(!dunefluteRoad || dunefluteResidencePath, 'The Duneflute road needs both original buildings');
const dunefluteRoadEvidence = dunefluteRoad ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v286-duneflute-road-native.json'), 'utf8')).residence.road : null;
const larkhollowPath = process.argv.find(arg => arg.startsWith('--larkhollow-village='))?.slice('--larkhollow-village='.length);
const larkhollowVillage = larkhollowPath ? JSON.parse(await readFile(larkhollowPath, 'utf8')) : null;
const woodlandArg = process.argv.find(arg => arg.startsWith('--woodland-services='));
const woodland = woodlandArg ? JSON.parse(await readFile(woodlandArg.slice('--woodland-services='.length), 'utf8')) : null;
const woodlandEvidence = woodland ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v318-woodland-pocket-services-native.json'), 'utf8')) : null;
const woodlandPredecessor = woodland ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v302-woodland-greenbriar-native.json'), 'utf8')) : null;
const larkhollowEvidence = larkhollowVillage ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v287-larkhollow-native.json'), 'utf8')) : null;
const snowCottagePath = process.argv.find(arg => arg.startsWith('--snow-cottage='))?.slice('--snow-cottage='.length);
const snowTavernPath = process.argv.find(arg => arg.startsWith('--snow-tavern='))?.slice('--snow-tavern='.length);
const snowRoadPath = process.argv.find(arg => arg.startsWith('--snow-road='))?.slice('--snow-road='.length);
const snowBathhousePath = process.argv.find(arg => arg.startsWith('--snow-bathhouse='))?.slice('--snow-bathhouse='.length);
const snowBarnPath = process.argv.find(arg => arg.startsWith('--snow-barn='))?.slice('--snow-barn='.length);
const snowStablePath = process.argv.find(arg => arg.startsWith('--snow-stable='))?.slice('--snow-stable='.length);
const snowGreenhousePath = process.argv.find(arg => arg.startsWith('--snow-greenhouse='))?.slice('--snow-greenhouse='.length);
const snowInnkeeper = process.argv.includes('--snow-innkeeper');
const snowFocused = snowInnkeeper || Boolean(snowBathhousePath);
const snowFixturePath = snowCottagePath ?? snowTavernPath ?? snowRoadPath;
assert.ok([snowCottagePath, snowTavernPath, snowRoadPath].filter(Boolean).length <= 1, 'Choose one Snow fixture');
assert.ok(!snowFocused || snowRoadPath, 'Use the paved Snow fixture for the innkeeper or bathhouse');
assert.ok(!snowBarnPath || snowBathhousePath, 'The Snowroot barn follows the original Hearthfrost bathhouse');
assert.ok(!snowStablePath || snowBarnPath, 'The Icetrail stable follows the original Snowroot barn');
assert.ok(!snowGreenhousePath || snowStablePath, 'The Snowbud greenhouse follows the original Icetrail stable');
const snowCottage = snowFixturePath ? JSON.parse(await readFile(snowFixturePath, 'utf8')) : null;
const snowTavern = snowTavernPath || snowRoadPath ? snowCottage.extension : null;
const snowRoad = snowRoadPath ? snowCottage.paved : null;
const snowCottageEvidence = snowCottage ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04',
  snowTavern ? 'v312-snow-tavern-native.json' : 'v311-snow-cottage-native.json'), 'utf8')) : null;
const snowTavernEvidence = snowCottageEvidence?.tavern;
const snowRoadEvidence = snowRoadPath ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v313-snow-village-road-native.json'), 'utf8')).road : null;
const snowExtensions = await Promise.all([
  { key: 'bathhouse', path: snowBathhousePath, proof: 'v315-snow-bathhouse-native.json' },
  { key: 'barn', path: snowBarnPath, proof: 'v315-snow-farm-barn-native.json' },
  { key: 'stable', path: snowStablePath, proof: 'v315-snow-stable-native.json' },
  { key: 'greenhouse', path: snowGreenhousePath, proof: 'v315-snow-greenhouse-native.json' },
].filter(row => row.path).map(async ({ key, path, proof }) => {
  const [bundle, evidence] = await Promise.all([
    readFile(path, 'utf8').then(JSON.parse),
    readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04', proof), 'utf8').then(JSON.parse),
  ]);
  return { key, bundle, evidence };
}));
const dualPath = process.argv.find(arg => arg.startsWith('--larkhollow-after-duneflute='))?.slice('--larkhollow-after-duneflute='.length);
const thirdPath = process.argv.find(arg => arg.startsWith('--temperate-after-larkhollow='))?.slice('--temperate-after-larkhollow='.length);
assert.ok(!dualPath || dunefluteRoad, 'The Forest settlement needs the exact Duneflute buildings and road');
assert.ok(!thirdPath || dualPath, 'The temperate settlement needs the exact combined Forest and Duneflute save');
const secondaryCivicServices = process.argv.includes('--temperate-shared-services');
assert.ok(!secondaryCivicServices || thirdPath, 'The civic institutions need the exact shared temperate settlement');
const thirdFirstResidence = process.argv.find(arg => arg.startsWith('--temperate-shared-first-residence='))?.slice('--temperate-shared-first-residence='.length);
const thirdSecondResidence = process.argv.find(arg => arg.startsWith('--temperate-shared-second-residence='))?.slice('--temperate-shared-second-residence='.length);
assert.ok(!thirdFirstResidence || secondaryCivicServices, 'The shared residence needs both civic buildings');
assert.ok(!thirdSecondResidence || thirdFirstResidence, 'The sixth shared building needs the first residence');
const thirdResidences = await Promise.all([thirdFirstResidence, thirdSecondResidence].filter(Boolean).map(async (path, index) => {
  const stage = JSON.parse(await readFile(path, 'utf8'));
  const proof = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
    'v292-shared-' + ['first', 'second'][index] + '-residence-native.json'), 'utf8'));
  assert.equal(createHash('sha256').update(stage.record).digest('hex'), proof.replay.stage.sha256);
  return { ...stage, proof };
}));
const settlementMapDiscovery = process.argv.includes('--settlement-map-discovery');
assert.ok(!settlementMapDiscovery || thirdPath, 'The settlement map replay needs all three native settlements');
const dualStage = dualPath ? JSON.parse(await readFile(dualPath, 'utf8')).placement : null;
const dualEvidence = dualStage ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v289-dual-settlement-native.json'), 'utf8')) : null;
if (dualStage) assert.equal(createHash('sha256').update(dualStage).digest('hex'), dualEvidence.placementSha256);
const thirdStage = thirdPath ? JSON.parse(await readFile(thirdPath, 'utf8')) : null;
const thirdEvidence = thirdStage ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04',
  secondaryCivicServices ? 'v292-three-settlements-services-native.json' : 'v290-three-settlements-native.json'), 'utf8')) : null;
if (thirdStage) {
  for (const name of ['placement', 'paved']) {
    assert.equal(createHash('sha256').update(thirdStage[name]).digest('hex'), thirdEvidence.stageHashes[name]);
  }
  if (secondaryCivicServices) {
    for (const name of ['service', 'secondService']) {
      assert.equal(createHash('sha256').update(thirdStage[name].record).digest('hex'), thirdEvidence.stageHashes[name]);
    }
  }
}
const nativeHousePath = process.argv.find(arg => arg.startsWith('--native-original-house='))?.slice('--native-original-house='.length);
const nativeHouseEvidencePath = process.argv.find(arg => arg.startsWith('--native-original-house-evidence='))?.slice('--native-original-house-evidence='.length);
const nativeHouseVisuals = process.argv.find(arg => arg.startsWith('--native-original-house-visual='))?.slice('--native-original-house-visual='.length);
assert.equal(Boolean(nativeHousePath), Boolean(nativeHouseEvidencePath && nativeHouseVisuals),
  'The original house requires the exact native stage, its evidence and a visual output directory.');
const nativeHouseBytes = nativeHousePath ? await readFile(nativeHousePath) : null;
const nativeHouse = nativeHouseBytes ? { placement: (nativeHousePath.endsWith('.gz') ?
  gunzipSync(nativeHouseBytes) : nativeHouseBytes).toString('utf8') } : null;
const nativeHouseReport = nativeHouse ? JSON.parse(await readFile(nativeHouseEvidencePath, 'utf8')) : null;
if (nativeHouse) assert.ok(nativeHouseReport.replay?.exactLeasedWrite && nativeHouseReport.witness?.entrances?.length &&
  /^r1:house:/.test(nativeHouseReport.canonicalId));
const nativeHouseEvidence = nativeHouseReport && { seed: nativeHouseReport.seed, generator: nativeHouseReport.generator,
  site: { id: nativeHouseReport.site }, placementSha256: nativeHouseReport.stageSha256 };
const singlePlotEvidence = frostpineEvidence ?? mountainCityEvidence ?? dunefluteEvidence ?? larkhollowEvidence ?? snowCottageEvidence ?? nativeHouseEvidence;
const surveyedVillageArg = process.argv.find(arg => /^--surveyed-(?:settlement|(?:temperate-)?village)=/.test(arg));
const surveyedVillagePath = surveyedVillageArg?.slice(surveyedVillageArg.indexOf('=') + 1);
const surveyedVillage = surveyedVillagePath ? JSON.parse(await readFile(surveyedVillagePath, 'utf8')) : null;
const surveyedGeneratedVillage = surveyedVillage?.layout === 'generated-desert-village';
const surveyedProtectedOasis = process.argv.includes('--surveyed-protected-oasis');
assert.ok(!surveyedProtectedOasis || surveyedVillage?.layout === 'natural-oasis' && surveyedVillage.paved,
  'The protected oasis requires the natural oasis placement and road stages.');
let surveyedEvidenceName = 'v293-surveyed-village-native.json';
if (surveyedVillage?.paved) surveyedEvidenceName = 'v294-surveyed-village-paving-native.json';
if (surveyedVillage?.layout === 'natural-districts') surveyedEvidenceName = 'v294-natural-district-village-native.json';
if (surveyedVillage?.layout === 'natural-oasis') surveyedEvidenceName = 'v294-natural-oasis-village-native.json';
if (surveyedProtectedOasis) surveyedEvidenceName = 'v333-protected-oasis-settlement-native.json';
if (surveyedVillage?.layout === 'natural-town') surveyedEvidenceName = 'v298-natural-desert-town-native.json';
if (surveyedVillage?.layout === 'natural-town-paved') surveyedEvidenceName = 'v299-paved-desert-town-native.json';
const surveyedNaturalDesertCity = surveyedVillage?.layout === 'natural-desert-city';
if (surveyedNaturalDesertCity) surveyedEvidenceName = 'v323-seed42-twenty-building-city-native.json';
const surveyedNaturalTemperateCity = surveyedVillage?.layout === 'natural-temperate-city';
const athenaeumLibrarian = process.argv.includes('--athenaeum-librarian');
assert.ok(!athenaeumLibrarian || surveyedNaturalTemperateCity, 'The librarian requires the signed temperate city stage.');
if (surveyedNaturalTemperateCity) surveyedEvidenceName = 'v324-negative88-temperate-city-native.json';
const surveyedSnowInstitutions = surveyedVillage?.layout === 'original-snow-institutions';
if (surveyedSnowInstitutions) surveyedEvidenceName = 'v330-signed-snow-institutions-native.json';
const signedSnowTavernPath = process.argv.find(arg => arg.startsWith('--signed-snow-tavern='))?.slice('--signed-snow-tavern='.length);
assert.ok(!signedSnowTavernPath || surveyedSnowInstitutions, 'The original Hearthspruce tavern requires the signed Snow institutions.');
const signedSnowTavern = signedSnowTavernPath ? JSON.parse(await readFile(signedSnowTavernPath, 'utf8')) : null;
const signedSnowTavernEvidence = signedSnowTavern ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v330-signed-snow-tavern-native.json'), 'utf8')) : null;
const signedSnowInnPath = process.argv.find(arg => arg.startsWith('--signed-snow-inn='))?.slice('--signed-snow-inn='.length);
assert.ok(!signedSnowInnPath || signedSnowTavern, 'The original Meltglass inn requires the signed Hearthspruce tavern.');
const signedSnowInn = signedSnowInnPath ? JSON.parse(await readFile(signedSnowInnPath, 'utf8')) : null;
const signedSnowInnEvidence = signedSnowInn ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-inn-native.json'), 'utf8')) : null;
const signedSnowStreetsPath = process.argv.find(arg => arg.startsWith('--signed-snow-streets='))?.slice('--signed-snow-streets='.length);
assert.ok(!signedSnowStreetsPath || signedSnowInn, 'The northern streets require the signed Meltglass inn.');
const signedSnowStreets = signedSnowStreetsPath ? JSON.parse(await readFile(signedSnowStreetsPath, 'utf8')) : null;
const signedSnowStreetProof = signedSnowStreets ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-streets-native.json'), 'utf8')) : null;
const signedSnowLibraryPath = process.argv.find(arg => arg.startsWith('--signed-snow-library='))?.slice('--signed-snow-library='.length);
assert.ok(!signedSnowLibraryPath || signedSnowStreets, 'The original Snow library requires the paved northern district.');
const signedSnowLibrary = signedSnowLibraryPath ? JSON.parse(await readFile(signedSnowLibraryPath, 'utf8')) : null;
const signedSnowLibraryEvidence = signedSnowLibrary ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-library-native.json'), 'utf8')) : null;
const signedSnowBarnPath = process.argv.find(arg => arg.startsWith('--signed-snow-barn='))?.slice('--signed-snow-barn='.length);
assert.ok(!signedSnowBarnPath || signedSnowLibrary, 'The original Fircrest barn requires the signed Snow library.');
const signedSnowBarn = signedSnowBarnPath ? JSON.parse(await readFile(signedSnowBarnPath, 'utf8')) : null;
const signedSnowBarnEvidence = signedSnowBarn ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-barn-native.json'), 'utf8')) : null;
const westernSnowStreetsPath = process.argv.find(arg => arg.startsWith('--signed-snow-western-streets='))?.slice('--signed-snow-western-streets='.length);
assert.ok(!westernSnowStreetsPath || signedSnowBarn, 'The western Snow streets require the signed Fircrest barn.');
const westernSnowStreets = westernSnowStreetsPath ? JSON.parse(await readFile(westernSnowStreetsPath, 'utf8')) : null;
const westernSnowStreetProof = westernSnowStreets ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v331-signed-snow-western-streets-native.json'), 'utf8')) : null;
const signedSnowStablePath = process.argv.find(arg => arg.startsWith('--signed-snow-stable='))?.slice('--signed-snow-stable='.length);
assert.ok(!signedSnowStablePath || westernSnowStreets, 'The Frostbarrow stable requires the paved western district.');
const signedSnowStable = signedSnowStablePath ? JSON.parse(await readFile(signedSnowStablePath, 'utf8')) : null;
const signedSnowStableEvidence = signedSnowStable ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v333-signed-snow-stable-native.json'), 'utf8')) : null;
const stableStreet = signedSnowStableEvidence?.paving;
const signedSnowProposals = [];
for (const name of ['frostpine', 'winterglass', 'northglaze']) {
  const flag = '--signed-snow-' + name + '=';
  const path = process.argv.find(arg => arg.startsWith(flag))?.slice(flag.length);
  if (!path) continue;
  assert.ok(signedSnowStable && signedSnowProposals.length === ['frostpine', 'winterglass', 'northglaze'].indexOf(name),
    'Northern residence proposals require Frostbarrow and all preceding proposal stages.');
  const [witness, evidence] = await Promise.all([
    readFile(path, 'utf8').then(JSON.parse),
    readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04/v333-signed-snow-' + name + '-native.json'), 'utf8').then(JSON.parse),
  ]);
  signedSnowProposals.push({ witness, evidence, extension: 'snow-signed-' + name + '-proposal' });
}
const focusedSnowProposals = signedSnowProposals.slice(signedSnowProposals.length >= 2 ? 1 : 0);
const focalSnowStreets = focusedSnowProposals.length ? focusedSnowProposals.map(({ evidence }) => evidence.paving) :
  stableStreet ? [stableStreet] : [];
const signedSnowOwnerEdits = process.argv.includes('--signed-snow-owner-edits');
const signedSnowLibrarian = process.argv.includes('--signed-snow-librarian');
assert.ok(!signedSnowLibrarian || signedSnowLibrary && !signedSnowBarn,
  'The targeted librarian replay uses the signed Library stage as its last placement.');
const signedSnowInnkeeper = process.argv.includes('--signed-snow-innkeeper');
assert.ok(!signedSnowInnkeeper || signedSnowInn && !signedSnowLibrary,
  'The targeted innkeeper replay uses the signed Meltglass inn without later building placements.');
const focusedSnowBuilding = signedSnowInnkeeper ? signedSnowInnEvidence :
  focusedSnowProposals.at(-1)?.evidence ?? signedSnowStableEvidence ?? signedSnowBarnEvidence ?? signedSnowLibraryEvidence;
const allSignedSnowStreets = [...(signedSnowStreetProof?.streets ?? []), ...(westernSnowStreetProof?.streets ?? []),
  ...(stableStreet ? [stableStreet] : []), ...signedSnowProposals.map(({ evidence }) => evidence.paving)];
const signedSnowStages = [
  { record: signedSnowTavern?.record, extension: 'snow-signed-tavern', building: signedSnowTavernEvidence },
  { record: signedSnowInn?.record, extension: 'snow-signed-inn', building: signedSnowInnEvidence },
  ...(signedSnowStreetProof?.streets.map(({ extension, stageSha256 }, index) => ({
    record: signedSnowStreets.records[index], extension, stageSha256,
  })) ?? []),
  { record: signedSnowLibrary?.record, extension: 'snow-signed-library', building: signedSnowLibraryEvidence },
  { record: signedSnowBarn?.record, extension: 'snow-signed-farm-barn', building: signedSnowBarnEvidence },
  ...(westernSnowStreetProof?.streets.map(({ extension, stageSha256 }, index) => ({
    record: westernSnowStreets.records[index], extension, stageSha256,
  })) ?? []),
  { record: signedSnowStable?.record, extension: 'snow-signed-stable', building: signedSnowStableEvidence },
  { record: signedSnowStable?.street, extension: stableStreet?.extension, stageSha256: stableStreet?.stageSha256 },
  ...signedSnowProposals.flatMap(({ witness, evidence, extension }) => [
    { record: witness.record, extension, building: { ...evidence, sourceVersion: evidence.proposedVersion } },
    { record: witness.street, extension: evidence.paving.extension, stageSha256: evidence.paving.stageSha256 },
  ]),
].filter(({ record }) => record);
const surveyedNaturalCity = surveyedNaturalDesertCity || surveyedNaturalTemperateCity || surveyedSnowInstitutions;
const surveyedCityWall = surveyedVillage?.layout === 'duneclasp-city-wall';
if (surveyedCityWall) surveyedEvidenceName = 'v319-duneclasp-compact-native.json';
const duneclaspDistrict = surveyedVillage?.layout === 'duneclasp-city-district';
if (duneclaspDistrict) surveyedEvidenceName = 'v320-duneclasp-district-native.json';
const duneclaspGatesPath = process.argv.find(arg => arg.startsWith('--duneclasp-gates='))?.slice('--duneclasp-gates='.length);
assert.ok(!duneclaspGatesPath || duneclaspDistrict, 'The gates require the original Duneclasp district.');
const duneclaspGates = duneclaspGatesPath ? JSON.parse(await readFile(duneclaspGatesPath, 'utf8')) : null;
const duneclaspGatesEvidence = duneclaspGates ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v321-duneclasp-connected-gates-native.json'), 'utf8')) : null;
const duneclaspTradePath = process.argv.find(arg => arg.startsWith('--duneclasp-trade='))?.slice('--duneclasp-trade='.length);
assert.ok(!duneclaspTradePath || duneclaspGates, 'The original trade district needs the connected gate save.');
const duneclaspTrade = duneclaspTradePath ? JSON.parse(await readFile(duneclaspTradePath, 'utf8')) : null;
const duneclaspTradeEvidence = duneclaspTrade ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v321-duneclasp-trade-district-native.json'), 'utf8')) : null;
const duneclaspSite = surveyedCityWall ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v318-duneclasp-city-siting.json'), 'utf8')).explored.find(row => row.accepted) : null;
const surveyedMountainVillage = surveyedVillage?.layout === 'natural-mountain-village';
if (surveyedMountainVillage) surveyedEvidenceName = 'v318-mountain-foothill-village-native.json';
const surveyedNaturalWoodland = surveyedVillage?.layout === 'natural-woodland';
const surveyedWoodland = surveyedNaturalWoodland || surveyedVillage?.layout === 'woodland-village';
if (surveyedWoodland) surveyedEvidenceName = surveyedNaturalWoodland
  ? 'v318-woodland-clearings-village-native.json' : 'v318-woodland-unified-native.json';
const surveyedNativeTown = /^natural-(?:desert|temperate|snow|mountain|enchanted-forest)-town$/.test(surveyedVillage?.layout ?? '');
const surveyedNaturalSnow = surveyedVillage?.layout === 'natural-snow-village';
const surveyedSnow = surveyedNaturalSnow || surveyedVillage?.layout === 'snow-village';
const surveyedBrookmere = surveyedVillage?.layout === 'natural-brookmere';
const surveyedDuneflute = surveyedVillage?.layout === 'natural-duneflute-town';
const verifySurveyedHearthSave = surveyedSnow || surveyedWoodland || surveyedMountainVillage || surveyedBrookmere || surveyedDuneflute ||
  surveyedGeneratedVillage || surveyedNativeTown;
const verifySurveyedStockSave = verifySurveyedHearthSave || surveyedProtectedOasis;
if (surveyedSnow) surveyedEvidenceName = surveyedNaturalSnow
  ? 'v316-snow-terrain-corridor-native.json' : 'v315-snow-cohort-paved-native.json';
const surveyedEvidencePath = process.argv.find(arg => arg.startsWith('--surveyed-evidence='))?.slice('--surveyed-evidence='.length);
const surveyedPredecessorPath = process.argv.find(arg => arg.startsWith('--surveyed-predecessor='))?.slice('--surveyed-predecessor='.length);
assert.ok(!surveyedEvidencePath || surveyedVillage, 'An explicit survey report requires its placement fixture.');
assert.ok(!surveyedGeneratedVillage || surveyedEvidencePath, 'A generated village requires its exact native survey report.');
const surveyedEvidence = surveyedVillage ? JSON.parse(await readFile(surveyedEvidencePath ??
  resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04', surveyedEvidenceName), 'utf8')) : null;
function entranceFromExteriorWalk({ from, to }) {
  const eastWest = Math.abs(to[0] - from[0]) > Math.abs(to[2] - from[2]);
  const axis = eastWest ? 0 : 2;
  const direction = Math.sign(to[axis] - from[axis]);
  const at = to.map(Math.floor);
  at[axis] -= direction;
  const facing = eastWest ? (direction > 0 ? 'west' : 'east') : (direction > 0 ? 'north' : 'south');
  return { at, facing };
}
if (surveyedNativeTown) {
  assert.ok(surveyedEvidencePath && surveyedVillage.paved && surveyedEvidence.site.classification === 'town');
  assert.equal(surveyedVillage.layout, 'natural-' + surveyedEvidence.site.biome + '-town');
  assert.equal(surveyedEvidence.scope.generator, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR);
  surveyedEvidence.materialized = { ...surveyedEvidence.native, placementSha256: surveyedEvidence.placementSha256,
    entrances: surveyedEvidence.native.buildings.flatMap(({ id, exteriorWalk, exterior, doorPairsChecked }) =>
      (exterior ?? [exteriorWalk]).map(walk => ({ id, from: walk.from, anchor: entranceFromExteriorWalk(walk),
        openPortal: doorPairsChecked === 0 }))) };
}
const surveyedGeneratedSnow = surveyedNaturalSnow && isGeneratedDungeonGenerator(surveyedEvidence.scope.generator);
const surveyedV55City = surveyedNaturalCity && surveyedEvidencePath &&
  surveyedEvidence.scope.generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
const standaloneSnow = surveyedGeneratedSnow && surveyedEvidence.scope.generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR &&
  !surveyedEvidence.predecessor;
assert.equal(Boolean(surveyedPredecessorPath), Boolean(surveyedGeneratedSnow && !standaloneSnow),
  'A generated Snow stage with a predecessor requires its matching stage bundle.');
assert.ok(!surveyedGeneratedSnow || surveyedEvidencePath && (standaloneSnow || surveyedEvidence.predecessor) && surveyedVillage.paved);
if (surveyedNaturalCity) surveyedEvidence.materialized = { ...surveyedEvidence.native,
  placementSha256: surveyedEvidence.placementSha256 };
if (duneclaspDistrict) surveyedEvidence.materialized = { ...surveyedEvidence.native,
  placementSha256: surveyedEvidence.placementSha256,
  entrances: surveyedEvidence.placed.map(({ id, entrance: anchor, approach }) => ({ id, anchor, from: approach.at(-1) })) };
const placementIdentities = Boolean(frostpine || nativeHouse) || process.argv.includes('--placement-identities');
const surveyedTouch = process.argv.includes('--surveyed-touch');
assert.ok(!surveyedTouch || (surveyedNaturalCity || surveyedGeneratedSnow || surveyedNativeTown) && placementIdentities,
  'The touch movement fixture requires a typed surveyed city, native town or generated Snow village.');
const desertCityPopulation = process.argv.includes('--desert-city-population');
const desertCityNeighbors = desertCityPopulation || process.argv.includes('--desert-city-neighbors');
const desertCityStreetGuard = process.argv.includes('--desert-city-street-guard');
const desertCityCommute = process.argv.includes('--desert-city-commute');
const desertCityCinnabarQuest = process.argv.includes('--desert-city-cinnabar-quest');
const desertCityCinnabarEntrance = process.argv.includes('--desert-city-cinnabar-entrance');
const desertCityBathhouse = process.argv.includes('--desert-city-bathhouse-landmark');
const desertCityFreshLedger = process.argv.includes('--desert-city-fresh-ledger');
const desertCityCounterLandmark = desertCityFreshLedger || process.argv.includes('--desert-city-counter-landmark');
const desertCityStaffedCounter = desertCityCounterLandmark || process.argv.includes('--desert-city-staffed-counter');
const desertCityCounter = desertCityStaffedCounter || process.argv.includes('--desert-city-counter');
const desertCityResident = desertCityNeighbors || desertCityCommute || desertCityCounter || desertCityStreetGuard ||
  desertCityCinnabarEntrance || desertCityBathhouse || process.argv.includes('--desert-city-resident');
assert.ok(!desertCityCommute || !desertCityNeighbors, 'Choose the focused commute or the city population scenario.');
assert.ok(!desertCityResident || surveyedNaturalDesertCity && placementIdentities &&
  surveyedEvidence.scope.site === 'civ:surface-v1:-88:-3:-1', 'The resident requires the exact 32-bed desert city.');
assert.ok(!desertCityCinnabarQuest || surveyedNaturalDesertCity && placementIdentities &&
  (surveyedV55City || surveyedEvidence.scope.site === 'civ:surface-v1:-88:-3:-1'),
  'The Cinnabar city quest requires its exact typed city stage.');
const saffroncupPublican = process.argv.includes('--saffroncup-publican');
assert.ok(!saffroncupPublican || surveyedNaturalDesertCity && placementIdentities,
  'The Saffroncup publican requires a typed desert city placement.');
const saffroncupGuard = process.argv.includes('--saffroncup-guard');
assert.ok(!saffroncupGuard || surveyedNaturalDesertCity && placementIdentities && !saffroncupPublican,
  'The focused Saffroncup patrol requires the typed desert city and street.');
assert.ok(!surveyedProtectedOasis || placementIdentities, 'The protected oasis requires typed placement identities.');
assert.ok(!signedSnowOwnerEdits || westernSnowStreets && !signedSnowStable && placementIdentities,
  'Signed Snow owner edits require the full typed western district.');
const seed42SchoolhousePath = process.argv.find(arg => arg.startsWith('--seed42-schoolhouse='))?.slice('--seed42-schoolhouse='.length);
const nativeSchoolhousePath = process.argv.find(arg => arg.startsWith('--native-schoolhouse='))?.slice('--native-schoolhouse='.length);
const nativeSchoolhouseEvidencePath = process.argv.find(arg => arg.startsWith('--native-schoolhouse-evidence='))?.slice('--native-schoolhouse-evidence='.length);
const schoolhousePath = nativeSchoolhousePath ?? seed42SchoolhousePath;
const nativeSchoolhouseVisuals = process.argv.find(arg => arg.startsWith('--native-schoolhouse-visuals='))
  ?.slice('--native-schoolhouse-visuals='.length);
assert.equal(Boolean(nativeSchoolhousePath), Boolean(nativeSchoolhouseEvidencePath));
assert.ok(!schoolhousePath || surveyedNaturalDesertCity && placementIdentities &&
  (nativeSchoolhousePath ? surveyedV55City && !seed42SchoolhousePath : !surveyedV55City),
  'Use the exact typed Desert city and matching Schoolhouse stage and evidence.');
const schoolhouse = schoolhousePath ? JSON.parse(await readFile(schoolhousePath, 'utf8')) : null;
const schoolhouseEvidence = schoolhouse ? JSON.parse(await readFile(nativeSchoolhouseEvidencePath ?? resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v323-seed42-schoolhouse-native.json'), 'utf8')) : null;
const schoolhouseExtension = nativeSchoolhousePath ? 'schoolhouse-' + schoolhouseEvidence.id.split(':').at(-1) : 'seed42-schoolhouse';
assert.ok(nativeSchoolhouseVisuals === undefined || nativeSchoolhousePath && nativeSchoolhouseVisuals,
  'Native schoolhouse captures require the exact extension and its evidence.');
if (nativeSchoolhousePath) {
  assert.equal(schoolhouseEvidence.builderHead, surveyedEvidence.builderHead);
  assert.match(schoolhouseEvidence.id, /^r4:schoolhouse:desert:(?:medium|large):\d+$/);
  assert.deepEqual(schoolhouseEvidence.scope, surveyedEvidence.scope);
  assert.equal(schoolhouseEvidence.productionAdmitted, false);
}
const seed42CityVisuals = process.argv.find(arg => arg.startsWith('--seed42-city-visuals='))?.slice('--seed42-city-visuals='.length);
const nativeCityVisuals = process.argv.find(arg => arg.startsWith('--city-native-visuals='))?.slice('--city-native-visuals='.length);
const nativeCityIntake = process.argv.find(arg => arg.startsWith('--city-native-intake='))?.slice('--city-native-intake='.length);
assert.ok(seed42CityVisuals === undefined || seed42CityVisuals && schoolhouse, 'City visual qualification requires the complete Schoolhouse stage');
assert.ok(nativeCityVisuals === undefined && nativeCityIntake === undefined ||
  nativeCityVisuals && nativeCityIntake && surveyedNaturalCity && surveyedEvidencePath && placementIdentities && !seed42CityVisuals && !schoolhouse,
  'An exact native city and review are required for focused visual captures.');
const cityVisuals = seed42CityVisuals ?? nativeCityVisuals;
const cityIntake = cityVisuals ? JSON.parse(await readFile(nativeCityIntake ?? resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v323-seed42-city-admission.json'), 'utf8')) : null;
if (nativeCityVisuals) {
  assert.deepEqual(cityIntake.scope, surveyedEvidence.scope);
  assert.equal(cityIntake.cityStageSha256, surveyedEvidence.placementSha256);
  assert.equal(cityIntake.pavedStageSha256, surveyedEvidence.native.paved.stageSha256);
}
const snowVisuals = process.argv.find(arg => arg.startsWith('--snow-visuals='))?.slice('--snow-visuals='.length);
assert.ok(snowVisuals === undefined || snowVisuals && surveyedNaturalSnow && placementIdentities,
  'Snow visual captures require the terrain-discovered Snow village and typed receipts');
const woodlandVisuals = process.argv.find(arg => arg.startsWith('--woodland-visuals='))?.slice('--woodland-visuals='.length);
assert.ok(woodlandVisuals === undefined || woodlandVisuals && surveyedNaturalWoodland && placementIdentities,
  'Woodland visual captures require the terrain-discovered Woodland village and typed receipts');
const mountainVisuals = process.argv.find(arg => arg.startsWith('--mountain-visuals='))?.slice('--mountain-visuals='.length);
assert.ok(mountainVisuals === undefined || mountainVisuals && surveyedMountainVillage && placementIdentities,
  'Mountain visual qualification requires the typed natural Mountain village');
const brookmereVisuals = process.argv.find(arg => arg.startsWith('--brookmere-visuals='))?.slice('--brookmere-visuals='.length);
assert.ok(brookmereVisuals === undefined || brookmereVisuals && surveyedBrookmere && placementIdentities,
  'Brookmere visual qualification requires the typed original village');
const dunefluteVisuals = process.argv.find(arg => arg.startsWith('--duneflute-visuals='))?.slice('--duneflute-visuals='.length);
assert.ok(dunefluteVisuals === undefined || dunefluteVisuals && surveyedDuneflute && placementIdentities,
  'Duneflute visual qualification requires the typed original town');
const generatedVillageVisuals = process.argv.find(arg => arg.startsWith('--generated-village-visuals='))?.slice('--generated-village-visuals='.length);
assert.ok(generatedVillageVisuals === undefined || generatedVillageVisuals && surveyedGeneratedVillage && placementIdentities,
  'Generated village visual qualification requires its typed placement and paving.');
const nativeTownVisuals = process.argv.find(arg => arg.startsWith('--native-town-visuals='))?.slice('--native-town-visuals='.length);
assert.ok(!surveyedNativeTown || placementIdentities && nativeTownVisuals, 'Use typed receipts and a capture directory for the native town.');
if (surveyedNativeTown) await mkdir(nativeTownVisuals, { recursive: true });
const hearthVisuals = snowVisuals ?? woodlandVisuals ?? mountainVisuals ?? brookmereVisuals ?? dunefluteVisuals ??
  generatedVillageVisuals ?? nativeTownVisuals;
const surveyedSnowInnkeeper = process.argv.includes('--surveyed-snow-innkeeper');
assert.ok(!surveyedSnowInnkeeper || surveyedNaturalSnow && placementIdentities && !snowVisuals,
  'The relocated innkeeper requires the typed terrain-discovered Snow village');
assert.ok(!placementIdentities || surveyedVillage?.paved || surveyedCityWall || frostpine || nativeHouse,
  'Typed primary receipt replay requires an authenticated placement fixture');
const oasisBridgePath = process.argv.find(arg => arg.startsWith('--surveyed-oasis-bridge='))?.slice('--surveyed-oasis-bridge='.length);
assert.ok(!oasisBridgePath || placementIdentities && surveyedVillage?.layout === 'natural-oasis',
  'The footbridge requires the original paved and typed oasis village');
const oasisBridge = oasisBridgePath ? JSON.parse(await readFile(oasisBridgePath, 'utf8')) : null;
const oasisBridgeEvidence = oasisBridge ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v308-oasis-bridge-native.json'), 'utf8')) : null;
const surveyedDestruction = process.argv.includes('--surveyed-destruction');
assert.ok(!surveyedDestruction || placementIdentities && (surveyedVillage?.layout === 'natural-town-paved' || surveyedGeneratedVillage),
  'Surveyed destruction requires the exact typed and paved settlement.');
const surveyedCinnabar = process.argv.includes('--surveyed-cinnabar');
assert.ok(!surveyedCinnabar || placementIdentities && surveyedVillage?.layout === 'natural-town-paved',
  'The Cinnabar market shift requires the typed paved town');
const surveyedTownIdentity = process.argv.includes('--surveyed-town-identity');
assert.ok(!surveyedTownIdentity || placementIdentities && surveyedVillage?.layout === 'natural-town-paved' && !surveyedCinnabar,
  'Town identity discovery requires a fresh typed paved town without prior market observations');
const surveyedCinnabarQuest = process.argv.includes('--surveyed-cinnabar-quest');
assert.ok(!surveyedCinnabarQuest || placementIdentities &&
  ['natural-desert-town', 'natural-town-paved'].includes(surveyedVillage?.layout) &&
  !surveyedTownIdentity && !surveyedCinnabar, 'Cinnabar quest replay requires a fresh typed paved town');
const generatedCitySave = process.argv.includes('--generated-city-save');
const generatedCityReceipts = generatedCitySave || process.argv.includes('--generated-city-receipts');
const generatedRecovery = generatedCityReceipts || process.argv.includes('--generated-cohort-recovery');
assert.ok(!generatedRecovery || placementIdentities, 'Generated recovery requires the exact surveyed cohort and typed receipt');
assert.ok(!generatedCityReceipts || surveyedNaturalDesertCity && surveyedEvidence.originalCatalogRehearsal && !surveyedTouch,
  'Generated city receipts require the original-catalog desert city evidence.');
const surveyedTownLife = process.argv.includes('--surveyed-town-life');
assert.ok(!surveyedTownLife || placementIdentities && surveyedVillage?.layout === 'natural-town-paved',
  'The combined town workdays require the typed paved town');
const oasisSunshale = process.argv.includes('--surveyed-sunshale');
assert.ok(!oasisSunshale || placementIdentities && surveyedVillage?.layout === 'natural-oasis',
  'The surveyed Sunshale shift requires the typed desert village receipt');
const surveyedRedwashRestock = process.argv.includes('--surveyed-redwash-restock');
assert.ok(!surveyedRedwashRestock || surveyedGeneratedVillage && placementIdentities,
  'The surveyed supply cycle requires the exact generated desert village placement and paving.');
const oasisRedwash = process.argv.includes('--surveyed-redwash') || surveyedRedwashRestock;
assert.ok(!oasisRedwash || placementIdentities && (surveyedVillage?.layout === 'natural-oasis' || surveyedGeneratedVillage),
  'The surveyed Redwash counter requires the typed desert village receipt');
const surveyedSunshale = surveyedTownLife || oasisSunshale;
const surveyedRedwash = surveyedTownLife || oasisRedwash;
const surveyedVillageResidents = process.argv.includes('--surveyed-village-residents');
const surveyedUnloadedResidents = process.argv.includes('--surveyed-unloaded-residents');
assert.ok(!surveyedUnloadedResidents || surveyedVillageResidents, 'Unloaded residence evidence requires the original v55 resident fixture');
assert.ok(!surveyedVillageResidents || surveyedGeneratedVillage && placementIdentities,
  'Village population requires the exact generated desert village placement and paving.');
const cityProfile = currentAlphaCity ? 'v45' : alphaCity ? 'v43' : 'v41';
const cityResidenceArg = process.argv.find(arg => arg.startsWith('--city-residence='));
const cityResidence = Boolean(cityResidenceArg);
assert.ok(!cityResidence || temperateCity, 'The city residence requires the original temperate city fixture');
const hillwoodDoorControl = process.argv.includes('--hillwood-door-control');
assert.ok(!hillwoodDoorControl || currentAlphaCity && cityResidence, 'Use the authenticated current Hillwood stage');
const cityRoad = process.argv.includes('--city-road');
assert.ok(!cityRoad || cityResidence, 'The city street requires both houses');
const finalizedHillwoodRetry = process.argv.includes('--finalized-hillwood-retry');
assert.ok(!finalizedHillwoodRetry || hillwoodDoorControl && !cityRoad,
  'Use the Hillwood door fixture without later city stages for the finalized retry');
const cityServiceArg = process.argv.find(arg => arg.startsWith('--city-service='));
assert.ok(!cityServiceArg || cityRoad, 'The city service requires the signed city street');
const cityTheaterArg = process.argv.find(arg => arg.startsWith('--city-theater='));
const cityTheater = Boolean(cityTheaterArg);
assert.ok(!cityTheater || alphaCity && cityServiceArg, 'The original Theater requires the signed Alpha Willowchoir stage');
const willowchoirStreetPath = process.argv.find(arg => arg.startsWith('--city-willowchoir-street='))?.slice('--city-willowchoir-street='.length);
assert.ok(!willowchoirStreetPath || currentAlphaCity && cityTheater, 'The branch requires the exact current city and Willowcue');
const willowchoirStreet = willowchoirStreetPath ? JSON.parse(await readFile(willowchoirStreetPath, 'utf8')) : null;
const willowchoirStreetEvidence = willowchoirStreet ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/v309-willowchoir-street-native.json'), 'utf8')) : null;
const cityGuardResponse = process.argv.includes('--city-guard-response');
const cityGuard = process.argv.includes('--city-guard') || cityGuardResponse;
assert.ok(!cityGuardResponse || cityRoad, 'Guard response requires the authenticated city street');
const hillwoodScholar = process.argv.includes('--hillwood-scholar');
assert.ok(!hillwoodScholar || cityResidence && cityServiceArg, 'The scholar requires the original Hillwood city fixture');
const willowchoirQuest = process.argv.includes('--willowchoir-quest');
assert.ok(!willowchoirQuest || cityResidence && cityServiceArg, 'The quest requires Hillwood and Willowchoir');
const willowchoirMap = process.argv.includes('--willowchoir-map');
const templeCitizen = process.argv.includes('--temple-citizen') || cityGuard && !cityGuardResponse;
const templeDiscovery = process.argv.includes('--temple-discovery') || templeCitizen || willowchoirMap;
assert.ok(!templeDiscovery || cityServiceArg, 'Temple discovery requires the authenticated Willowchoir service');
const templeTouch = process.argv.includes('--temple-touch');
assert.ok(!templeTouch || templeDiscovery, 'The touch control requires the temple discovery scene');
const templeAffiliation = process.argv.includes('--temple-affiliation');
assert.ok(!templeAffiliation || templeTouch, 'Affiliation requires the touch-enabled altar scene');
const templeDevotion = process.argv.includes('--temple-devotion');
assert.ok(!templeDevotion || templeAffiliation, 'Devotion requires an active temple affiliation');
const oasisArg = process.argv.find(arg => arg.startsWith('--oasis-village='));
const oasisVillage = oasisArg ? JSON.parse(await readFile(oasisArg.slice('--oasis-village='.length), 'utf8')) : null;
const townArg = process.argv.find(arg => arg.startsWith('--temperate-town='));
const temperateTown = townArg ? JSON.parse(await readFile(townArg.slice('--temperate-town='.length), 'utf8')) : null;
const secondTownArg = process.argv.find(arg => arg.startsWith('--second-town='));
const secondTown = secondTownArg ? JSON.parse(await readFile(secondTownArg.slice('--second-town='.length), 'utf8')) : null;
const desertTownArg = process.argv.find(arg => arg.startsWith('--desert-town='));
const mountainTownArg = process.argv.find(arg => arg.startsWith('--mountain-town='));
const mountainTownEvidencePath = process.argv.find(arg => arg.startsWith('--mountain-town-evidence='))?.slice('--mountain-town-evidence='.length);
const exactTownEvidencePath = process.argv.find(arg => arg.startsWith('--natural-town-evidence='))?.slice('--natural-town-evidence='.length);
assert.ok(!mountainTownEvidencePath || mountainTownArg, 'Mountain evidence requires a matching Mountain town fixture');
const temperateJewelerArg = process.argv.find(arg => arg.startsWith('--temperate-jeweler-town='));
assert.ok([desertTownArg, mountainTownArg, temperateJewelerArg].filter(Boolean).length <= 1, 'Choose one natural town fixture');
const naturalTownArg = desertTownArg ?? mountainTownArg ?? temperateJewelerArg;
assert.ok(!exactTownEvidencePath || naturalTownArg && !mountainTownEvidencePath, 'Exact town evidence requires one matching town fixture');
const naturalTownEvidencePath = exactTownEvidencePath ?? mountainTownEvidencePath;
const naturalTownPath = naturalTownArg?.slice(naturalTownArg.indexOf('=') + 1);
const naturalTownBytes = naturalTownPath ? await readFile(naturalTownPath) : null;
const naturalTown = naturalTownBytes ? JSON.parse(naturalTownPath.endsWith('.gz') ? gunzipSync(naturalTownBytes) : naturalTownBytes) : null;
const generatedResidences = process.argv.includes('--generated-residences');
const supportedResidences = Boolean(temperateJewelerArg) || process.argv.includes('--supported-residences');
const retainServicePlacement = Boolean(temperateJewelerArg) || process.argv.includes('--service-placement-outcome');
const networkRoadRecord = naturalTown?.roadNetwork;
const civicRoadMine = process.argv.includes('--civic-road-mine');
const civicRoadReceipt = civicRoadMine || process.argv.includes('--civic-road-receipt');
assert.ok(!civicRoadReceipt || temperateJewelerArg && networkRoadRecord, 'Road receipt evidence uses the signed temperate town network');
assert.ok(!generatedResidences || naturalTown,
  'Generated town layout requires the seed-19 residence and road witness');
assert.ok(!supportedResidences || (naturalTown && !naturalTown.secondService && !generatedResidences),
  'Supported town entrances require a natural residence and road witness');
assert.ok(!mountainTownArg || supportedResidences && !naturalTown.service, 'Use the supported mountain residence fixture');
assert.ok(!retainServicePlacement || (supportedResidences && naturalTown.service),
  'Service placement metadata requires a supported native town service');
const desertTownVariant = naturalTown?.service ? (naturalTown.secondService ? '-provision' : '-market') : '';
let naturalTownEvidenceName = 'civ-v45-seed19-desert-town' + desertTownVariant + '-native.json';
if (generatedResidences) naturalTownEvidenceName = 'civ-v45-seed19-generated' + (desertTownVariant || '-residences') + '-native.json';
if (supportedResidences)
  naturalTownEvidenceName = 'civ-v45-seed42-supported-' + (naturalTown.service ? 'provision' : 'residences') + '-native.json';
if (networkRoadRecord) naturalTownEvidenceName = 'civ-v45-seed42-town-road-network-native.json';
if (mountainTownArg) naturalTownEvidenceName = 'civ-v45-mountain-foothill-town-native.json';
if (temperateJewelerArg) naturalTownEvidenceName = networkRoadRecord ?
  'civ-v45-temperate-jeweler-town-network-native.json' : 'civ-v45-temperate-jeweler-town-native.json';
const naturalTownEvidence = naturalTown ? JSON.parse(await readFile(naturalTownEvidencePath ?? resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04', naturalTownEvidenceName), 'utf8')) : null;
const v39Arg = process.argv.find(arg => arg.startsWith('--v39-village='));
const v39Village = v39Arg ? JSON.parse(await readFile(v39Arg.slice('--v39-village='.length), 'utf8')) : null;
const temperateVillageArg = process.argv.find(arg => arg.startsWith('--temperate-village='));
const temperateVillage = temperateVillageArg ? JSON.parse(await readFile(temperateVillageArg.slice('--temperate-village='.length), 'utf8')) : null;
const temperateVillageEvidence = temperateVillage ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04',
  temperateVillage.secondService ? 'civ-v45-temperate-village-theater-native.json' :
    temperateVillage.service ? 'civ-v45-temperate-village-shrine-native.json' : 'civ-v45-temperate-village-native.json'), 'utf8')) : null;
assert.ok([oasisVillage, temperateTown, secondTown, naturalTown, frostpine, mountainCity, dunefluteTown, larkhollowVillage, snowCottage, nativeHouse,
  v39Village, temperateVillage, surveyedVillage, woodland, serviceArg].filter(Boolean).length <= 1,
  'Choose one settlement fixture');
const stagedSettlement = oasisVillage ?? temperateTown ?? secondTown ?? naturalTown ?? frostpine ?? mountainCity ?? dunefluteTown ??
  larkhollowVillage ?? snowCottage ?? nativeHouse ?? v39Village ?? temperateVillage ?? surveyedVillage ?? woodland;
const extensionArg = process.argv.find(arg => arg.startsWith('--village-extension='));
const desertTownVisuals = process.argv.find(arg => arg.startsWith('--desert-town-visuals='))?.slice('--desert-town-visuals='.length);
assert.ok(!desertTownVisuals || (naturalTown?.secondService && !extensionArg),
  'Town visual captures require the Cinnabar and Redwash fixture without additional buildings');
const redwashRestock = process.argv.includes('--redwash-restock');
const redwashMap = process.argv.includes('--redwash-map');
const redwashCommerceUi = process.argv.includes('--redwash-commerce-ui') || redwashRestock || redwashMap;
const redwashCommerce = process.argv.includes('--redwash-commerce') || redwashCommerceUi;
const redwashCitizen = process.argv.includes('--redwash-citizen') || redwashRestock;
const desertTownRedwash = (naturalTown?.secondService ?? (retainServicePlacement ? naturalTown.service : null))
  ?.candidate.plan.canonicalId === 'r2:butcher:desert:small:01';
assert.ok(!redwashCitizen || redwashCommerce && (serviceArg || oasisVillage || desertTownRedwash),
  'The Redwash citizen uses the original settlement and trade fixture');
const redwashWorkday = process.argv.includes('--redwash-workday');
assert.ok(!redwashWorkday || redwashCitizen, 'The saved workday needs the authenticated resident');
const redwashCounter = process.argv.includes('--redwash-counter') || redwashCommerce;
const townRedwashTrade = (generatedResidences || retainServicePlacement) && desertTownRedwash && redwashMap && redwashCitizen &&
  !redwashWorkday && !redwashRestock && !extensionArg;
assert.ok(!redwashCounter || extensionArg || townRedwashTrade,
  'The Redwash counter requires the original extension or the generated town trade fixture');
const rosterBeforeExtension = process.argv.includes('--roster-before-extension');
assert.ok(!rosterBeforeExtension || extensionArg, 'Roster-before-extension mode requires the six-building fixture');
const settlementRoad = Boolean(serviceArg || stagedSettlement && !singlePlotEvidence && !surveyedVillage && !woodland) || process.argv.includes('--village-road');
const recovery = process.argv.includes('--starter-attack-recovery');
const materialHandcraft = process.argv.includes('--material-handcraft');
const starterHandcraft = materialHandcraft || process.argv.includes('--starter-handcraft');
const productionFunding = process.argv.includes('--production-funding');
assert.ok(!productionFunding || starterHandcraft && !materialHandcraft, 'Production funding uses the original starter handcraft');
const starterCohort = starterHandcraft || process.argv.includes('--starter-loot-cohort');
const fiberLure = process.argv.includes('--starter-fiber-lure');
const fishingSettlement = process.argv.includes('--oasis-fishing-settlement');
const fishingAction = fishingSettlement || process.argv.includes('--oasis-fishing-action');
const fishingKit = fishingAction || process.argv.includes('--starter-fishing-kit');
const reedRod = fishingKit || process.argv.includes('--starter-reed-rod');
const rodBirths = [
  { observer: [79.5, -29, 103.5], region: { cx: 5, cz: 6, section: -2, feet: -29 }, ticks: 16,
    species: 'goblin', origin: [84.5, -29, 102.5], stance: [80, -29, 100] },
  { observer: [73.5, -30, 104.5], region: { cx: 4, cz: 6, section: -2, feet: -30 }, ticks: 43,
    species: 'giant-spider', origin: [78.5, -29, 101.5], stance: [80, -29, 104] },
  { observer: [78.5, -29, 103.5], region: { cx: 4, cz: 6, section: -2, feet: -29 }, ticks: 30,
    species: 'skeleton', origin: [73.5, -30, 104.5], stance: [75, -30, 104] },
  { observer: [63.5, -38, 83.5], region: { cx: 4, cz: 5, section: -3, feet: -38 }, ticks: 36,
    species: 'goblin', origin: [65.5, -36, 91.5], stance: [63, -36, 90] },
];
const kitStances = [[77, -29, 100], [76, -29, 100], [71, -31, 103], [63, -36, 90]];
const rodRoute = fishingKit ? { births: [...rodBirths.map((row, index) => ({ ...row, stance: kitStances[index] })),
  { observer: [89.5, -26, 104.5], region: { cx: 5, cz: 6, section: -2, feet: -26 }, ticks: 24,
    species: 'wraith', origin: [94.5, -25, 104.5] },
  { observer: [82.5, -28, 104.5], region: { cx: 5, cz: 6, section: -2, feet: -28 }, ticks: 27,
    species: 'giant-spider', origin: [94.5, -29, 103.5], stance: [92, -29, 103] },
], wake: [78.5, -29, 99.5], wakeTicks: 5 } : { births: rodBirths, wake: [73.5, -30, 104.5], wakeTicks: 6 };
const terminalCombat = starterCohort || fiberLure || reedRod || process.argv.includes('--starter-loot');
const attack = terminalCombat || recovery || process.argv.includes('--starter-attack');
assert.ok(!terminalCombat || !recovery, 'Choose one combat scenario');
assert.ok([fiberLure, starterCohort, reedRod].filter(Boolean).length <= 1, 'Choose one natural actor fixture');
const natural = attack || process.argv.includes('--natural-starter');
const copiedRoster = process.argv.includes('--copied-ordinary-roster');
const canonical = copiedRoster || natural || process.argv.includes('--canonical-roster');
assert.ok(!copiedRoster || !natural, 'Use the copied roster without natural starter generation');
assert.ok(!stagedSettlement || !canonical, 'The staged witness covers the settlement path');
assert.ok(!temperateCity || (!stagedSettlement && !canonical && !settlementRoad && !extensionArg),
  'Use the standalone temperate city household witness');
assert.ok(stagedSettlement || process.execArgv.some(arg => arg.startsWith('--localstorage-file=')), 'Pass the disposable --durable Web Storage file');
const source = stagedSettlement ? null : mountainV8Storage(localStorage);
const seed = naturalTownEvidence?.seed ?? surveyedEvidence?.scope.seed ?? woodlandEvidence?.scope.seed ?? singlePlotEvidence?.seed ?? (secondTown ? -743 : oasisVillage ? 42 : stagedSettlement ? 180 :
  Number(source.getItem(SELECTED_SEED_KEY)));
const destinationSeed = 2026;
const record = stagedSettlement?.placement ?? source.getItem(villagePlacementWitnessKey(seed));
const identity = villagePlacementStageScope(record);
assert.equal(identity.site, naturalTownEvidence?.site ?? surveyedEvidence?.scope.site ?? woodlandEvidence?.site ?? singlePlotEvidence?.site.id ?? temperateVillageEvidence?.site ?? (temperateCity ? 'civ:surface-v1:2026:-3:-2' :
  secondTown ? 'civ:surface-v1:-743:2:0' : oasisVillage ? 'civ:surface-v1:42:2:-1' :
  temperateTown ? 'civ:surface-v1:180:4:0' : 'civ:surface-v1:180:-4:-3'));
assert.equal(identity.seed, seed);
const sha256 = createHash('sha256').update(record).digest('hex');
const v39Placement = v39Village || (!stagedSettlement && identity.generator === WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR);
const v40Placement = !stagedSettlement && identity.generator === WORLD_ASCENSION_DEEP_STAIR_GENERATOR;
if (temperateCity) assert.equal(identity.generator, currentAlphaCity ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR :
  alphaCity ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR : WORLD_ASCENSION_LOWEST_STAIR_GENERATOR);
const profileEvidence = temperateCity ? 'civ-' + cityProfile + '-temperate-city-durable.json' :
  v39Placement ? 'civ-v39-village-startup-native.json' :
  v40Placement ? 'uni-v40-durable-startup.json' : null;
const villageEvidence = profileEvidence ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04', profileEvidence), 'utf8')) : null;
const placementReceipt = villageEvidence?.startup?.receipt ?? villageEvidence?.durable?.receipt;
const connectedGalleriesOasis = oasisVillage && identity.generator === WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR;
const alphaOasis = connectedGalleriesOasis || oasisVillage && identity.generator === WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR;
const oasisProfile = connectedGalleriesOasis ? 'v45' : 'v43';
const alphaOasisEvidence = alphaOasis ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-' + oasisProfile + '-oasis-redwash-native.json'), 'utf8')).candidate : null;
if (v39Village || copiedRoster) assert.equal(identity.generator, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR);
if (temperateVillage) assert.equal(identity.generator, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR);
if (surveyedGeneratedVillage || surveyedGeneratedSnow || surveyedV55City || surveyedNativeTown) {
  assert.ok(isGeneratedDungeonGenerator(identity.generator));
  assert.deepEqual(identity, surveyedEvidence.scope);
} else if (nativeHouse) {
  assert.equal(identity.generator, nativeHouseEvidence.generator);
} else if (naturalTownEvidencePath) {
  assert.equal(identity.seed, naturalTownEvidence.seed);
  assert.equal(identity.generator, naturalTownEvidence.generator);
  if (exactTownEvidencePath) assert.equal(identity.site, naturalTownEvidence.site);
} else if (naturalTown || singlePlotEvidence || surveyedEvidence) {
  assert.equal(identity.generator, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR);
}
const districtEvidence = secondTown?.secondService ? 'civ-v39-second-town-four-buildings-native.json' :
  secondTown?.service ? 'civ-v39-second-town-service-native.json' : 'civ-v39-second-town-paved-native.json';
const secondDistrict = secondTown ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04', districtEvidence), 'utf8')).surveys.at(-1).district : null;
if (secondTown) assert.equal(identity.generator, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR);
const alphaTown = temperateTown && identity.generator === WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR;
const townGuard = process.argv.includes('--town-guard');
assert.ok(!townGuard || alphaTown && extensionArg, 'Town guard requires the original v43 town and a residence extension');
const currentTown = alphaTown || temperateTown && identity.generator === WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR;
const townStages = alphaTown ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-v43-town-temple-native.json'), 'utf8')).stageHashes :
  currentTown ? JSON.parse(await readFile(resolve(root,
    'docs/developer-checkpoints/evidence/2026-12-04/civ-v39-town-service-stages.json'), 'utf8')) : null;
assert.equal(sha256, placementReceipt?.recordSha256 ?? alphaOasisEvidence?.stageHashes.placement ??
  secondDistrict?.placementSha256 ?? townStages?.placement.sha256 ?? temperateVillageEvidence?.stageHashes.placement ??
  naturalTownEvidence?.stageHashes.placement ?? surveyedEvidence?.materialized.placementSha256 ??
  woodlandPredecessor?.originalPlacement ?? singlePlotEvidence?.placementSha256 ??
  (temperateTown ? '0d000cef593c30f8a47c2c7f797b5fceafdce89b1148d23bf5fbe563b17c1ac0' :
  oasisVillage ? '333ad6cebee1b57bf2483d086ff61e98e2470dccd38168c08a4eb09b1b70c6a6' :
  '908309b5819f61b7d0aaaab855972b45b5850728de2471131a75e95cbe633ba1'));
const reference = villagePlacementReceiptReference(identity, sha256);
const cityRoadEvidence = cityRoad ? JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
  'civ-' + cityProfile + '-city-street-native.json'), 'utf8')).district.replay : null;
const roadWitness = cityRoadEvidence?.witness ?? dunefluteRoadEvidence?.witness ?? stagedSettlement?.road ??
  (settlementRoad ? JSON.parse(await readFile(resolve(root, 'docs/civilization/VILLAGE_COHORT_EVIDENCE.json'), 'utf8')).witness : null);
const serviceFixture = stagedSettlement?.service ??
  (serviceArg ? JSON.parse(await readFile(serviceArg.slice('--village-service='.length), 'utf8')) : null);
if (serviceFixture) assert.equal(createHash('sha256').update(JSON.stringify(serviceFixture.blueprint)).digest('hex'),
  naturalTownEvidence?.replay.service?.sourceVersion ?? temperateVillageEvidence?.road.service?.sourceVersion ??
  secondDistrict?.replay.service.sourceVersion ??
  (temperateTown ? '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b' :
    'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b'));
if (secondTown?.service) assert.equal(createHash('sha256').update(serviceFixture.record).digest('hex'), secondDistrict.serviceSha256);
if (oasisVillage) assert.equal(createHash('sha256').update(serviceFixture.record).digest('hex'),
  alphaOasisEvidence?.stageHashes.service ?? '33d516dc2c4253c32a0db0b2cff10eb9129bc0772424df71b944fe3d42af4fc2');
if (alphaOasis) assert.equal(createHash('sha256').update(JSON.stringify(roadWitness)).digest('hex'), alphaOasisEvidence.stageHashes.road);
if (alphaTown) assert.equal(createHash('sha256').update(JSON.stringify(roadWitness)).digest('hex'), townStages.road.sha256);
if (temperateVillage) assert.equal(createHash('sha256').update(JSON.stringify(roadWitness)).digest('hex'), temperateVillageEvidence.stageHashes.road);
if (naturalTown) assert.equal(createHash('sha256').update(JSON.stringify(roadWitness)).digest('hex'), naturalTownEvidence.stageHashes.road);
if (naturalTown?.service) assert.equal(createHash('sha256').update(serviceFixture.record).digest('hex'), naturalTownEvidence.stageHashes.service);
const networkRoad = networkRoadRecord ? openVillagePlacementStage(networkRoadRecord, identity).stage.road : null;
const retainRoadGround = Boolean(networkRoad && naturalTownEvidence?.network?.nativeApproachesPreserved);
if (networkRoad) assert.equal(createHash('sha256').update(networkRoadRecord).digest('hex'), naturalTownEvidence.network.stageSha256);
if (temperateTown?.service) assert.equal(createHash('sha256').update(serviceFixture.record).digest('hex'),
  townStages?.service.sha256 ?? '72f9b1b0a5431eb5c69a690d65331b3f59249b33e771f37811e2efcc310ee410');
if (temperateVillage?.service) assert.equal(createHash('sha256').update(serviceFixture.record).digest('hex'),
  temperateVillageEvidence.stageHashes.service);
const secondServiceFixture = temperateTown?.secondService ?? secondTown?.secondService ?? temperateVillage?.secondService ??
  naturalTown?.secondService ?? null;
if (townStages) assert.ok(serviceFixture && secondServiceFixture, 'The current town requires both signed services');
if (secondServiceFixture) {
  assert.equal(createHash('sha256').update(JSON.stringify(secondServiceFixture.blueprint)).digest('hex'),
    naturalTownEvidence?.replay.extension?.sourceVersion ?? temperateVillageEvidence?.road.extension?.sourceVersion ??
    secondDistrict?.replay.extension?.sourceVersion ??
    '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1');
  assert.equal(createHash('sha256').update(secondServiceFixture.record).digest('hex'),
    naturalTownEvidence?.stageHashes.secondService ?? temperateVillageEvidence?.stageHashes.secondService ??
    secondDistrict?.secondServiceSha256 ?? townStages?.secondService.sha256);
}
assert.ok(!extensionArg || serviceFixture, 'An extension requires the exact Redwash fixture');
const extensionFile = dunefluteResidencePath ?? cityResidenceArg?.slice('--city-residence='.length) ??
  extensionArg?.slice('--village-extension='.length);
const extensionFixture = extensionFile ? JSON.parse(await readFile(extensionFile, 'utf8')) : null;
let connectedGalleriesOasisBuildings;
const cityService = cityServiceArg ? JSON.parse(await readFile(cityServiceArg.slice('--city-service='.length), 'utf8')) : null;
const cityServiceEvidence = cityService ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-' + cityProfile + '-city-service-native.json'), 'utf8')).service : null;
if (cityService) {
  assert.equal(createHash('sha256').update(cityService.record).digest('hex'), cityServiceEvidence.replay.stage.sha256);
  assert.equal(JSON.parse(cityService.record).version, cityServiceEvidence.replay.stage.format);
  assert.ok(Buffer.byteLength(cityService.record) <= 2 * 1024 * 1024);
}
const desertTownResidence = Boolean(naturalTown?.secondService && extensionFixture);
const townResidence = Boolean((currentTown || secondTown?.secondService) && extensionFixture) || desertTownResidence;
const temperateVillageResidence = Boolean(temperateVillage && extensionFixture);
const followupArg = process.argv.find(arg => arg.startsWith('--village-followup='));
assert.ok(!followupArg || temperateVillageResidence || desertTownResidence || ((alphaTown || secondTown?.secondService) && townResidence),
  'A follow-up requires a verified predecessor residence');
const followupPath = cityTheaterArg?.slice('--city-theater='.length) ?? followupArg?.slice('--village-followup='.length);
const followupFixture = followupPath !== undefined ? JSON.parse(await readFile(followupPath, 'utf8')) : null;
const cityTheaterEvidence = cityTheater ? JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
  'civ-' + cityProfile + '-city-theater-native.json'), 'utf8')).service : null;
if (followupFixture) {
  const followupFile = temperateVillageResidence ? 'civ-v45-temperate-village-supported-native.json' :
    desertTownResidence ? 'civ-v45-seed19-desert-town-second-residence-native.json' :
    alphaTown ? 'civ-v43-town-sixth-native.json' : 'civ-v39-second-town-additional-residence-native.json';
  const native = cityTheater ? cityTheaterEvidence : JSON.parse(await readFile(resolve(root,
    'docs/developer-checkpoints/evidence/2026-12-04', followupFile), 'utf8'));
  const stage = native.replay?.stage ?? native.residence.stage;
  assert.equal(createHash('sha256').update(followupFixture.record).digest('hex'), stage.sha256);
  assert.equal(JSON.parse(followupFixture.record).version, stage.format);
  if (temperateVillageResidence || desertTownResidence) {
    assert.equal(native.predecessor, createHash('sha256').update(extensionFixture.record).digest('hex'));
    assert.deepEqual(followupFixture.builds[0].approachFill, native.approachFill);
  }
}
const townJewelerPath = process.argv.find(arg => arg.startsWith('--town-jeweler='))?.slice('--town-jeweler='.length);
assert.ok(!townJewelerPath || alphaTown && followupFixture, 'The jeweler requires the six-building v43 town');
const townJeweler = townJewelerPath ? JSON.parse(await readFile(townJewelerPath, 'utf8')) : null;
const townJewelerEvidence = townJeweler ? JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
  'civ-v43-town-jeweler-native.json'), 'utf8')) : null;
if (townJeweler) {
  assert.equal(createHash('sha256').update(townJeweler.record).digest('hex'), townJewelerEvidence.replay.stage.sha256);
  assert.equal(createHash('sha256').update(JSON.stringify(townJeweler.builds[0].blueprint)).digest('hex'),
    townJewelerEvidence.sourceVersion);
}
const desertTownTheaterPath = process.argv.find(arg => arg.startsWith('--desert-town-theater='))?.slice('--desert-town-theater='.length);
assert.ok(!desertTownTheaterPath || desertTownResidence && followupFixture, 'The theater requires the six-building seed-19 town');
const desertTownTheater = desertTownTheaterPath ? JSON.parse(await readFile(desertTownTheaterPath, 'utf8')) : null;
const desertTownTheaterEvidence = desertTownTheater ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-v45-seed19-desert-town-theater-native.json'), 'utf8')) : null;
if (desertTownTheater) {
  assert.equal(createHash('sha256').update(desertTownTheater.record).digest('hex'), desertTownTheaterEvidence.replay.stage.sha256);
  assert.equal(createHash('sha256').update(followupFixture.record).digest('hex'), desertTownTheaterEvidence.predecessor);
  assert.equal(createHash('sha256').update(JSON.stringify(desertTownTheater.builds[0].blueprint)).digest('hex'),
    desertTownTheaterEvidence.sourceVersion);
}
const desertTownTemplePath = process.argv.find(arg => arg.startsWith('--desert-town-temple='))?.slice('--desert-town-temple='.length);
assert.ok(!desertTownTemplePath || desertTownTheater, 'The Temple requires the seven-building seed-19 town');
const desertTownTemple = desertTownTemplePath ? JSON.parse(await readFile(desertTownTemplePath, 'utf8')) : null;
const sunshaleAttendant = process.argv.includes('--sunshale-attendant');
assert.ok(!sunshaleAttendant || desertTownTemple, 'Sunshale staffing requires the original settled temple');
const desertTownTempleEvidence = desertTownTemple ? JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-04/civ-v45-seed19-desert-town-temple-native.json'), 'utf8')) : null;
if (desertTownTemple) {
  assert.equal(createHash('sha256').update(desertTownTemple.record).digest('hex'), desertTownTempleEvidence.replay.stage.sha256);
  assert.equal(createHash('sha256').update(desertTownTheater.record).digest('hex'), desertTownTempleEvidence.predecessor);
  assert.equal(createHash('sha256').update(JSON.stringify(desertTownTemple.builds[0].blueprint)).digest('hex'),
    desertTownTempleEvidence.sourceVersion);
  assert.equal(JSON.parse(desertTownTemple.record).version, desertTownTempleEvidence.replay.stage.format);
}
async function readDesertTownHearth(name, predecessor) {
  const flag = '--desert-town-' + name + '=';
  const path = process.argv.find(arg => arg.startsWith(flag))?.slice(flag.length);
  if (!path) return null;
  assert.ok(predecessor, 'The ' + name + ' requires its signed seed-19 town predecessor.');
  const fixture = JSON.parse(await readFile(path, 'utf8'));
  const evidence = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
    'civ-v45-seed19-desert-town-' + name + '-native.json'), 'utf8'));
  assert.equal(createHash('sha256').update(fixture.record).digest('hex'), evidence.replay.stage.sha256);
  assert.equal(createHash('sha256').update(predecessor.record).digest('hex'), evidence.predecessor);
  assert.equal(JSON.parse(fixture.record).version, evidence.replay.stage.format);
  assert.equal(createHash('sha256').update(JSON.stringify(fixture.builds[0].overlay.original)).digest('hex'), evidence.sourceVersion);
  assert.deepEqual(fixture.builds[0].approachFill, evidence.approachFill);
  return { fixture, evidence };
}
const desertTownTavern = await readDesertTownHearth('tavern', desertTownTemple);
assert.ok(!sunshaleAttendant || !desertTownTavern, 'End the focused Sunshale run at the temple');
const desertTownStable = await readDesertTownHearth('stable', desertTownTavern?.fixture);
const desertTownWest = await readDesertTownHearth('west-residence', desertTownStable?.fixture);
const desertTownEast = await readDesertTownHearth('east-residence', desertTownWest?.fixture);
const townServiceStages = [
  ...(townJeweler ? [{ fixture: townJeweler, type: 'town-commerce-hall' }] : []),
  ...(desertTownTheater ? [{ fixture: desertTownTheater, type: 'desert-town-third-service' }] : []),
  ...(desertTownTemple ? [{ fixture: desertTownTemple, type: 'desert-town-fourth-service' }] : []),
  ...(desertTownTavern ? [{ fixture: desertTownTavern.fixture, type: 'desert-town-hearth-addition' }] : []),
  ...(desertTownStable ? [{ fixture: desertTownStable.fixture, type: 'desert-town-second-hearth' }] : []),
  ...(desertTownWest ? [{ fixture: desertTownWest.fixture, type: 'desert-town-west-residence' }] : []),
  ...(desertTownEast ? [{ fixture: desertTownEast.fixture, type: 'desert-town-east-residence' }] : []),
];
if (dunefluteResidencePath) {
  const residence = dunefluteEvidence.residence;
  assert.equal(createHash('sha256').update(extensionFixture.record).digest('hex'), residence.replay.stage.sha256);
  assert.equal(JSON.parse(extensionFixture.record).version, residence.replay.stage.format);
  assert.deepEqual(extensionFixture.builds[0].plan.origin, residence.origin);
  assert.deepEqual(extensionFixture.builds[0].approachFill, residence.approachFill);
} else if (cityResidence) {
  const evidence = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
    'civ-' + cityProfile + '-city-hillwood-native.json'), 'utf8'));
  assert.equal(createHash('sha256').update(extensionFixture.record).digest('hex'), evidence.district.replay.stage.sha256);
  assert.equal(JSON.parse(extensionFixture.record).version, evidence.district.replay.stage.format);
} else if (townResidence) {
  const residenceEvidence = desertTownResidence ? 'civ-v45-seed19-desert-town-residence-native.json' :
    secondTown ? 'civ-v39-second-town-residence-native.json' :
    alphaTown ? 'civ-v43-town-residence-native.json' : 'civ-v39-town-compact-residence.json';
  const residence = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04', residenceEvidence), 'utf8'));
  const stage = residence.replay?.stage ?? residence.residence.stage;
  assert.equal(createHash('sha256').update(extensionFixture.record).digest('hex'), stage.sha256);
  assert.equal(JSON.parse(extensionFixture.record).version, stage.format);
  if (desertTownResidence) {
    assert.equal(residence.predecessor, naturalTownEvidence.stageHashes.secondService);
    assert.deepEqual(extensionFixture.builds[0].approachFill, residence.approachFill);
  }
} else if (temperateVillageResidence) {
  const residence = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
    'civ-v45-temperate-village-residence-native.json'), 'utf8'));
  assert.equal(residence.predecessor, temperateVillageEvidence.stageHashes.secondService);
  assert.equal(createHash('sha256').update(extensionFixture.record).digest('hex'), residence.replay.stage.sha256);
  assert.equal(JSON.parse(extensionFixture.record).version, residence.replay.stage.format);
} else if (extensionFixture) {
  assert.equal(JSON.parse(JSON.parse(extensionFixture.record).raw).plots.length, 6);
  if (alphaOasis) {
    const { replay: { stage, buildings } } = JSON.parse(await readFile(resolve(root,
      'docs/developer-checkpoints/evidence/2026-12-04/civ-' + oasisProfile + '-oasis-six-native.json'), 'utf8'));
    assert.equal(createHash('sha256').update(extensionFixture.record).digest('hex'), stage.sha256);
    assert.equal(JSON.parse(extensionFixture.record).version, stage.format);
    if (connectedGalleriesOasis) connectedGalleriesOasisBuildings = buildings;
  }
}
const redwashFixture = desertTownRedwash ? secondServiceFixture ?? serviceFixture : oasisVillage ? serviceFixture : null;
const counterWitness = redwashCounter ? redwashFixture ? { access: { point: redwashFixture.point },
  sourceVersion: redwashFixture.candidate.plan.sourceVersion, canonicalId: redwashFixture.candidate.plan.canonicalId } :
  JSON.parse(await readFile(resolve(root, 'docs/civilization/REDWASH_COUNTER_ACCESS_EVIDENCE.json'), 'utf8')) : null;
if (extensionFixture) assert.ok(Buffer.byteLength(extensionFixture.record) <= 2 * 1024 * 1024);
let rows, unpackedFixtureRecord;
let surveyedPriorRoad;
if (stagedSettlement) {
  const { before, staged } = openVillagePlacementStage(record, identity).stage;
  if (surveyedPredecessorPath) {
    const { paved } = JSON.parse(await readFile(surveyedPredecessorPath, 'utf8'));
    const predecessor = surveyedEvidence.predecessor;
    const priorScope = villagePlacementStageScope(paved);
    assert.deepEqual(priorScope, predecessor.scope);
    assert.equal(priorScope.seed, seed);
    assert.equal(priorScope.generator, identity.generator);
    assert.notEqual(priorScope.site, identity.site);
    assert.equal(createHash('sha256').update(paved).digest('hex'), predecessor.pavedStageSha256);
    const { stage } = openVillagePlacementStage(paved, priorScope);
    assert.equal(createHash('sha256').update(JSON.stringify(stage.staged)).digest('hex'), predecessor.nativeSaveSha256);
    const priorImage = Object.hasOwn(before, 'pack3') && !Object.hasOwn(stage.staged, 'pack3')
      ? { ...stage.staged, pack3: [null, null] } : stage.staged;
    assert.equal(createHash('sha256').update(JSON.stringify(before)).digest('hex'),
      createHash('sha256').update(JSON.stringify(priorImage)).digest('hex'));
    assert.ok(stage.road.length > 0);
    surveyedPriorRoad = stage.road.map(({ at }) => at);
  }
  let storedWitness = record;
  if (surveyedEvidence?.predecessor) {
    const packed = 'mythwrought-civ-witness-gzip-v1:' + gzipSync(record).toString('base64');
    if (packed.length < record.length) {
      storedWitness = packed;
      unpackedFixtureRecord = record;
    }
  }
  rows = [[SELECTED_SEED_KEY, String(seed)], [villagePlacementWitnessKey(seed), storedWitness]];
  // Resume a witnessed interruption just before the base primary write.
  for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(staged, 'pack3') }))) {
    for (const [index, key] of keys.entries()) {
      const bytes = owner === 'base' && index === 0 ? before.base[0] : staged[owner][index];
      if (bytes !== null) rows.push([key, bytes]);
    }
  }
} else {
  rows = Array.from({ length: source.length }, (_, index) => {
    const key = source.key(index);
    return [key, source.getItem(key)];
  });
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path === '/prepare-civ-host') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html>');
    if (!path.startsWith(scope)) return response.writeHead(404).end();
    const file = resolve(root, path.slice(scope.length) || 'index.html');
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port;
const app = url + scope + '?civ-host-fixture=1' + (redwashCommerce || surveyedRedwash ? '&redwash-commerce-fixture=1' : '') +
  (redwashCommerceUi || surveyedRedwash ? '&redwash-commerce-ui-fixture=1' : '') +
  (fishingSettlement ? '&oasis-fishing-settlement-fixture=1' : '') +
  (productionFunding ? '&production-funding-fixture=1' : '') +
  (templeDiscovery || willowchoirQuest ? '&temple-discovery-fixture=1' : '') +
  (willowchoirQuest ? '&civ-willowchoir-quest=1' : '') +
  (surveyedCinnabarQuest || desertCityCinnabarQuest ? '&civ-cinnabar-quest=1' : '');
const { chromium } = createRequire(import.meta.url)('playwright');
const errors = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({
    viewport: desertTownVisuals ? { width: 844, height: 390 } :
      redwashCitizen || templeCitizen || hillwoodScholar || redwashCommerceUi || willowchoirQuest || cityGuardResponse ||
      snowFocused || athenaeumLibrarian || signedSnowLibrarian || signedSnowInnkeeper || signedSnowOwnerEdits || avalancheHospital ?
      { width: 480, height: 272 } : { width: 640, height: 340 }, hasTouch: true,
  });
  const setup = await context.newPage();
  await setup.goto(url + '/prepare-civ-host');
  await setup.evaluate(async ({ scope, rows, unpackedFixtureRecord, identity, reference, roadWitness, retainRoadGround, serviceFixture, secondServiceFixture,
    extensionFixture, followupFixture, townServiceStages, townResidence, temperateVillageResidence, desertTownResidence,
    cityResidence, cityRoad, cityService, cityTheater, copiedRoster, economyPreset, retainServicePlacement,
    destinationSeed, destinationGenerator, civicRoadReceipt, currentAlphaCity, dunefluteResidence, dunefluteRoad, placementIdentities }) => {
    const load = path => import(scope + 'src/' + path);
    const { civFixtureStorage, civFixtureReceiptScope, civFixtureReceiptRequest, commitCivFixtureCohort, commitCivFixtureExtension,
      commitCivFixtureRoad, commitCivFixtureService, resumeCivFixtureCohort } =
      await load('civilization/game-host-fixture.mjs');
    const { mountainV8Storage, setMountainV8Active, V8_STORAGE_PREFIX } = await load('manual-biomes/mountain-v8-isolated-storage.mjs');
    const { SAVE_JOURNAL_SUFFIX } = await load('persistence.mjs');
    const { openGameplayTransactions } = await load('age-of-integration/gameplay-transactions.mjs');
    const { withVillagePlacementOwner, withReconciledVillageWorld, villagePlacementWitnessKey } =
      await load('civilization/placement-owner.mjs');
    const { openVillagePlacementStage } = await load('civilization/placement-stage.mjs');
    const { villagePlacementSaveKeys, readVillagePlacementSave } = await load('civilization/placement-save-repair.mjs');
    const { openM2World, saveM2World, planM2WorldChoice } = await load('manual-biomes/m2-runtime-bridge.mjs');
    const { createMountainV8IsolatedWorld } = await load('manual-biomes/mountain-v8-new-world-admission.mjs');
    const { SELECTED_SEED_KEY, worldSlotKey } = await load('seeds.mjs');
    const { seed, generator, site } = identity;
    const { rawStorage, worldStorage, databaseFactory } = civFixtureStorage(localStorage, indexedDB);
    for (const [key, bytes] of rows) worldStorage.setItem(key, bytes);
    if (economyPreset) {
      const { RENDER_PREF } = await load('render-budget.mjs');
      worldStorage.setItem(RENDER_PREF, 'economy');
    }
    setMountainV8Active(rawStorage, true);
    const key = worldSlotKey(seed), witnessKey = villagePlacementWitnessKey(seed);
    const storedWitness = worldStorage.getItem(witnessKey), record = unpackedFixtureRecord ?? storedWitness;
    const { before, staged } = openVillagePlacementStage(record, identity).stage;
    const placementOwners = { includePack3: Object.hasOwn(staged, 'pack3') };
    const destinationCell = [450, 256, 450];
    if (destinationSeed !== seed) {
      const { world: destination } = await createMountainV8IsolatedWorld(String(destinationSeed), {
        confirmed: true, storage: rawStorage, generator: destinationGenerator,
      });
      if (!destination.set(...destinationCell, 3) || !saveM2World(worldStorage, destination).ok)
        throw Error('Cannot provision destination fixture');
    }
    worldStorage.setItem(SELECTED_SEED_KEY, String(seed));
    const old = mountainV8Storage(localStorage);
    for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed, placementOwners))) for (const [i, key] of keys.entries())
      if (before[owner][i] !== null) old.setItem(key, before[owner][i]);
    old.setItem(SELECTED_SEED_KEY, String(seed));
    localStorage.setItem(key, 'ordinary-seed sentinel');
    window.fixture = {
      state() { return { witness: worldStorage.getItem(witnessKey) !== null, privatePrimary: worldStorage.getItem(key),
        oldPrimary: old.getItem(key), ordinaryPrimary: localStorage.getItem(key),
        privateDestination: worldStorage.getItem(worldSlotKey(destinationSeed)), defaultSeed: worldStorage.getItem(SELECTED_SEED_KEY),
        physicalRecovered: JSON.stringify(readVillagePlacementSave(worldStorage, seed, placementOwners)) === JSON.stringify(staged) }; },
      readDesertResidentWorkday(id) {
        return worldStorage.getItem('mythwrought-civ-' + id + '-workday-v1:' + seed);
      },
      async stageDesertPublicanWorkday({ workplace, id, placement, movement }) {
        const { saveFingerprint } = await load('persistence.mjs');
        const payload = JSON.stringify({ version: 1, id, placement, movement });
        worldStorage.setItem('mythwrought-civ-' + workplace + '-workday-v1:' + seed,
          JSON.stringify({ payload, checksum: saveFingerprint(payload) }));
      },
      terrainStorageSizes() {
        const primary = rawStorage.getItem(V8_STORAGE_PREFIX + key);
        const journal = rawStorage.getItem(V8_STORAGE_PREFIX + key + SAVE_JOURNAL_SUFFIX);
        return { primary: primary?.length, journal: journal?.length };
      },
      async sourceDigest(ignorePack2Backup = false) {
        const image = readVillagePlacementSave(worldStorage, seed, placementOwners);
        if (ignorePack2Backup) image.pack2[2] = null;
        const bytes = new TextEncoder().encode(JSON.stringify(image));
        return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))];
      },
      saveOldWorld() {
        const { world } = openM2World(old, planM2WorldChoice(String(seed)));
        if (!world.set(440, 256, 442, 3) || !saveM2World(old, world).ok) throw Error('Historical writer failed');
      },
      async commitPrimary(recordBytes, includePlacementIdentities = placementIdentities) {
        return commitCivFixtureCohort({ storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname },
          { record: recordBytes ?? record, includePlacementIdentities });
      },
      resumeGenerated(recordBytes = record) {
        return resumeCivFixtureCohort({ storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname },
          { record: recordBytes });
      },
      async tryGeneratedWithUnknownBytes() {
        const original = worldStorage.getItem(key), unknown = 'other save bytes';
        worldStorage.setItem(key, unknown);
        try {
          const result = await window.fixture.resumeGenerated();
          return { result, preserved: worldStorage.getItem(key) === unknown && worldStorage.getItem(witnessKey) === storedWitness };
        } finally {
          worldStorage.setItem(key, original);
        }
      },
      async commit() {
        const result = await window.fixture.commitPrimary();
        if (!result.ok || result.replayed || result.receipt.request.evidence !== reference ||
            !placementIdentities && result.receipt.outcome !== reference)
          throw Error('Primary placement receipt commit refused: ' + JSON.stringify(result));
        return result.receipt;
      },
      async readPrimaryPlacements() {
        const { readPrivateCreatureRoster } = await load('age-of-integration/private-roster-adoption.mjs');
        const { readVillageCohortPlacements } = await load('civilization/placement-stage.mjs');
        const scope = civFixtureReceiptScope(seed, generator);
        const result = await readPrivateCreatureRoster({ indexedDB: databaseFactory, scope, seed, isCurrent: () => true });
        const receipt = result.placementReceipts?.find(({ request }) => request.evidence === reference);
        return receipt ? readVillageCohortPlacements(reference, receipt.outcome) : null;
      },
      async stageRoad() {
        const { prepareVillageRoadPlacement, prepareTownRoadPlacement, prepareCityRoadPlacement } =
          await load('civilization/road-placement.mjs');
        const prepareRoad = cityRoad ? prepareCityRoadPlacement :
          roadWitness.site.classification === 'town' ? prepareTownRoadPlacement : prepareVillageRoadPlacement;
        const { createManual14SavedBridge } = await load('builder-assets/manual14-layer.mjs');
        const { createPack5LiveAdapter } = await load('pack5-integration/live-adapter.mjs');
        const { V8_STORAGE_PREFIX } = await load('manual-biomes/mountain-v8-isolated-storage.mjs');
        const { openVillagePlacementStage } = await load('civilization/placement-stage.mjs');
        const placement = civFixtureReceiptRequest(site, reference), scope = civFixtureReceiptScope(seed, generator);
        const history = cityRoad || dunefluteRoad ? [placement, window.extension.request] : [placement];
        const predecessor = history.at(-1);
        const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: placement.actorId, mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: raw => raw === JSON.stringify({ settlement: site }), plan: () => null });
        const options = { storage: rawStorage, isolated: true, scope: identity,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator };
        const world = await withReconciledVillageWorld({ ...options, seed, generator,
          readCommittedReceipt: value => value === predecessor.evidence ? tx.recover(predecessor) : null },
          () => openM2World(worldStorage, planM2WorldChoice(String(seed))).world).finally(() => tx.close());
        const manual14 = createManual14SavedBridge(world, worldStorage), pack5 = createPack5LiveAdapter(world, { storage: worldStorage });
        world.manual14Layer = manual14.layer;
        world.manual14Collision = manual14.collision;
        world.pack5Layer = pack5.layer;
        world.pack5Collision = pack5.collision;
        const plots = roadWitness.buildings.map(building => building.plan);
        const { hearthPlotReservation } = await load('civilization/village-plot.mjs');
        const buildings = roadWitness.routes ? [...roadWitness.buildings, serviceFixture.candidate] : roadWitness.buildings;
        const reservations = buildings.map(hearthPlotReservation);
        const protectedRoute = new Set((roadWitness.reservedRoute ?? []).map(([x, , z]) => x + ',' + z));
        const reserved = (x, z) => protectedRoute.has(x + ',' + z) || reservations.some(check => check(x, z));
        const roads = { getWorld: () => world, storage: worldStorage, site: roadWitness.site,
          ...(roadWitness.routes ? { routes: roadWitness.routes } : { route: roadWitness.connection.route }), reserved, plots,
          retainNaturalApproaches: retainRoadGround, verifyNavigation: retainRoadGround };
        const preflight = prepareRoad(roads);
        if (!preflight.ok) throw Error('Road preflight failed: ' + JSON.stringify(preflight));
        if ((await preflight.place({ ...options, record: preflight.record + ' ' })).state !== 'unmatched-stage')
          throw Error('Changed road stage was accepted');
        const cell = [440, 256, 441], prior = world.get(...cell);
        if (!world.set(...cell, prior === 3 ? 0 : 3) || !world.set(...cell, prior) ||
            (await preflight.place({ ...options, record: preflight.record })).state !== 'stale-road')
          throw Error('Road stage survived a terrain edit');
        const prepared = prepareRoad(roads);
        if (!prepared.ok || prepared.record !== preflight.record) throw Error('Road source did not deterministically recover');
        const failingStorage = { ...rawStorage, setItem(name, value) {
          if (name === V8_STORAGE_PREFIX + key) throw Error('Injected road base primary failure');
          rawStorage.setItem(name, value);
        } };
        const result = await prepared.place({ ...options, storage: failingStorage, record: prepared.record });
        if (result.state !== 'journal-recoverable') throw Error('Unexpected interrupted road state: ' + result.state);
        const { stage } = openVillagePlacementStage(prepared.record, identity);
        const bytes = new TextEncoder().encode(prepared.record);
        const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
          .map(byte => byte.toString(16).padStart(2, '0')).join('');
        window.road = { record: prepared.record, staged: stage.staged, digest, cell: stage.road[0].at, count: stage.road.length, history };
        return { digest, cell: window.road.cell, count: window.road.count };
      },
      roadRecovered() {
        return JSON.stringify(readVillagePlacementSave(worldStorage, seed)) === JSON.stringify(window.road.staged);
      },
      async commitRoad() {
        const { villagePlacementReceiptReference } = await load('civilization/placement-stage.mjs');
        const scope = civFixtureReceiptScope(seed, generator), evidence = villagePlacementReceiptReference(identity, window.road.digest, 'road');
        const { history, record } = window.road, claim = site + ':road';
        const request = { ...history[0], source: 'civ:road', attemptId: claim, expectedRevision: history.length, evidence };
        const host = { storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname };
        const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: request.actorId, mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: raw => raw === JSON.stringify({ settlement: site }), plan: () => null });
        try {
          const original = await Promise.all(history.map(entry => tx.recover(entry)));
          if (original.some(entry => !entry.ok || !entry.replayed)) throw Error('Prior placement receipts unavailable');
          if (civicRoadReceipt) {
            const missing = await commitCivFixtureRoad(host, { record, predecessors: [] });
            if (missing.ok || missing.state !== 'missing-predecessor') throw Error('Road receipt accepted without primary history');
          }
          const result = await commitCivFixtureRoad(host, { record, predecessors: history });
          const after = await Promise.all(history.map(entry => tx.recover(entry)));
          if (!result.ok || result.replayed || result.receipt.outcome !== evidence ||
              JSON.stringify(after) !== JSON.stringify(original) || !(await tx.recover(request)).ok)
            throw Error('Road and prior placement receipts did not recover exactly: ' + JSON.stringify(result));
          if (civicRoadReceipt) {
            const retry = await commitCivFixtureRoad(host, { record, predecessors: history });
            if (!retry.ok || !retry.replayed || JSON.stringify(retry.receipt) !== JSON.stringify(result.receipt))
              throw Error('Road receipt did not retry exactly');
          }
          window.road.request = request;
          return result.receipt.revision;
        } finally { tx.close(); }
      },
      async townHistory() {
        const scope = civFixtureReceiptScope(seed, generator);
        const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope, existingOnly: true,
          readContext: () => ({ ...scope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: raw => raw === JSON.stringify({ settlement: site }),
          plan: () => null });
        try {
          const snapshot = await tx.snapshot();
          if (!snapshot.ok || snapshot.revision !== 3) throw Error('Duneflute receipt history is unavailable');
          return snapshot.raw;
        } finally { tx.close(); }
      },
      async stageFollowing(record, previous) {
        const { openVillagePlacementStage, villagePlacementStageScope } = await load('civilization/placement-stage.mjs');
        const host = { storage: rawStorage, isolated: true, locks: navigator.locks,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator };
        const { site: previousSite, seed: previousSeed, generator: previousGenerator } = JSON.parse(previous.request.evidence);
        const finalized = await withVillagePlacementOwner({ ...host,
          scope: { site: previousSite, seed: previousSeed, generator: previousGenerator } }, owner =>
          owner.finalize(evidence => ({ ok: previous.request.evidence === evidence, replayed: true, receipt: previous })));
        if (!finalized.ok) throw Error('Prior settlement finalization failed: ' + JSON.stringify(finalized));
        const next = villagePlacementStageScope(record);
        const { stage } = openVillagePlacementStage(record, next);
        const keysByOwner = villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(stage.staged, 'pack3') });
        return withVillagePlacementOwner({ ...host, scope: next }, async owner => {
          const prepared = await owner.prepare(record);
          if (prepared.state !== 'prior') throw Error('New settlement differs from the native save: ' + prepared.state);
          window.secondaryWitnessLength = worldStorage.getItem(witnessKey)?.length;
          const result = await owner.apply(storage => {
            for (const [name, keys] of Object.entries(keysByOwner)) for (const [index, key] of keys.entries()) {
              const value = stage.staged[name][index];
              if (name === 'base' && index === 0 || storage.getItem(key) === value) continue;
              if (value === null) storage.removeItem(key);
              else storage.setItem(key, value);
            }
          });
          window.secondarySettlement = stage.staged;
          return result.state;
        });
      },
      secondaryRecovered() {
        const expected = window.secondarySettlement;
        const ownedSave = { includePack3: Object.hasOwn(expected, 'pack3') };
        return JSON.stringify(readVillagePlacementSave(worldStorage, seed, ownedSave)) === JSON.stringify(expected);
      },
      repairSecondary() {
        return withVillagePlacementOwner({ storage: rawStorage, isolated: true, locks: navigator.locks, scope: identity,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator }, owner => owner.repair());
      },
      commitSecondaryRoad({ record, predecessor, predecessors = [predecessor] }) {
        const host = { storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname };
        return commitCivFixtureRoad(host, { record, predecessors });
      },
      commitSecondaryService({ record, predecessors }) {
        const host = { storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname };
        return commitCivFixtureService(host, { record, predecessors });
      },
      commitSecondaryExtension({ record, predecessors }) {
        const host = { storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname };
        return commitCivFixtureExtension(host, { record, predecessors });
      },
      readPhysicalWorld() {
        const { world } = openM2World(worldStorage, planM2WorldChoice(String(seed)));
        return { base: world.save(), pack2: world.pack2Snapshot() };
      },
      readNativeSave() { return readVillagePlacementSave(worldStorage, seed, placementOwners); },
      async readHospitalHealth() {
        const { validPrivateCivilizationState } = await load('age-of-integration/private-roster-adoption.mjs');
        const scope = civFixtureReceiptScope(seed, generator);
        const owner = await openGameplayTransactions({ indexedDB: databaseFactory, scope, existingOnly: true,
          readContext: () => ({ ...scope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState, plan: () => null });
        try {
          const snapshot = await owner.snapshot();
          if (!snapshot.ok) throw Error(JSON.stringify(snapshot));
          return JSON.parse(snapshot.raw);
        } finally { owner.close(); }
      },
      async stageService(followup = false) {
        const { placeVillageTrade, tradePlacementTransform } = await load('civilization/trade-materializer.mjs');
        const { createManual14SavedBridge } = await load('builder-assets/manual14-layer.mjs');
        const { createPack5LiveAdapter } = await load('pack5-integration/live-adapter.mjs');
        const { inspectVillagePlacementStage, villagePlacementReceiptReference, villagePlacementStageExtension,
          villageServicePlacementOutcome } =
          await load('civilization/placement-stage.mjs');
        const { blueprint, candidate, record: stagedRecord } = followup ? secondServiceFixture : serviceFixture;
        const { service } = villagePlacementStageExtension(stagedRecord);
        if (service !== blueprint.id || candidate.plan.canonicalId !== service) throw Error('Foreign service fixture');
        const placement = civFixtureReceiptRequest(site, reference), scope = civFixtureReceiptScope(seed, generator);
        const road = { ...placement, source: 'civ:road', attemptId: site + ':road', expectedRevision: 1,
          evidence: villagePlacementReceiptReference(identity, window.road.digest, 'road') };
        const earlier = followup ? window.service.requests : [placement, road];
        const predecessor = earlier.at(-1);
        const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: placement.actorId, mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: raw => raw === JSON.stringify({ settlement: site }), plan: () => null });
        const options = { storage: rawStorage, isolated: true, scope: identity,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator };
        const finalized = await withReconciledVillageWorld({ ...options, seed, generator,
          readCommittedReceipt: evidence => evidence === predecessor.evidence ? tx.recover(predecessor) : null },
        result => result).finally(() => tx.close());
        if (!finalized.ok) throw Error('Prior stage finalization refused');
        const result = await withVillagePlacementOwner(options, async owner => {
          if ((await owner.prepare(stagedRecord)).state !== 'prior') throw Error('Owner bytes differ from the service baseline');
          return owner.apply(writes => {
            const { world } = openM2World(writes, planM2WorldChoice(String(seed)));
            const manual14 = createManual14SavedBridge(world, writes), pack5 = createPack5LiveAdapter(world, { storage: writes });
            world.manual14Layer = manual14.layer;
            world.manual14Collision = manual14.collision;
            world.pack5Layer = pack5.layer;
            world.pack5Collision = pack5.collision;
            const orient = tradePlacementTransform(blueprint, candidate.plan);
            placeVillageTrade(world, { manual14, pack5 }, blueprint, candidate, orient);
            if (!saveM2World(writes, world).ok) throw Error('Service save refused');
          });
        });
        if (result.state !== 'staged') throw Error('Service materialization differed: ' + result.state);
        const bytes = new TextEncoder().encode(stagedRecord);
        const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
          .map(byte => byte.toString(16).padStart(2, '0')).join('');
        const evidence = villagePlacementReceiptReference(identity, digest, 'service', service);
        const outcome = retainServicePlacement ? villageServicePlacementOutcome(evidence, stagedRecord) : evidence;
        if (!outcome) throw Error('Verified service placement outcome unavailable');
        const request = { ...placement, source: 'civ:service', attemptId: site + ':service:' + service,
          expectedRevision: predecessor.expectedRevision + 1, evidence };
        const door = candidate.plan.entrances[0].at, approach = candidate.approaches[0].at(-1);
        const doors = blueprint.openings.filter(row => row.type === 'entrance');
        const orient = tradePlacementTransform(blueprint, candidate.plan);
        const entrances = doors.map(({ x, y, z }, index) => {
          const { at, facing } = candidate.plan.entrances[index];
          const cross = facing === 'east' || facing === 'west' ? 2 : 0;
          return { at, facing, cross, lane: orient([x + .6, y, z + .5], 0)[cross],
            approach: candidate.approaches[index].at(-1) };
        });
        const recovered = () => inspectVillagePlacementStage(worldStorage, stagedRecord, identity).state === 'staged';
        window.service = { recovered, record: stagedRecord, request, outcome, road, placement, requests: [...earlier, request] };
        return { digest, service, door, approach, entrances,
          ...(service === 'r2:butcher:desert:small:01' ? {
            counterApproach: entrances[1].approach, counterLane: entrances[1].lane,
          } : {}) };
      },
      serviceRecovered() {
        return window.service.recovered();
      },
      async commitService() {
        const { record, request, outcome, requests } = window.service;
        const scope = civFixtureReceiptScope(seed, generator);
        const options = { storage: rawStorage, isolated: true, scope: identity,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator };
        if (retainServicePlacement) {
          const host = { storage: localStorage, indexedDB, hostname: location.hostname };
          const predecessors = requests.slice(0, -1);
          const write = { record, predecessors };
          const unmatched = await commitCivFixtureService(host, { ...write, record: record + ' ' });
          const missing = await commitCivFixtureService(host, { ...write, predecessors: predecessors.slice(0, -1) });
          if (unmatched.state !== 'unmatched-stage' || missing.state !== 'missing-predecessor')
            throw Error('A service wrote without its exact stage and predecessors');
          const result = await commitCivFixtureService(host, write);
          const retry = await commitCivFixtureService(host, write);
          if (!result.ok || result.replayed || !retry.ok || !retry.replayed ||
              JSON.stringify(result.receipt) !== JSON.stringify(retry.receipt) ||
              JSON.stringify(result.receipt.request) !== JSON.stringify(request) || result.receipt.outcome !== outcome)
            throw Error('Service receipt did not commit and replay exactly');
          return withVillagePlacementOwner(options, async owner => {
            const wrong = JSON.parse(retry.receipt.outcome);
            wrong.placement.origin[0] += 1;
            const rejected = await owner.finalize(() => ({
              ...retry, receipt: { ...retry.receipt, outcome: JSON.stringify(wrong) },
            }));
            if (rejected.state !== 'receipt-unverified' || owner.read().state !== 'staged')
              throw Error('Changed placement accepted during finalization');
            const saved = await window.fixture.readServiceReceipts();
            return saved.map(entry => entry.revision);
          });
        }
        return withVillagePlacementOwner(options, async owner => {
          const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
            readContext: () => ({ ...scope, actorId: request.actorId, mode: 'survival', active: true, writable: true }),
            canInitialize: () => false, initialState: '{}', validateState: raw => raw === JSON.stringify({ settlement: site }),
            plan: (candidate, state) => candidate.evidence === request.evidence && owner.read().state === 'staged' && window.fixture.serviceRecovered()
              ? { claim: request.attemptId, state, outcome } : null,
          });
          try {
            const earlier = await Promise.all(requests.slice(0, -1).map(entry => tx.recover(entry)));
            if (earlier.some(entry => !entry.ok || !entry.replayed)) throw Error('An earlier receipt is missing');
            const result = await tx.commit(request);
            const receipts = await Promise.all(requests.map(entry => tx.recover(entry)));
            if (!result.ok || receipts.some(entry => !entry.ok || !entry.replayed) ||
                JSON.stringify(receipts.slice(0, -1)) !== JSON.stringify(earlier))
              throw Error('Service receipts did not recover with their predecessors');
            return receipts.map(entry => entry.receipt.revision);
          } finally { tx.close(); }
        });
      },
      async readServiceReceipts() {
        const { placement, requests } = window.service;
        const scope = civFixtureReceiptScope(seed, generator);
        const owner = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: placement.actorId, mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}',
          validateState: raw => raw === JSON.stringify({ settlement: site }), plan: () => null });
        try {
          const receipts = await Promise.all(requests.map(request => owner.recover(request)));
          if (receipts.some(result => !result.ok || !result.replayed)) throw Error('Service receipt recovery differs');
          return receipts.map(result => result.receipt);
        } finally { owner.close(); }
      },
      async stageExtension({ adopted = false, followup = false, afterStreet = false, townServiceIndex = null } = {}) {
        const { placeVillageTrade, tradePlacementTransform } = await load('civilization/trade-materializer.mjs');
        const { housePositions, placeHouse } = await load('civilization/hearth-materializer.mjs');
        const { createManual14SavedBridge } = await load('builder-assets/manual14-layer.mjs');
        const { createPack5LiveAdapter } = await load('pack5-integration/live-adapter.mjs');
        const { inspectVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute, villagePlacementStageExtension } =
          await load('civilization/placement-stage.mjs');
        const { validPrivateCivilizationState } = await load('age-of-integration/private-roster-adoption.mjs');
        const townService = townServiceIndex === null ? null : townServiceStages[townServiceIndex];
        const { record, builds, access } = townService ? townService.fixture :
          afterStreet ? cityService : followup ? followupFixture : extensionFixture;
        const { extension } = villagePlacementStageExtension(record);
        const { placement, request: service, requests } = window.service ?? {
          placement: civFixtureReceiptRequest(site, reference), requests: [civFixtureReceiptRequest(site, reference)],
        };
        const prior = followup || townService ? window.extension : null;
        const standalonePrimary = cityResidence || dunefluteResidence;
        const predecessor = afterStreet ? window.road.request : prior?.request ?? (standalonePrimary ? placement : service);
        const history = afterStreet ? [...window.road.history, predecessor] : prior ? [...prior.history, predecessor] :
          adopted ? [...requests, window.latestRosterAdoption] : requests;
        const recovered = () => inspectVillagePlacementStage(worldStorage, record, identity).state === 'staged';
        const options = { storage: rawStorage, isolated: true, scope: identity,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator };
        const scope = civFixtureReceiptScope(seed, generator);
        const openOwner = plan => openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: placement.actorId, mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}',
          validateState: raw => validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === site, plan });
        const expected = townService ? townService.type :
          afterStreet ? 'city-service' : followup ?
          (cityTheater ? 'city-theater' : temperateVillageResidence ? 'village-supported-residence' :
            desertTownResidence ? 'desert-town-second-residence' : 'town-residence-followup') :
          dunefluteResidence ? 'duneflute-residence' : cityResidence ? 'city-hillwood' :
          desertTownResidence ? 'desert-town-residence' : townResidence ? 'town-residence' :
            temperateVillageResidence ? 'temperate-village-residences' : 'first-six';
        const predecessorRecovered = afterStreet ? window.fixture.roadRecovered() :
          prior ? prior.recovered() : standalonePrimary ? window.fixture.state().physicalRecovered : window.fixture.serviceRecovered();
        if (extension !== expected ||
            builds.length !== (standalonePrimary || townResidence || temperateVillageResidence ? 1 : 3) || !predecessorRecovered)
          throw Error('Extension does not match the qualified predecessor save');
        const previous = await openOwner(() => null);
        let original;
        const finalized = await withReconciledVillageWorld({ ...options, seed, generator,
          readCommittedReceipt: value => value === predecessor.evidence ? previous.recover(predecessor) : null }, async status => {
          original = await previous.read();
          return status;
        }).finally(() => previous.close());
        if (!finalized.ok) throw Error('Predecessor placement receipt did not finalize');
        if (!original.ok || original.revision !== history.length || JSON.parse(original.state).attackPending != null)
          throw Error('Extension source aggregate is unavailable');
        const result = await withVillagePlacementOwner(options, async owner => {
          if ((await owner.prepare(record)).state !== 'prior') throw Error('Service bytes differ from the extension baseline');
          return owner.apply(writes => {
            const { world } = openM2World(writes, planM2WorldChoice(String(seed)));
            const manual14 = createManual14SavedBridge(world, writes), pack5 = createPack5LiveAdapter(world, { storage: writes });
            if (manual14.blocked) throw Error('Original construction sidecar is unavailable');
            world.manual14Layer = manual14.layer;
            world.manual14Collision = manual14.collision;
            world.pack5Layer = pack5.layer;
            world.pack5Collision = pack5.collision;
            for (const build of builds) {
              if (build.blueprint) placeVillageTrade(world, { manual14, pack5 }, build.blueprint, build.candidate,
                tradePlacementTransform(build.blueprint, build.candidate.plan));
              else placeHouse(world, { manual14, pack5 }, build.overlay, build.plan,
                housePositions(build.overlay, build.plan).at, build.approachFill);
            }
            if (!saveM2World(writes, world).ok) throw Error('Extension save refused');
          });
        });
        if (result.state !== 'staged') throw Error('Extension diverged from native bytes: ' + result.state);
        const bytes = new TextEncoder().encode(record);
        const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
          .map(byte => byte.toString(16).padStart(2, '0')).join('');
        const evidence = villagePlacementReceiptReference(identity, digest, 'extension', extension);
        const { source, claim } = villagePlacementReceiptRoute(evidence);
        const request = { ...placement, source, attemptId: claim, expectedRevision: original.revision, evidence };
        window.extension = { recovered, request, history, options, openOwner, originalState: original.state,
          record, retainPlacement: extension === 'town-commerce-hall' || dunefluteResidence ||
            extension === 'desert-town-fourth-service' || currentAlphaCity,
          verifyTypedRetry: extension === 'town-commerce-hall' || currentAlphaCity && extension === 'city-theater' };
        return { digest, stageBytes: bytes.length, extension, doors: builds.map(build => build.door), access };
      },
      extensionRecovered() {
        return window.extension.recovered();
      },
      async commitExtension() {
        const { request, history, options, openOwner, originalState, record, retainPlacement, verifyTypedRetry } = window.extension;
        if (retainPlacement) {
          const reader = await openOwner(() => null);
          try {
            window.extension.originalReceipts = await Promise.all(history.map(entry => reader.recover(entry)));
            if (window.extension.originalReceipts.some(entry => !entry.ok || !entry.replayed))
              throw Error('Original village receipts have changed');
          } finally { reader.close(); }
          const host = { storage: localStorage, indexedDB, hostname: location.hostname };
          const input = { record, predecessors: history };
          const result = await commitCivFixtureExtension(host, input);
          if (!result.ok || result.replayed || JSON.stringify(result.receipt.request) !== JSON.stringify(request))
            throw Error('Typed extension receipt differs: ' + JSON.stringify(result));
          if (!verifyTypedRetry) return;
          const retry = await commitCivFixtureExtension(host, input);
          if (!retry.ok || !retry.replayed || JSON.stringify(result.receipt) !== JSON.stringify(retry.receipt))
            throw Error('Typed extension receipt did not replay exactly');
          await withVillagePlacementOwner(options, async owner => {
            const changed = JSON.parse(retry.receipt.outcome);
            changed.placements.at(-1).turns = (changed.placements.at(-1).turns + 1) % 4;
            const refused = await owner.finalize(() => ({ ...retry,
              receipt: { ...retry.receipt, outcome: JSON.stringify(changed) } }));
            if (refused.state !== 'receipt-unverified' || owner.read().state !== 'staged')
              throw Error('The changed extension pose was accepted');
          });
          return;
        }
        return withVillagePlacementOwner(options, async owner => {
          const tx = await openOwner((candidate, state) => candidate.evidence === request.evidence &&
            owner.read().state === 'staged' && state === originalState && window.fixture.extensionRecovered()
            ? { claim: request.attemptId, state, outcome: request.evidence } : null);
          try {
            const original = await Promise.all(history.map(entry => tx.recover(entry)));
            if (original.some(entry => !entry.ok || !entry.replayed)) throw Error('Original village receipts have changed');
            const result = await tx.commit(request);
            if (!result.ok) throw Error('Extension receipt refused: ' + result.reason);
            window.extension.originalReceipts = original;
          } finally { tx.close(); }
        });
      },
      async extensionReceipts() {
        const { request, history, openOwner, originalReceipts, originalState } = window.extension;
        const tx = await openOwner(() => null);
        try {
          const receipts = await Promise.all([...history, request].map(entry => tx.recover(entry)));
          const after = await tx.read();
          if (receipts.some(entry => !entry.ok || !entry.replayed) ||
              JSON.stringify(receipts.slice(0, history.length)) !== JSON.stringify(originalReceipts) ||
              !after.ok || after.state !== originalState) throw Error('Prior village receipts or aggregate bytes changed after extension');
          return receipts.map(entry => entry.receipt.revision);
        } finally { tx.close(); }
      },
      async extensionPlacementOutcome() {
        const { request, openOwner } = window.extension;
        const tx = await openOwner(() => null);
        try {
          const result = await tx.recover(request);
          if (!result.ok || !result.replayed) throw Error('Typed extension receipt is unavailable');
          return JSON.parse(result.receipt.outcome);
        } finally { tx.close(); }
      },
      async cityExtensionOutcomes() {
        const { request, history, openOwner } = window.extension;
        const owner = await openOwner(() => null);
        try {
          const extensions = [...history, request].filter(entry => entry.source === 'civ:extension');
          const recovered = await Promise.all(extensions.map(entry => owner.recover(entry)));
          if (recovered.some(entry => !entry.ok || !entry.replayed)) throw Error('Typed city history was not recovered');
          return recovered.map(({ receipt }) => ({ revision: receipt.revision, outcome: JSON.parse(receipt.outcome) }));
        } finally { owner.close(); }
      },
      async retryFinalizedHillwood() {
        const { encodeVillagePlacementStage, openVillagePlacementStage } = await load('civilization/placement-stage.mjs');
        const { prefixedDatabaseFactory } = await load('manual-biomes/mountain-v8-isolated-storage.mjs');
        const { record, request, history, openOwner } = window.extension;
        const { stage } = openVillagePlacementStage(record, identity);
        const pack2ChangedAfterMount = readVillagePlacementSave(worldStorage, seed).pack2[0] !== stage.staged.pack2[0];
        if (!pack2ChangedAfterMount || worldStorage.getItem(witnessKey) !== null)
          throw Error('Expected an already finalized Hillwood stage and an intervening player edit');
        const before = await window.fixture.sourceDigest();
        const owner = await openOwner(() => null);
        try {
          const original = await owner.recover(request);
          const host = { storage: localStorage, indexedDB, locks: navigator.locks, hostname: location.hostname };
          const retry = await commitCivFixtureExtension(host, { record, predecessors: history });
          if (JSON.stringify(retry) !== JSON.stringify(original) || !retry.ok || !retry.replayed)
            throw Error('Finalized retry changed or lost the receipt: ' + JSON.stringify(retry));
          const makeStage = (extension, plans) => encodeVillagePlacementStage({ ...stage, plans, extension });
          const changed = stage.plots.map((plot, index) => index ? { ...plot, turns: (plot.turns + 1) % 4 } : plot);
          const wrongPose = await commitCivFixtureExtension(host, {
            record: makeStage(stage.extension, changed), predecessors: history,
          });
          const newClaim = await commitCivFixtureExtension(host, {
            record: makeStage('other-hillwood', stage.plots), predecessors: history,
          });
          if (wrongPose.state !== 'different-placement' || newClaim.state !== 'unmatched-stage' ||
              worldStorage.getItem(witnessKey) !== null ||
              JSON.stringify(await window.fixture.sourceDigest()) !== JSON.stringify(before))
            throw Error('A changed or new finalized retry affected the world');
          const empty = prefixedDatabaseFactory(indexedDB, 'civ-finalized-retry-absent:');
          const unopened = await openGameplayTransactions({ indexedDB: empty, scope: civFixtureReceiptScope(seed, generator),
            existingOnly: true, readContext: () => null, canInitialize: () => false, initialState: '{}',
            validateState: () => false, plan: () => null });
          if (unopened !== null || (await empty.databases()).length)
            throw Error('Opening a missing recovery database wrote storage');
          return { exactReceipt: true, changedPoseRefused: true, newClaimRefused: true, closedDoorSavePreserved: true,
            absentReceiptDatabaseUntouched: true };
        } finally { owner.close(); }
      },
      async adoptRoster(natural, cohort = false, fiberLure = false, rodRoute = null) {
        const { adoptPrivateCreatureRoster, readPrivateCreatureRoster, validPrivateCivilizationState } = await load('age-of-integration/private-roster-adoption.mjs');
        const { createLiveMobSession, mobSaveKey, readNativeStarterBirth } = await load('mobs/live-game.mjs');
        const { createMobSourceRevision } = await load('mobs/source-edit-epoch.mjs');
        const { findSafeSpawn } = await load('physics.mjs');
        const key = mobSaveKey(seed), scope = civFixtureReceiptScope(seed, generator);
        const request = civFixtureReceiptRequest(site, reference);
        const readCommittedReceipt = async evidence => {
          const placement = [request, window.service?.request].find(row => row?.evidence === evidence);
          if (!placement) throw Error('Incorrect physical placement reference');
          const tx = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
            readContext: () => ({ ...scope, actorId: request.actorId, mode: 'survival', active: true, writable: true }),
            canInitialize: () => false, initialState: '{}', validateState: raw => raw === '{}' || validPrivateCivilizationState(raw),
            plan: () => null });
          try { return await tx.recover(placement); }
          finally { tx.close(); }
        };
        return withReconciledVillageWorld({ storage: rawStorage, isolated: true, seed, generator,
          verifyWriteAuthority: value => value.seed === seed && value.generator === generator, readCommittedReceipt,
        }, async (result, saves) => {
          const { world } = openM2World(saves, planM2WorldChoice(String(seed)));
          const { x, feet, z } = findSafeSpawn(world, 0, 3);
          const rodBirths = rodRoute?.births;
          const point = rodBirths?.[0].origin ?? (fiberLure ? [105.5, -60, 93.5] : natural ? [103.5, -61, 98.5] : [x, feet, z]);
          let observer = rodBirths?.[0].observer ?? (fiberLure ? [104.5, -59, 88.5] : natural ? [96.5, -65, 104.5] : point);
          const makeSession = options => createLiveMobSession({ world, seed, storage: worldStorage,
            resident: (cx, cz, section) => !natural || (rodBirths ?
              cx >= 3 && cx <= 9 && cz >= 3 && cz <= 9 && section < 0 :
              section === -4 && Math.abs(cx - 6) <= 1 && Math.abs(cz - 6) <= 1),
            biomeAt: () => natural ? 'cave' : 'plains', caveAt: () => ({ underground: natural }),
            skyAt: () => natural ? { light: .29, dayPhase: 'night' } : { light: .8, dayPhase: 'day' },
            playerAt: () => observer, sourceRevision: createMobSourceRevision(world), allowWrites: saves.isCurrent,
            spawnOnFirstVisit: natural, trackNaturalStarter: natural,
            starterWitnessLimit: rodBirths?.filter(row => row.stance).length ?? (cohort ? 2 : 1), ...options });
          const adopt = (session, birth) => adoptPrivateCreatureRoster({ indexedDB: databaseFactory, scope, seed,
            session, storage: worldStorage, isCurrent: saves.isCurrent,
            ...(Array.isArray(birth) ? { starterBirthIds: birth } : { starterBirthId: birth }) });
          const letEcologySpawn = session => {
            const cz = fiberLure ? 5 : 6, ticks = fiberLure ? 26 : 5;
            for (let tick = 0; tick < ticks; tick++) session.advance(.1, [{ cx: 6, cz, section: -4, feet: observer[1] }]);
            return session.engine.all().find(actor => actor.species.id === (fiberLure ? 'zombie' : 'goblin') && actor.homeChunk === `6,${cz},-4`);
          };
          if (natural && !fiberLure && !rodBirths) {
            const trial = makeSession();
            try {
              const manual = trial.engine.spawn('goblin', point, { homeChunk: '6,6,-4' });
              if (!manual || (await adopt(trial, manual)).state !== 'starter-birth-unverified')
                throw Error('Direct engine spawn passed natural birth verification');
              trial.engine.transition(manual, 'removed');
              const observed = letEcologySpawn(trial);
              if (!observed) throw Error('Expected ecology birth for revision check');
              const cell = [440, 256, 441], previous = world.get(...cell);
              if (!world.set(...cell, previous === 3 ? 0 : 3) || !world.set(...cell, previous))
                throw Error('Could not change and revert the physical source');
              if ((await adopt(trial, observed.id)).state !== 'starter-birth-unverified')
                throw Error('Stale natural birth passed revision verification');
            } finally { trial.dispose(); }
          }
          let copied;
          if (copiedRoster) {
            const { openLeasedLiveMobSession } = await load('mobs/leased-live-game.mjs');
            const { world: ordinary } = openM2World(old, planM2WorldChoice(String(seed)));
            const writerOptions = { locks: navigator.locks, storage: localStorage, isolated: true,
              world: ordinary, seed, resident: () => true, biomeAt: () => 'plains',
              caveAt: () => ({ underground: false }), skyAt: () => ({ light: .8, dayPhase: 'day' }), playerAt: () => point };
            const writer = await openLeasedLiveMobSession(writerOptions);
            if (!writer) throw Error('Could not acquire the ordinary roster writer');
            try {
              const rival = await openLeasedLiveMobSession(writerOptions);
              if (rival !== null) {
                await rival.close();
                throw Error('A second ordinary writer acquired the same slot');
              }
              const id = writer.session.engine.spawn('glownewt', point);
              if (!id || !writer.session.save()) throw Error('Could not write the first ordinary roster');
              const backup = old.getItem(key);
              writer.session.engine.transition(id, 'removed');
              if (!writer.session.save()) throw Error('Could not advance the ordinary roster');
              const primary = old.getItem(key);
              if (primary === backup || old.getItem(key + '.backup') !== backup) throw Error('Ordinary previous-good roster differs');
              copied = { id, primary, backup };
              worldStorage.setItem(key, primary);
              worldStorage.setItem(key + '.backup', backup);
              if (worldStorage.getItem(key) !== primary || worldStorage.getItem(key + '.backup') !== backup)
                throw Error('The copied roster differs from the ordinary slot');
            } finally { await writer.close(); }

            // Simulate a damaged primary and recover the verified previous-good
            // bytes only in the disposable copy.
            worldStorage.setItem(key, 'interrupted copied roster');
            const damaged = makeSession();
            try {
              if (!damaged.status().damaged || damaged.save() || worldStorage.getItem(key + '.backup') !== copied.backup)
                throw Error('Damaged copy did not protect its previous-good roster');
            } finally { damaged.dispose(); }
            const verifier = makeSession({ canonicalRoster: copied.backup });
            try {
              if (!verifier.engine.checkpoint().entities.some(actor => actor.id === copied.id))
                throw Error('Previous-good roster did not contain its original creature');
            } finally { verifier.dispose(); }
            worldStorage.setItem(key, copied.backup);
          }
          const session = makeSession();
          try {
            if (!session.save()) throw Error('Could not save original creature roster');
            let id, eligible, rodTargets;
            if (rodBirths) {
              const stances = new Map();
              for (const [index, { observer: next, region, ticks, species, origin, stance }] of rodBirths.entries()) {
                observer = next;
                for (let tick = 0; tick < ticks; tick++) session.advance(.1, [region]);
                const nextId = 'mob-50-' + (index + 1), actor = session.engine.get(nextId);
                const birth = readNativeStarterBirth(session, nextId);
                if (actor?.species.id !== species || JSON.stringify(actor.origin) !== JSON.stringify(origin) ||
                    (stance ? birth?.species !== species : birth !== null))
                  throw Error('Native birth differed at ' + nextId);
                if (stance) stances.set(nextId, stance);
              }
              eligible = [...stances.keys()];
              observer = rodRoute.wake;
              for (let tick = 0; tick < rodRoute.wakeTicks; tick++) session.advance(.1, []);
              rodTargets = eligible.map(targetId => {
                const actor = session.engine.get(targetId);
                if (!['active', 'idle'].includes(actor?.state)) throw Error('Original ecology did not wake ' + targetId);
                const [x, y, z] = actor.position;
                return { id: targetId, label: actor.species.displayName, position: actor.position, state: actor.state,
                  health: actor.health, aim: [x, y + actor.species.body.height * .58, z], stance: stances.get(targetId) };
              });
              id = eligible[0];
            } else {
              id = copied?.id ?? (natural ? letEcologySpawn(session)?.id : session.engine.spawn('glownewt', point));
              if (!id) throw Error('Original creature did not spawn');
              eligible = natural ? id : undefined;
            }
            if (cohort) {
              observer = [104.5, -59, 88.5];
              for (let tick = 0; tick < 26; tick++) session.advance(.1, [{ cx: 6, cz: 5, section: -4, feet: observer[1] }]);
              const second = session.engine.all().find(actor => actor.species.id === 'zombie' && readNativeStarterBirth(session, actor.id));
              if (!second || !readNativeStarterBirth(session, id)) throw Error('Both original ecological births are required');
              if ((await adopt(session, [id, id])).state !== 'starter-birth-unverified') throw Error('Duplicate cohort admitted');
              eligible = [id, second.id];
            }
            const adoption = await adopt(session, eligible);
            if (!adoption.ok) throw Error('Roster adoption refused: ' + JSON.stringify(adoption));
            window.latestRosterAdoption = adoption.receipt.request;
            if (session.save() || session.engine.spawn('glownewt', point) !== null) throw Error('Legacy writer was still active');
            let copyProof;
            if (copied) {
              const canonical = await readPrivateCreatureRoster({ indexedDB: databaseFactory, scope, seed, isCurrent: saves.isCurrent });
              if (canonical.roster !== copied.backup || worldStorage.getItem(key) !== copied.backup ||
                  worldStorage.getItem(key + '.backup') !== copied.backup ||
                  old.getItem(key) !== copied.primary || old.getItem(key + '.backup') !== copied.backup)
                throw Error('Copied roster adoption changed the original or recovered bytes');
              const digest = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))]
                .map(byte => byte.toString(16).padStart(2, '0')).join('');
              copyProof = { ordinaryPrimarySha256: await digest(copied.primary),
                ordinaryBackupSha256: await digest(copied.backup), canonicalSha256: await digest(canonical.roster),
                ordinaryWriterContentionRefused: true, damagedCopyRefused: true };
            } else {
              worldStorage.setItem(key, 'retired legacy primary sentinel');
              localStorage.setItem(key, 'ordinary creature primary sentinel');
            }
            const { starterBirth, starterBirths } = JSON.parse(adoption.receipt.outcome);
            return { id, point, revision: adoption.revision, starterBirth: starterBirth ?? starterBirths?.[0], starterBirths, rodTargets, copyProof };
          } finally { session.dispose(); }
        });
      },
      async rosterSidecars() {
        const { mobSaveKey } = await load('mobs/live-game.mjs');
        const key = mobSaveKey(seed);
        return { primary: worldStorage.getItem(key), backup: worldStorage.getItem(key + '.backup'),
          ordinary: copiedRoster ? old.getItem(key) : localStorage.getItem(key),
          ...(copiedRoster ? { ordinaryBackup: old.getItem(key + '.backup') } : {}) };
      },
      async canonicalDamage() {
        const { readPrivateCreatureRoster } = await load('age-of-integration/private-roster-adoption.mjs');
        const roster = await readPrivateCreatureRoster({ indexedDB: databaseFactory,
          scope: civFixtureReceiptScope(seed, generator), seed, isCurrent: () => true });
        if (!roster.ok) throw Error('Canonical damage history unavailable');
        return roster.combatOutcomes;
      },
      async combatState(id) {
        const scope = civFixtureReceiptScope(seed, generator);
        const { validPrivateCivilizationState } = await load('age-of-integration/private-roster-adoption.mjs');
        const owner = await openGameplayTransactions({ indexedDB: databaseFactory, scope,
          readContext: () => ({ ...scope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
          canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState, plan: () => null });
        try {
          const snapshot = await owner.snapshot();
          if (!snapshot.ok) throw Error('Canonical combat state unavailable');
          const { state, receipts } = JSON.parse(snapshot.raw);
          const { settlement, roster, attackPending, inventory, fishingCatch } = JSON.parse(state);
          const { engine } = JSON.parse(JSON.parse(roster).payload);
          const priorReceipts = new TextEncoder().encode(JSON.stringify(receipts.slice(0, 2)));
          const priorDigest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', priorReceipts))]
            .map(byte => byte.toString(16).padStart(2, '0')).join('');
          const craftReceipt = receipts.find(receipt => receipt.request.source === 'artifice:recipe:splitwood-slat');
          const pegReceipt = receipts.find(receipt => receipt.request.source === 'artifice:recipe:wooden-peg');
          const lureReceipt = receipts.find(receipt => receipt.request.source === 'artifice:recipe:fiber-lure');
          const rodReceipt = receipts.find(receipt => receipt.request.source === 'artifice:recipe:reed-fishing-rod');
          const fishingReceipt = receipts.find(receipt => receipt.request.source === 'harvest:fishing:oasis-perch');
          return { revision: snapshot.revision, settlement, attackPending, inventory,
            health: engine.entities.find(actor => actor.id === id)?.health ?? null,
            receipts: receipts.map(receipt => receipt.request.source),
            ...(inventory ? { lootReceipt: receipts.find(receipt => receipt.claim === 'loot:' + id) } : {}),
            ...(craftReceipt ? { craftReceipt } : {}),
            ...(pegReceipt ? { pegReceipt } : {}),
            ...(lureReceipt ? { lureReceipt } : {}),
            ...(rodReceipt ? { rodReceipt } : {}),
            ...(fishingReceipt ? { fishingReceipt, fishingCatch } : {}),
            priorDigest,
            clearStatuses: receipts.filter(receipt => receipt.request.source === 'mob:attack-clear')
              .map(receipt => JSON.parse(receipt.outcome).status) };
        } finally { owner.close(); }
      },
    };
  }, { scope, rows, unpackedFixtureRecord, identity, reference, roadWitness, retainRoadGround, serviceFixture, secondServiceFixture, extensionFixture, followupFixture,
    townServiceStages,
    townResidence, temperateVillageResidence, desertTownResidence, cityResidence, cityRoad, cityService, cityTheater, copiedRoster,
    economyPreset: redwashCitizen || templeCitizen || hillwoodScholar || redwashCommerceUi || cityGuardResponse || snowFocused || surveyedSnowInnkeeper,
    retainServicePlacement, destinationSeed, destinationGenerator: surveyedGeneratedVillage || surveyedGeneratedSnow || surveyedV55City || surveyedNativeTown || nativeHouse || naturalTownEvidencePath ?
      WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : identity.generator, civicRoadReceipt, currentAlphaCity,
    dunefluteResidence: Boolean(dunefluteResidencePath), dunefluteRoad, placementIdentities });
  const state = () => setup.evaluate(() => window.fixture.state());
  const openApp = async (route = app) => {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(route, { waitUntil: 'domcontentloaded', ...(surveyedTouch || surveyedV55City ? { timeout: 90000 } : {}) });
    return page;
  };
  async function expectHost(page, status) {
    if (!surveyedV55City) {
      await page.waitForFunction(status => document.querySelector('#scene').dataset.civHost === status, status, { timeout: 60000 });
      return;
    }
    try {
      await page.waitForFunction(status => document.querySelector('#scene').dataset.civHost === status, status, { timeout: 110000 });
    } catch (error) {
      const observed = await page.locator('#scene').getAttribute('data-civ-host', { timeout: 5000 });
      throw new Error('Expected Civilization host state ' + status + ', observed ' + observed, { cause: error });
    }
  }
  if (temperateJewelerArg) {
    const unstaged = await setup.evaluate(() => window.fixture.commitPrimary());
    assert.deepEqual(unstaged, { ok: false, state: 'unmatched-stage' });
  }
  let first, primaryReceipt;
  if (generatedRecovery || snowFocused || nativeCityVisuals || surveyedV55City || desertCityResident || desertCityCinnabarQuest) {
    const pending = await state();
    assert.ok(pending.witness && !pending.physicalRecovered);
    if (generatedRecovery) {
      assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()), { ok: false, state: 'unmatched-stage' });
      assert.deepEqual(await setup.evaluate(record => window.fixture.resumeGenerated(record), surveyedVillage.paved),
        { ok: false, state: 'unmatched-stage' });
      assert.deepEqual(await setup.evaluate(() => window.fixture.tryGeneratedWithUnknownBytes()),
        { result: { ok: false, state: 'unknown-bytes' }, preserved: true });
    }
    const resumed = await setup.evaluate(() => window.fixture.resumeGenerated());
    assert.ok(resumed.ok && !resumed.replayed, JSON.stringify(resumed));
    assert.ok((await state()).physicalRecovered);
    primaryReceipt = resumed.receipt;
  } else {
    first = await openApp();
    await expectHost(first, 'receipt-unverified');
    assert.equal(await first.evaluate(() => typeof window.__mythwroughtTest), 'undefined');
    const repaired = await state();
    assert.ok(repaired.witness && repaired.physicalRecovered);
    primaryReceipt = await setup.evaluate(() => window.fixture.commit());
  }
  assert.equal(primaryReceipt.revision, 1);
  let recordedPlacements;
  if (placementIdentities) {
    recordedPlacements = openVillagePlacementStage(record, identity).stage.plots;
    assert.deepEqual(JSON.parse(primaryReceipt.outcome), { reference, placements: recordedPlacements });
    if (surveyedVillage?.paved) {
      const forged = structuredClone(primaryReceipt);
      const forgedOutcome = JSON.parse(forged.outcome);
      forgedOutcome.placements[0].origin[0]++;
      forged.outcome = JSON.stringify(forgedOutcome);
      await assert.rejects(setup.evaluate(args => window.fixture.stageFollowing(...args), [surveyedVillage.paved, forged]),
        /receipt-unverified/);
      assert.equal((await state()).witness, true);
    }
  }
  if (temperateJewelerArg) {
    const exact = await setup.evaluate(() => window.fixture.commitPrimary());
    assert.deepEqual(exact, { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(await setup.evaluate(record => window.fixture.commitPrimary(record), serviceFixture.record),
      { ok: false, state: 'unmatched-stage' });
  }
  const roadResult = settlementRoad ? await setup.evaluate(() => window.fixture.stageRoad()) : null;
  if (settlementRoad) {
    const expectedRoad = naturalTownEvidence?.network?.roadCells ?? naturalTownEvidence?.replay.roadCells;
    assert.equal(roadResult.count, secondDistrict?.replay.roadCells ?? temperateVillageEvidence?.road.roadCells ?? expectedRoad ??
      (oasisVillage ? 58 : temperateTown ? 59 : 66));
    if (networkRoad) assert.equal(roadResult.digest, naturalTownEvidence.network.stageSha256);
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.roadRecovered()), true);
    assert.equal(await setup.evaluate(() => window.fixture.commitRoad()), 2);
  }
  const serviceResult = serviceFixture ? await setup.evaluate(() => window.fixture.stageService()) : null;
  if (serviceResult) {
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.serviceRecovered()), true);
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitService()), [1, 2, 3]);
  }
  const townEarlierReceipts = secondServiceFixture ? await setup.evaluate(() => window.fixture.readServiceReceipts()) : null;
  const secondServiceResult = secondServiceFixture ? await setup.evaluate(() => window.fixture.stageService(true)) : null;
  const redwashServiceResult = desertTownRedwash ? secondServiceResult ?? serviceResult : serviceResult;
  if (secondServiceResult) {
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.serviceRecovered()), true);
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitService()), [1, 2, 3, 4]);
  }
  const priorRoster = rosterBeforeExtension ? await setup.evaluate(() => window.fixture.adoptRoster(false)) : null;
  const firstExtension = extensionFixture ?
    await setup.evaluate(adopted => window.fixture.stageExtension({ adopted }), rosterBeforeExtension) : null;
  if (firstExtension) {
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.extensionRecovered()), true);
    await setup.evaluate(() => window.fixture.commitExtension());
  }
  let duneflutePaving;
  if (dunefluteRoad) {
    duneflutePaving = await setup.evaluate(() => window.fixture.stageRoad());
    assert.deepEqual(duneflutePaving, { digest: dunefluteRoadEvidence.stage.sha256,
      cell: dunefluteRoadEvidence.firstCell, count: dunefluteRoadEvidence.roadCells });
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.roadRecovered()), true);
    duneflutePaving.receipt = await setup.evaluate(() => window.fixture.commitRoad());
    assert.equal(duneflutePaving.receipt, 3);
  }
  const recoverFollowing = async (record, previous) => {
    assert.equal(await setup.evaluate(args => window.fixture.stageFollowing(...args), [record, previous]), 'journal-recoverable');
    const finalSnowStage = snowDistrictStreets?.records.at(-1) ?? rimeglass?.record ?? avalancheHospital?.record ?? snowHouseRoad;
    const finalNorthernStage = signedSnowStages.at(-1)?.record;
    if (snowFocused || (nativeCityVisuals || surveyedV55City || desertCityResident || desertCityCinnabarQuest) && record === surveyedVillage.paved ||
        finalSnowStage && record !== finalSnowStage || finalNorthernStage && record !== finalNorthernStage ||
        (duneclaspGates || schoolhouse || surveyedNaturalTemperateCity) && record === surveyedVillage.paved ||
        duneclaspTrade && record === duneclaspGates.record ||
        (seed42CityVisuals || nativeSchoolhousePath) && record === schoolhouse.record) {
      assert.deepEqual(await setup.evaluate(() => window.fixture.repairSecondary()),
        { ok: true, state: 'staged', repaired: true });
    } else {
      if (first) await first.reload({ waitUntil: 'domcontentloaded' });
      else first = await openApp();
      await expectHost(first, 'receipt-unverified');
    }
    assert.equal(await setup.evaluate(() => window.fixture.secondaryRecovered()), true);
  };
  if (winterglass) {
    assert.equal(winterglass.predecessor, record);
    assert.equal(winterglass.approach.length, winterglassEvidence.connection);
  }
  if (northglaze) assert.equal(northglaze.predecessor, winterglass.extension.record);
  const snowDistrictStages = [
    { name: 'winterglass', record: winterglass?.extension.record, digest: winterglassEvidence?.replay.stage.sha256 },
    { name: 'northglaze', record: northglaze?.extension.record, digest: northglazeEvidence?.replay.stage.sha256 },
    { name: 'road', record: snowHouseRoad, digest: snowHouseRoadEvidence?.stageSha256 },
    { name: 'hospital', record: avalancheHospital?.record, digest: avalancheHospitalEvidence?.replay.stage.sha256 },
    { name: 'rimeglass', record: rimeglass?.record, digest: rimeglassEvidence?.replay.stage.sha256 },
    ...(snowDistrictStreetProof?.streets.map(({ extension, stageSha256 }, index) => ({
      name: extension, record: snowDistrictStreets.records[index], digest: stageSha256,
    })) ?? []),
  ].filter(stage => stage.record);
  const snowDistrictReceipts = { primary: primaryReceipt };
  const retrySnowDistrict = [() => setup.evaluate(() => window.fixture.commitPrimary())];
  for (const step of snowDistrictStages) {
    assert.equal(createHash('sha256').update(step.record).digest('hex'), step.digest);
    const prior = Object.values(snowDistrictReceipts);
    await recoverFollowing(step.record, prior.at(-1));
    const road = step.name === 'road';
    const commit = () => setup.evaluate(({ road, record, predecessors }) =>
      window.fixture[road ? 'commitSecondaryRoad' : 'commitSecondaryExtension']({ record, predecessors }),
    { road, record: step.record, predecessors: prior.map(receipt => receipt.request) });
    const committed = await commit();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    assert.equal(committed.receipt.revision, prior.length + 1);
    const { stage } = openVillagePlacementStage(step.record, identity);
    const reference = villagePlacementReceiptReference(identity, step.digest, road ? 'road' : 'extension', stage.extension);
    const outcome = road ? reference : JSON.stringify({ reference, placements: stage.plots });
    assert.equal(committed.receipt.outcome, outcome);
    snowDistrictReceipts[step.name] = committed.receipt;
    retrySnowDistrict.push(commit);
  }
  const { winterglass: winterglassReceipt, northglaze: northglazeReceipt, road: snowHouseRoadReceipt,
    hospital: avalancheHospitalReceipt, rimeglass: rimeglassReceipt } = snowDistrictReceipts;
  async function verifySnowDistrictReceipts() {
    for (const [index, receipt] of Object.values(snowDistrictReceipts).entries()) {
      assert.deepEqual(await retrySnowDistrict[index](), { ok: true, replayed: true, receipt });
    }
  }
  let snowTavernReceipt;
  const commitSnowTavern = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args),
    { record: snowTavern.record, predecessors: [primaryReceipt.request] });
  if (snowTavern) {
    const { record } = snowTavern, { sha256 } = snowTavernEvidence.native.stage;
    assert.equal(createHash('sha256').update(record).digest('hex'), sha256);
    assert.deepEqual(snowCottage.route, snowTavernEvidence.route);
    await recoverFollowing(record, primaryReceipt);
    const committed = await commitSnowTavern();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    snowTavernReceipt = committed.receipt;
    assert.equal(snowTavernReceipt.revision, 2);
    const { stage } = openVillagePlacementStage(record, identity);
    const reference = villagePlacementReceiptReference(identity, sha256, 'extension', stage.extension);
    assert.deepEqual(JSON.parse(snowTavernReceipt.outcome), { reference, placements: stage.plots });
  }
  let snowRoadReceipt;
  const commitSnowRoad = () => setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
    { record: snowRoad, predecessors: [primaryReceipt.request, snowTavernReceipt.request] });
  if (snowRoadPath) {
    assert.equal(createHash('sha256').update(snowRoad).digest('hex'), snowRoadEvidence.stage.sha256);
    assert.deepEqual(snowCottage.route, snowRoadEvidence.witness.connection.route);
    await recoverFollowing(snowRoad, snowTavernReceipt);
    const committed = await commitSnowRoad();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    snowRoadReceipt = committed.receipt;
    assert.equal(snowRoadReceipt.revision, 3);
    assert.equal(snowRoadReceipt.outcome, villagePlacementReceiptReference(identity, snowRoadEvidence.stage.sha256, 'road'));
  }
  const snowExtensionReceipts = [];
  const commitSnowExtension = index => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
    record: snowExtensions[index].bundle.extension.record,
    predecessors: [primaryReceipt, snowTavernReceipt, snowRoadReceipt, ...snowExtensionReceipts.slice(0, index)].map(receipt => receipt.request),
  });
  for (const [index, { bundle, evidence }] of snowExtensions.entries()) {
    const { extension, predecessor, approach } = bundle, { sha256 } = evidence.replay.stage;
    assert.equal(predecessor, index === 0 ? snowRoad : snowExtensions[index - 1].bundle.extension.record);
    assert.equal(createHash('sha256').update(extension.record).digest('hex'), sha256);
    assert.deepEqual(approach, evidence.route);
    await recoverFollowing(extension.record, snowExtensionReceipts.at(-1) ?? snowRoadReceipt);
    const committed = await commitSnowExtension(index);
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    assert.equal(committed.receipt.revision, index + 4);
    const { stage } = openVillagePlacementStage(extension.record, identity);
    const reference = villagePlacementReceiptReference(identity, sha256, 'extension', stage.extension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: stage.plots });
    snowExtensionReceipts.push(committed.receipt);
  }
  const woodlandReceipts = [primaryReceipt];
  const commitWoodlandExtension = index => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
    record: woodland.extensions[index], predecessors: woodlandReceipts.slice(0, index + 1).map(receipt => receipt.request),
  });
  if (woodland) {
    const digests = [woodlandPredecessor.priorExtension, woodlandPredecessor.replay.stage.sha256, woodlandEvidence.replay.stage.sha256];
    assert.equal(woodland.extensions.length, digests.length);
    for (const [index, record] of woodland.extensions.entries()) {
      assert.equal(createHash('sha256').update(record).digest('hex'), digests[index]);
      await recoverFollowing(record, woodlandReceipts.at(-1));
      const committed = await commitWoodlandExtension(index);
      assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
      assert.equal(committed.receipt.revision, index + 2);
      const { stage } = openVillagePlacementStage(record, identity);
      const reference = villagePlacementReceiptReference(identity, digests[index], 'extension', stage.extension);
      assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: stage.plots });
      woodlandReceipts.push(committed.receipt);
    }
  }
  let surveyedRoadReceipt;
  if (surveyedVillage?.paved) {
    const { paved } = surveyedVillage;
    const { stageSha256 } = surveyedEvidence.materialized.paved;
    assert.equal(createHash('sha256').update(paved).digest('hex'), stageSha256);
    await recoverFollowing(paved, primaryReceipt);
    const road = await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: paved, predecessor: primaryReceipt.request });
    assert.equal(road.ok, true, JSON.stringify(road));
    assert.equal(road.replayed, false);
    assert.equal(road.receipt.revision, 2);
    assert.equal(road.receipt.outcome, villagePlacementReceiptReference(identity, stageSha256, 'road'));
    surveyedRoadReceipt = road.receipt;
  }
  const signedSnowReceipts = [], signedSnowRetries = [], signedSnowPlots = [...(recordedPlacements ?? [])];
  for (const { record, extension, building, stageSha256 } of signedSnowStages) {
    const expected = building?.native.stage.sha256 ?? stageSha256;
    assert.equal(createHash('sha256').update(record).digest('hex'), expected);
    const prior = [primaryReceipt, surveyedRoadReceipt, ...signedSnowReceipts];
    await recoverFollowing(record, prior.at(-1));
    const commit = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
      record, predecessors: prior.map(({ request }) => request),
    });
    const result = await commit();
    assert.ok(result.ok && !result.replayed, JSON.stringify(result));
    assert.equal(result.receipt.revision, prior.length + 1);
    if (building) {
      const { scope, id, sourceVersion, origin, turns } = building;
      assert.deepEqual(scope, identity);
      signedSnowPlots.push({ canonicalId: id, sourceVersion, origin, turns });
    }
    const reference = villagePlacementReceiptReference(identity, expected, 'extension', extension);
    assert.deepEqual(JSON.parse(result.receipt.outcome), { reference, placements: signedSnowPlots });
    signedSnowReceipts.push(result.receipt);
    signedSnowRetries.push(commit);
  }
  let schoolhouseReceipt;
  const commitSchoolhouse = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
    record: schoolhouse.record, predecessors: [primaryReceipt.request, surveyedRoadReceipt.request],
  });
  if (schoolhouse) {
    assert.deepEqual(schoolhouse.scope, identity);
    const digest = createHash('sha256').update(schoolhouse.record).digest('hex');
    assert.equal(digest, schoolhouseEvidence.replay.stage.sha256);
    await recoverFollowing(schoolhouse.record, surveyedRoadReceipt);
    const committed = await commitSchoolhouse();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    assert.equal(committed.receipt.revision, 3);
    const { stage } = openVillagePlacementStage(schoolhouse.record, identity);
    const reference = villagePlacementReceiptReference(identity, digest, 'extension', schoolhouseExtension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: [...recordedPlacements, {
      canonicalId: schoolhouseEvidence.id, sourceVersion: schoolhouseEvidence.sourceVersion,
      origin: schoolhouseEvidence.origin, turns: schoolhouseEvidence.turns,
    }] });
    assert.equal(stage.extension, schoolhouseExtension);
    schoolhouseReceipt = committed.receipt;
  }
  let duneclaspGatesReceipt;
  const commitDuneclaspGates = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
    record: duneclaspGates.record, predecessors: [primaryReceipt.request, surveyedRoadReceipt.request],
  });
  if (duneclaspGates) {
    assert.deepEqual(duneclaspGates.scope, identity);
    const digest = createHash('sha256').update(duneclaspGates.record).digest('hex');
    assert.equal(digest, duneclaspGatesEvidence.witness.sha256);
    await recoverFollowing(duneclaspGates.record, surveyedRoadReceipt);
    const committed = await commitDuneclaspGates();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    assert.equal(committed.receipt.revision, 3);
    const { stage } = openVillagePlacementStage(duneclaspGates.record, identity);
    const reference = villagePlacementReceiptReference(identity, digest, 'extension', stage.extension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: stage.plots });
    duneclaspGatesReceipt = committed.receipt;
  }
  let duneclaspTradeReceipt;
  const commitDuneclaspTrade = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args), {
    record: duneclaspTrade.record, predecessors: [primaryReceipt.request, surveyedRoadReceipt.request, duneclaspGatesReceipt.request],
  });
  if (duneclaspTrade) {
    assert.deepEqual(duneclaspTrade.scope, identity);
    const digest = createHash('sha256').update(duneclaspTrade.record).digest('hex');
    assert.equal(digest, duneclaspTradeEvidence.replay.stage.sha256);
    await recoverFollowing(duneclaspTrade.record, duneclaspGatesReceipt);
    const committed = await commitDuneclaspTrade();
    assert.ok(committed.ok && !committed.replayed, JSON.stringify(committed));
    assert.equal(committed.receipt.revision, 4);
    const { stage } = openVillagePlacementStage(duneclaspTrade.record, identity);
    const reference = villagePlacementReceiptReference(identity, digest, 'extension', stage.extension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: stage.plots });
    duneclaspTradeReceipt = committed.receipt;
  }
  let oasisBridgeReceipt;
  const commitOasisBridge = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args),
    { record: oasisBridge.witness, predecessors: [primaryReceipt.request, surveyedRoadReceipt.request] });
  if (oasisBridge) {
    assert.equal(oasisBridge.source, surveyedEvidence.materialized.paved.stageSha256);
    assert.deepEqual(oasisBridge.scope, identity);
    const digest = createHash('sha256').update(oasisBridge.witness).digest('hex');
    assert.equal(digest, oasisBridgeEvidence.bridgeStageSha256);
    await recoverFollowing(oasisBridge.witness, surveyedRoadReceipt);
    const committed = await commitOasisBridge();
    assert.equal(committed.ok, true, JSON.stringify(committed));
    assert.equal(committed.replayed, false);
    assert.equal(committed.receipt.revision, 3);
    const reference = villagePlacementReceiptReference(identity, digest, 'extension', oasisBridgeEvidence.bridgeExtension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: recordedPlacements });
    oasisBridgeReceipt = committed.receipt;
  }
  let priorTownHistory, forestReceipt, thirdReceipts;
  if (dualStage) {
    priorTownHistory = await setup.evaluate(() => window.fixture.townHistory());
    await recoverFollowing(dualStage, JSON.parse(priorTownHistory).receipts.at(-1));
    const committed = await setup.evaluate(record => window.fixture.commitPrimary(record), dualStage);
    assert.equal(committed.ok, true, JSON.stringify(committed));
    assert.equal(committed.replayed, false);
    forestReceipt = committed.receipt;
    assert.equal(forestReceipt.claim, dualEvidence.site.id);
    assert.equal(forestReceipt.revision, 1);
    const forestScope = villagePlacementStageScope(dualStage);
    const expectedReference = villagePlacementReceiptReference(forestScope, dualEvidence.placementSha256);
    assert.equal(forestReceipt.request.evidence, expectedReference);
    assert.equal(forestReceipt.outcome, expectedReference);
    assert.equal(await setup.evaluate(() => window.fixture.townHistory()), priorTownHistory);
  }
  if (thirdStage) {
    await recoverFollowing(thirdStage.placement, forestReceipt);
    const first = await setup.evaluate(record => window.fixture.commitPrimary(record), thirdStage.placement);
    assert.equal(first.ok, true, JSON.stringify(first));
    assert.equal(first.replayed, false);
    assert.equal(first.receipt.claim, thirdEvidence.site);
    assert.equal(first.receipt.revision, 1);
    const thirdScope = villagePlacementStageScope(thirdStage.placement);
    assert.equal(first.receipt.outcome, villagePlacementReceiptReference(thirdScope, thirdEvidence.stageHashes.placement));
    await recoverFollowing(thirdStage.paved, first.receipt);
    const commitRoad = predecessor => setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: thirdStage.paved, predecessor });
    assert.deepEqual(await commitRoad(forestReceipt.request), { ok: false, state: 'missing-predecessor' });
    const road = await commitRoad(first.receipt.request);
    assert.equal(road.ok, true, JSON.stringify(road));
    assert.equal(road.replayed, false);
    assert.equal(road.receipt.revision, 2);
    assert.equal(road.receipt.outcome, villagePlacementReceiptReference(thirdScope, thirdEvidence.stageHashes.paved, 'road'));
    thirdReceipts = [first.receipt, road.receipt];
    if (secondaryCivicServices) {
      for (const name of ['service', 'secondService']) {
        const { record } = thirdStage[name];
        await recoverFollowing(record, thirdReceipts.at(-1));
        const commit = predecessors => setup.evaluate(args => window.fixture.commitSecondaryService(args),
          { record, predecessors });
        if (name === 'service') {
          assert.deepEqual(await commit([first.receipt.request]), { ok: false, state: 'missing-predecessor' });
        }
        const committed = await commit(thirdReceipts.map(receipt => receipt.request));
        assert.equal(committed.ok, true, JSON.stringify(committed));
        assert.equal(committed.replayed, false);
        assert.equal(committed.receipt.revision, thirdReceipts.length + 1);
        const { stage } = openVillagePlacementStage(record, thirdScope);
        const evidence = villagePlacementReceiptReference(thirdScope, thirdEvidence.stageHashes[name], 'service', stage.service);
        assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference: evidence, placement: stage.plots.at(-1) });
        thirdReceipts.push(committed.receipt);
      }
    }
    for (const { record, proof } of thirdResidences) {
      await recoverFollowing(record, thirdReceipts.at(-1));
      const committed = await setup.evaluate(args => window.fixture.commitSecondaryExtension(args),
        { record, predecessors: thirdReceipts.map(receipt => receipt.request) });
      assert.equal(committed.ok, true, JSON.stringify(committed));
      assert.equal(committed.replayed, false);
      assert.equal(committed.receipt.revision, thirdReceipts.length + 1);
      const { stage } = openVillagePlacementStage(record, thirdScope);
      const evidence = villagePlacementReceiptReference(thirdScope, proof.replay.stage.sha256, 'extension', stage.extension);
      assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference: evidence, placements: stage.plots });
      assert.equal(stage.plots.at(-1).canonicalId, proof.canonicalId);
      thirdReceipts.push(committed.receipt);
    }
  }
  let street;
  if (cityRoad) {
    street = await setup.evaluate(() => window.fixture.stageRoad());
    assert.deepEqual(street, { digest: cityRoadEvidence.stage.sha256, cell: cityRoadEvidence.firstCell, count: cityRoadEvidence.roadCells });
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.roadRecovered()), true);
    street.receipt = await setup.evaluate(() => window.fixture.commitRoad());
    assert.equal(street.receipt, 3);
  }
  const firstCityService = cityService ? await setup.evaluate(() => window.fixture.stageExtension({ afterStreet: true })) : null;
  if (firstCityService) {
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.extensionRecovered()), true);
    await setup.evaluate(() => window.fixture.commitExtension());
  }
  const additionalExtension = followupFixture ? await setup.evaluate(() => window.fixture.stageExtension({ followup: true })) : null;
  if (additionalExtension) {
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.extensionRecovered()), true);
    await setup.evaluate(() => window.fixture.commitExtension());
  }
  let willowchoirPredecessors, willowchoirStreetReceipt;
  const commitWillowchoirStreet = () => setup.evaluate(args => window.fixture.commitSecondaryExtension(args),
    { record: willowchoirStreet.witness, predecessors: willowchoirPredecessors.map(receipt => receipt.request) });
  if (willowchoirStreet) {
    const digest = createHash('sha256').update(willowchoirStreet.witness).digest('hex');
    assert.equal(willowchoirStreet.sourceSha256, additionalExtension.digest);
    assert.equal(digest, willowchoirStreetEvidence.stageSha256);
    assert.deepEqual(willowchoirStreet.scope, identity);
    willowchoirPredecessors = await setup.evaluate(async () => {
      const { request, history, openOwner } = window.extension;
      const owner = await openOwner(() => null);
      try {
        const results = await Promise.all([...history, request].map(entry => owner.recover(entry)));
        if (results.some(row => !row.ok || !row.replayed)) throw Error('Original city receipt history is unavailable');
        return results.map(row => row.receipt);
      } finally { owner.close(); }
    });
    assert.deepEqual(willowchoirPredecessors.map(receipt => receipt.revision), [1, 2, 3, 4, 5]);
    await recoverFollowing(willowchoirStreet.witness, willowchoirPredecessors.at(-1));
    const committed = await commitWillowchoirStreet();
    assert.equal(committed.ok, true, JSON.stringify(committed));
    assert.equal(committed.replayed, false);
    assert.equal(committed.receipt.revision, 6);
    const { stage } = openVillagePlacementStage(willowchoirStreet.witness, identity);
    const reference = villagePlacementReceiptReference(identity, digest, 'extension', stage.extension);
    assert.deepEqual(JSON.parse(committed.receipt.outcome), { reference, placements: stage.plots });
    willowchoirStreetReceipt = committed.receipt;
  }
  const townServiceResults = [];
  for (const [index] of townServiceStages.entries()) {
    townServiceResults.push(await setup.evaluate(townServiceIndex => window.fixture.stageExtension({ townServiceIndex }), index));
    await first.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(first, 'receipt-unverified');
    assert.equal(await setup.evaluate(() => window.fixture.extensionRecovered()), true);
    await setup.evaluate(() => window.fixture.commitExtension());
  }
  const extensionResult = cityTheater ? firstExtension : additionalExtension ?? firstExtension;
  const adoption = canonical ? await setup.evaluate(({ natural, starterCohort, fiberLure, rodRoute }) =>
    window.fixture.adoptRoster(natural, starterCohort, fiberLure, rodRoute),
  { natural, starterCohort, fiberLure, rodRoute: reedRod ? rodRoute : null }) : null;
  if (first) await first.reload({ waitUntil: 'domcontentloaded' });
  else first = await openApp();
  await expectHost(first, 'active');
  assert.equal(await first.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), seed);
  assert.equal((await state()).witness, false);

  async function armInterruptedWrite(page, source) {
    // Abort one actual strict write transaction by failing its native put.
    // The fixture itself never edits or repairs the gameplay aggregate.
    await page.evaluate(source => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, ...args) {
        if (this.name === 'profiles' && typeof value === 'string' && JSON.parse(value)?.receipts?.at(-1)?.request?.source === source) {
          window.interruptedCombatSource = source;
          IDBObjectStore.prototype.put = put;
          throw new DOMException('Injected strict transaction interruption', 'AbortError');
        }
        return put.call(this, value, ...args);
      };
    }, source);
  }

  async function walkToCounter(page, serviceInfo, point, sourceVersion) {
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.redwashAccess()), null);
    await page.evaluate(({ counterApproach, counterLane, point }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...counterApproach, { offsetZ: counterLane - Math.floor(counterLane) });
      game.aimAtStagedPoint(point[0] + .5, point[1] + 1.55, counterLane);
    }, { ...serviceInfo, point });
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.redwashAccess()), null);
    await page.keyboard.down('w');
    try {
      const access = await page.waitForFunction(() => window.__mythwroughtTest.redwashAccess(), undefined, { timeout: 20000 });
      const result = await access.jsonValue();
      assert.deepEqual(result.point, point);
      assert.equal(result.sourceVersion, sourceVersion);
      assert.equal(result.canonicalId, serviceInfo.service);
      return result;
    } catch (error) {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw Error('Redwash native counter walk ended at ' + JSON.stringify(pose), { cause: error });
    } finally { await page.keyboard.up('w'); }
  }

  async function holdSurveyedForward(page) {
    if (!surveyedTouch) {
      await page.keyboard.down('w');
      return () => page.keyboard.up('w');
    }
    await page.bringToFront();
    const pad = await page.locator('#movePad').boundingBox();
    assert.ok(pad, 'The stock movement pad must be visible');
    const connection = await context.newCDPSession(page);
    const finger = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
    const release = async () => {
      try { await connection.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      finally { await connection.detach(); }
    };
    try {
      await connection.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
      await connection.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: finger.y - 37 }] });
      return release;
    } catch (error) {
      await release().catch(() => {});
      throw error;
    }
  }

  function entranceWitness({ at, facing }, [x, feet, z]) {
    const cross = facing === 'east' || facing === 'west' ? 2 : 0;
    return { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] };
  }

  async function enterService(page, { at, cross, lane, approach }, arrival, { openPortal = false, timeout = 20000, arrivalPlane } = {}) {
    const threshold = await page.evaluate(cell => window.__mythwroughtTest.block(...cell), at);
    if (openPortal) assert.equal(threshold, BLOCK.AIR);
    else assert.ok(threshold);
    const axis = cross === 2 ? 0 : 2;
    const direction = Math.sign(at[axis] - approach[axis]);
    await page.evaluate(({ at, cross, lane, approach, axis, direction }) => {
      const game = window.__mythwroughtTest, aim = [at[0] + .5, at[1] + 1.55, at[2] + .5];
      aim[cross] = lane;
      aim[axis] += direction;
      const offset = lane - Math.floor(lane);
      game.teleportCave(...approach, cross === 2 ? { offsetZ: offset } : { offsetX: offset });
      game.aimAtStagedPoint(...aim);
    }, { at, cross, lane, approach, axis, direction });
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    const releaseForward = await holdSurveyedForward(page);
    try {
      await page.waitForFunction(({ at, axis, direction, arrival, arrivalPlane }) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        if (!pose.onGround) return false;
        if (arrivalPlane !== undefined) return (pose[axis === 0 ? 'x' : 'z'] - arrivalPlane) * direction >= 0;
        if (arrival) return Math.floor(pose.x) === arrival[0] && Math.floor(pose.z) === arrival[2] &&
          Math.abs(pose.feet - arrival[1]) < .025;
        return (pose[axis === 0 ? 'x' : 'z'] - at[axis] - Number(direction > 0)) * direction >= 0;
      }, { at, axis, direction, arrival, arrivalPlane }, { timeout });
    } catch (error) {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw Error('Service approach did not reach the door from the native control: ' + JSON.stringify(pose), { cause: error });
    } finally { await releaseForward(); }
  }

  async function verifyHillwoodDoor(page, lower) {
    const [x, y, z] = lower, upper = [x, y + 1, z];
    const leaves = [lower, upper].map(cell => cell.join(','));
    const read = () => setup.evaluate(() => window.fixture.readPhysicalWorld());
    const before = await read();
    assert.equal(before.pack2.cells.filter(cell => leaves.includes(cell.slice(0, 3).join(',')) && cell[4].open).length, 2);
    const receipts = await setup.evaluate(() => window.fixture.cityExtensionOutcomes());

    async function toggle(active, target, aimX, offsetX, label) {
      await active.bringToFront();
      await active.locator('#menu').tap();
      await active.locator('#advancedMenu summary').tap();
      await active.locator('#pack2Materials [data-block="67"]').tap();
      await active.locator('#closeHelp').tap();
      await active.evaluate(({ x, y, z, aimX, offsetX, target }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(x, y, z - 1, { offsetX });
        game.aimAtStagedPoint(x + aimX, target[1] + .55, z + .5);
      }, { x, y, z, aimX, offsetX, target });
      await active.waitForFunction(cell => !document.hidden && window.__mythwroughtTest.m5ObservedPose().onGround &&
        document.querySelector('#scene').dataset.targetBlock === cell, target.join(','), { timeout: 15000 });
      await active.locator('#place').tap();
      await active.waitForFunction(label => {
        const status = document.querySelector('#status').textContent;
        return status.startsWith(label + ' ') && status.endsWith(' · saved');
      }, label, { timeout: 20000 });
    }

    await toggle(page, lower, .15, .35, 'Closed');
    const closed = await read();
    assert.deepEqual(closed, { ...before, pack2: { ...before.pack2, cells: before.pack2.cells.map(cell =>
      leaves.includes(cell.slice(0, 3).join(',')) ? [...cell.slice(0, 4), { ...cell[4], open: false }] : cell) } });
    await page.close();
    const finalizedRetry = finalizedHillwoodRetry ?
      await setup.evaluate(() => window.fixture.retryFinalizedHillwood()) : null;
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await read(), closed);
    await toggle(reopened, upper, .5, .5, 'Opened');
    assert.deepEqual(await read(), before);
    assert.deepEqual(await setup.evaluate(() => window.fixture.cityExtensionOutcomes()), receipts);
    return { reopened, evidence: { lower, upper, stockTouch: true, closedBothLeaves: true,
      reopenedBothFromUpperLeaf: true, exactColdSave: true, exactCohortReceipt: true,
      ...(finalizedRetry ? { finalizedRetry } : {}) } };
  }

  async function verifySunshaleWorkday(page, workday) {
    const { sunshaleAttendantCourse } = await import('../src/civilization/sunshale-citizen.mjs');
    return verifyCourtWorkday(page, {
      course: workday?.course ?? sunshaleAttendantCourse,
      id: workday?.markerId ?? 'sunshale-court', label: 'Sunshale Court of the Five Lamps',
      probe: 'sunshaleAttendant', restIntent: 'attend-lamp-court',
      citizenId: workday?.citizenId ?? 'citizen:sunshale:19:attendant', placementRevision: workday?.placementRevision ?? 8,
    });
  }

  async function discoverGroundedLandmark(page, { id, label, point: [x, y, z] }, before) {
    const marker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
    assert.deepEqual(await readCivicLandmark(page, id), []);
    await page.bringToFront();
    await page.evaluate(({ before, x, y, z }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...before);
      game.aimAtStagedPoint(x + .5, y + 1.55, z + .5);
    }, { before, x, y, z });
    assert.deepEqual(await readCivicLandmark(page, id), []);
    await page.keyboard.down('w');
    try {
      assert.deepEqual(await readCivicLandmark(page, id, true), [marker]);
    } catch (error) {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw Error('Stock movement did not discover ' + id + ' at ' + JSON.stringify(pose), { cause: error });
    } finally { await page.keyboard.up('w'); }
    await showCivicLandmark(page, id, label);
    return marker;
  }

  async function verifyCourtWorkday(page, { course, id, label, probe, restIntent, citizenId, placementRevision, faceFromCourt }) {
    const standing = course.at(-1).map(Math.floor);
    const view = faceFromCourt ? course.at(-4).map(Math.floor) : standing;
    const approach = active => active.evaluate(({ view, target, face }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...view);
      if (face) game.aimAtStagedPoint(target[0], target[1] + 1, target[2]);
    }, { view, target: course.at(-1), face: faceFromCourt });
    const marker = await discoverGroundedLandmark(page, { id, label, point: standing }, course.at(-2).map(Math.floor));
    if (faceFromCourt) {
      assert.ok(await page.evaluate(name => window.__mythwroughtTest[name]?.() ?? null, probe), 'Expected a registered market worker');
      await approach(page);
    }
    let serving;
    try {
      serving = await page.waitForFunction(({ probe, restIntent }) => {
        const game = window.__mythwroughtTest, attendant = game[probe]?.();
        if (attendant?.intent !== restIntent || !attendant.actor?.grounded) return null;
        const vision = game.mobAcceptanceSnapshot(attendant.actor.id);
        return vision.tracked && vision.drawn ? { attendant, glError: vision.glError, contextLost: vision.contextLost } : null;
      }, { probe, restIntent }, { timeout: faceFromCourt ? 110000 : 75000 }).then(handle => handle.jsonValue());
    } catch (error) {
      const observed = await page.evaluate(name => {
        const game = window.__mythwroughtTest, attendant = game[name]?.() ?? null;
        return { attendant, visual: game.mobAcceptanceSnapshot(attendant?.actor?.id), pose: game.m5ObservedPose() };
      }, probe);
      throw Error('Market workday witness ' + JSON.stringify(observed), { cause: error });
    }
    assert.equal(serving.attendant.id, citizenId);
    assert.equal(serving.attendant.placementRevision, placementRevision);
    assert.equal(serving.attendant.registrationRevision, 1);
    assert.equal(serving.glError, 0);
    assert.equal(serving.contextLost, false);

    const { reopened, saved, restored } = await reopenCitizenShift(page, probe, restIntent,
      async active => {
        assert.deepEqual(await readCivicLandmark(active, id), [marker]);
        await approach(active);
      });
    return { reopened, workday: { serving, saved, restored, exactColdShift: true,
      landmark: { marker, discoveredByWalkingIntoCourt: true, coldExact: true } } };
  }

  async function verifyTownIdentity(page, receipt) {
    const { readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } = await import('../src/civilization/cinnabar-citizen.mjs');
    const workday = readCinnabarWorkday(receipt);
    const town = readCinnabarTown(workday), market = readCinnabarMarket(workday);
    assert.ok(town);
    const townMarker = await discoverGroundedLandmark(page, town, workday.course[1].map(Math.floor));
    assert.deepEqual(await readCivicLandmark(page, market.id), []);
    const marketMarker = await discoverGroundedLandmark(page, market, workday.course.at(-2).map(Math.floor));
    await saveThroughMenu(page);
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await readCivicLandmark(reopened, town.id), [townMarker]);
    assert.deepEqual(await readCivicLandmark(reopened, market.id), [marketMarker]);
    const mapRecords = await reopened.evaluate(ids => ids.map(id => window.readCivLandmarkRecords(id)),
      [town.id, market.id]);
    assert.deepEqual(mapRecords, [
      { legacy: [], companion: [townMarker] },
      { legacy: [], companion: [marketMarker] },
    ]);
    await showCivicLandmark(reopened, town.id, town.label);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    return { reopened, identity: { town: townMarker, market: marketMarker, exactColdMarkers: true,
      rollbackCompatibleMapRecords: true, primaryReceiptRevision: receipt.revision } };
  }

  async function readCivicAdventureBytes(page, generation) {
    return page.evaluate(async ({ scope, seed, profileId, generation }) => {
      const { civFixtureStorage } = await import(scope + 'src/civilization/game-host-fixture.mjs');
      const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
      const { databaseFactory } = civFixtureStorage(localStorage, indexedDB);
      return new Promise((resolve, reject) => {
        const open = databaseFactory.open(GAMEPLAY_DB);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
          const request = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:' + seed, profileId, generation]));
          transaction.oncomplete = () => { db.close(); resolve(request.result); };
          transaction.onabort = () => { db.close(); reject(transaction.error); };
        };
      });
    }, { scope, seed, profileId: identity.generator, generation });
  }

  async function verifyCinnabarQuest(page, receipt) {
    const { readCinnabarMarket, readCinnabarWorkday } = await import('../src/civilization/cinnabar-citizen.mjs');
    const { readCinnabarQuestStart } = await import('../src/age-of-integration/private-cinnabar-quest.mjs');
    const workday = readCinnabarWorkday(receipt);
    assert.ok(workday);
    if (surveyedNativeTown || surveyedV55City) {
      assert.equal(readCinnabarWorkday({ ...receipt, claim: receipt.claim + ':foreign' }), null);
      assert.equal(readCinnabarWorkday({ ...receipt, revision: receipt.revision + 1 }), null);
      const outcome = JSON.parse(receipt.outcome);
      const placements = outcome.placements.map(plot => plot.canonicalId === workday.plot.canonicalId ?
        { ...plot, sourceVersion: '0'.repeat(64) } : plot);
      assert.equal(readCinnabarWorkday({ ...receipt, outcome: JSON.stringify({ ...outcome, placements }) }), null);
    }
    const start = readCinnabarQuestStart(workday), market = readCinnabarMarket(workday);
    assert.ok(start);
    const { landmark: arrival, id: cinnabarQuestId, name: cinnabarQuestName } = start;
    const begin = active => active.getByRole('button', { name: cinnabarQuestName, exact: true });
    const journal = active => active.getByRole('region', { name: 'Adventure journal' });
    const openJournal = active => active.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
    const read = active => readCivicAdventureBytes(active, 'civ-adventure:' + arrival.id);
    const objective = 'Follow the arrival arcade to the low red court of Cinnabar Split Yard Exchange.';
    assert.equal(await begin(page).isVisible(), false);
    const arrivalMarker = await discoverGroundedLandmark(page, arrival, workday.course[1].map(Math.floor));
    await begin(page).tap();
    await page.getByRole('button', { name: 'Adventure Journal', exact: true }).waitFor();
    const accepted = JSON.parse(await read(page));
    assert.equal(accepted.revision, 1);
    assert.equal(accepted.receipts[0].claim, cinnabarQuestId);
    assert.deepEqual(JSON.parse(accepted.receipts[0].request.evidence).point, arrival.point);
    await openJournal(page);
    await journal(page).getByText(objective + ' — 0/1', { exact: true }).waitFor();
    await journal(page).getByRole('button', { name: 'Track quest', exact: true }).tap();
    assert.equal(await page.locator('#navLandmarkList').inputValue(), arrival.id);
    await page.locator('#closeExploration').tap();
    assert.deepEqual(await readCivicLandmark(page, market.id), []);
    const marketMarker = await discoverGroundedLandmark(page, market, workday.course.at(-2).map(Math.floor));
    await page.waitForFunction(() => document.querySelector('#status').textContent ===
      'Cinnabar market recorded in the Adventure Journal');
    await openJournal(page);
    const complete = page.getByRole('button', { name: 'Complete ' + cinnabarQuestName, exact: true });
    await journal(page).getByText(objective + ' — 1/1', { exact: true }).waitFor();
    await journal(page).getByRole('button', { name: 'Track quest', exact: true }).tap();
    assert.equal(await page.locator('#navLandmarkList').inputValue(), market.id);
    await page.locator('#closeExploration').tap();
    await openJournal(page);
    await complete.tap();
    await journal(page).getByRole('button', { name: 'Completed', exact: true }).tap();
    await journal(page).getByRole('heading', { name: cinnabarQuestName, exact: true }).waitFor();
    const raw = await read(page);
    const recorded = JSON.parse(raw);
    assert.equal(recorded.revision, 3);
    assert.deepEqual(recorded.receipts.map(row => row.claim), [cinnabarQuestId, market.id, cinnabarQuestId + ':complete']);
    assert.deepEqual(recorded.receipts[0], accepted.receipts[0]);
    assert.deepEqual(JSON.parse(recorded.receipts[1].outcome).point, market.point);
    await journal(page).getByRole('button', { name: 'Close', exact: true }).tap();
    await saveThroughMenu(page);
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    await openJournal(reopened);
    await journal(reopened).getByRole('button', { name: 'Completed', exact: true }).tap();
    await journal(reopened).getByText(objective + ' — 1/1', { exact: true }).waitFor();
    assert.equal(await read(reopened), raw);
    assert.deepEqual(await readCivicLandmark(reopened, arrival.id), [arrivalMarker]);
    assert.deepEqual(await readCivicLandmark(reopened, market.id), [marketMarker]);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    await journal(reopened).getByRole('button', { name: 'Close', exact: true }).tap();
    return { reopened, quest: { receipts: recorded.receipts,
      ...(start.arrivalField === 'townId' ? { townMarker: arrivalMarker } : { arrivalMarker }),
      marketMarker, trackUsesObservedPlaces: true,
      exactColdQuest: true, exactColdMap: true, originalPlacementReceipt: true } };
  }

  async function reopenCitizenShift(page, probe, intent, resume) {
    await page.locator('#menu').tap();
    const saved = await page.evaluate(name => window.__mythwroughtTest[name](), probe);
    assert.equal(saved.intent, intent);
    await page.locator('#advancedMenu summary').tap();
    await page.locator('#save').tap();
    assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    await resume(reopened);
    const restored = await reopened.waitForFunction(name => {
      const citizen = window.__mythwroughtTest[name]?.();
      return citizen?.restored && citizen.actor?.grounded ? citizen : null;
    }, probe, { timeout: 30000 }).then(handle => handle.jsonValue());
    assert.equal(restored.id, saved.id);
    assert.equal(restored.intent, saved.intent);
    assert.deepEqual(restored.actor.position, saved.actor.position);
    assert.equal(restored.registrationRevision, saved.registrationRevision);
    return { reopened, saved, restored };
  }

  async function verifyFrostmugWorkday(page, { landmark, course, citizenId, placementRevision }) {
    const { id, label, point } = landmark;
    const marker = { id, label, kind: 'institution', x: point[0] + .5, y: point[1], z: point[2] + .5 };
    assert.equal(await page.evaluate(() => Boolean(window.__mythwroughtTest.frostmugInnkeeper)), true, 'Frostmug owner was registered');
    assert.deepEqual(await readCivicLandmark(page, id, true), [marker]);
    await showCivicLandmark(page, id, label);
    const counter = course.at(-1), intent = 'serve-at-counter';
    const viewCounter = active => active.evaluate(([x, y, z]) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), y, Math.floor(z) + 2);
      game.aimAtStagedPoint(x, y + 1, z);
    }, counter);
    await viewCounter(page);
    const observe = () => page.evaluate(() => {
      const game = window.__mythwroughtTest, staff = game.frostmugInnkeeper?.();
      const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(staff?.actor?.id);
      return { staff, tracked: Boolean(tracked), drawn, glError, contextLost };
    });
    let serving = await observe();
    const deadline = performance.now() + 60000;
    while (!(serving.staff?.intent === intent && serving.staff.actor?.grounded && serving.tracked && serving.drawn) &&
        performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 250));
      serving = await observe();
    }
    assert.equal(serving.staff?.intent, intent, JSON.stringify(serving));
    assert.ok(serving.staff.actor?.grounded && serving.tracked && serving.drawn, JSON.stringify(serving));
    assert.equal(serving.staff.id, citizenId);
    assert.equal(serving.staff.placementRevision, placementRevision);
    assert.equal(serving.staff.registrationRevision, 1);
    assert.ok(serving.staff.actor.position.every((value, axis) => Math.abs(value - counter[axis]) < .13));
    assert.equal(serving.glError, 0);
    assert.equal(serving.contextLost, false);
    const shift = await reopenCitizenShift(page, 'frostmugInnkeeper', intent, viewCounter);
    assert.deepEqual(await readCivicLandmark(shift.reopened, id), [marker]);
    return { reopened: shift.reopened,
      innkeeper: { marker, counter, saved: shift.saved, restored: shift.restored, exactColdShiftAndMarker: true } };
  }

  async function verifyDunefluteWorkday(page) {
    const { dunefluteWorkdayCourse } = await import('../src/civilization/duneflute-citizen.mjs');
    const counter = dunefluteWorkdayCourse.at(-1);
    const viewCounter = active => active.evaluate(([x, y, z]) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), y, Math.floor(z) + 2);
      game.aimAtStagedPoint(x, y + 1, z);
    }, counter);
    await viewCounter(page);
    const serving = await page.waitForFunction(() => {
      const game = window.__mythwroughtTest, innkeeper = game.dunefluteInnkeeper?.();
      if (innkeeper?.intent !== 'staff-ledger' || !innkeeper.actor?.grounded) return null;
      const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(innkeeper.actor.id);
      return tracked && drawn ? { innkeeper, glError, contextLost } : null;
    }, undefined, { timeout: 75000 }).then(handle => handle.jsonValue());
    assert.equal(serving.innkeeper.id, 'citizen:duneflute:180:innkeeper');
    assert.equal(serving.innkeeper.placementRevision, 2);
    assert.equal(serving.innkeeper.registrationRevision, 1);
    assert.ok(serving.innkeeper.actor.position.every((value, axis) => Math.abs(value - counter[axis]) < .13));
    assert.equal(serving.glError, 0);
    assert.equal(serving.contextLost, false);
    const { reopened, saved, restored } = await reopenCitizenShift(page, 'dunefluteInnkeeper', 'staff-ledger', viewCounter);
    return { reopened, workday: { counter, serving, saved, restored, exactColdShift: true } };
  }

  async function civicRenderAtCurrentPose(page, timeout = 20000) {
    await page.waitForFunction(() => {
      const { loadedChunks, pendingChunks, skyDrawn } = document.querySelector('#scene').dataset;
      return Number(loadedChunks) >= 18 && pendingChunks === '0' && skyDrawn === 'true';
    }, undefined, { timeout }).catch(async error => {
      const state = await page.evaluate(() => ({ ...document.querySelector('#scene').dataset }));
      console.error('Civic render did not settle', JSON.stringify(state));
      throw error;
    });
    const render = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      const scene = document.querySelector('#scene');
      const { loadedChunks, upperGpuOwners, upperGpuBytes, manual14VisibleInstances, pack5GpuBytes } = scene.dataset;
      return { glError, contextLost, pose: game.m5ObservedPose(), owners: Number(loadedChunks),
        upperOwners: Number(upperGpuOwners), upperBytes: Number(upperGpuBytes),
        manual14Instances: Number(manual14VisibleInstances), pack5Bytes: Number(pack5GpuBytes) };
    });
    assert.equal(render.glError, 0);
    assert.equal(render.contextLost, false);
    assert.ok(render.pose.onGround && render.owners <= 25);
    assert.ok(render.upperOwners <= UPPER_GPU_OWNERS && render.upperBytes <= UPPER_RESIDENT_BYTES);
    assert.ok(render.pack5Bytes <= PACK5_GPU_RESIDENT_BYTES);
    return render;
  }

  async function captureTownService(page, fixture, service) {
    await page.evaluate(async () => {
      const game = window.__mythwroughtTest;
      game.setOrientation(game.m5ObservedPose().yaw, 0);
      await new Promise(ready => requestAnimationFrame(() => requestAnimationFrame(ready)));
    });
    const render = await civicRenderAtCurrentPose(page);
    assert.ok(render.manual14Instances > 0 && render.pack5Bytes > 0);
    const png = await page.screenshot();
    const file = service + '-native.png';
    await writeFile(resolve(desertTownVisuals, file), png, { flag: 'wx' });
    return { file, sha256: createHash('sha256').update(png).digest('hex'), viewport: page.viewportSize(),
      canonicalId: fixture.candidate.plan.canonicalId, sourceVersion: fixture.candidate.plan.sourceVersion, render };
  }

  async function captureSettlementEntrance(page, plan, anchor, from, directory) {
    await page.bringToFront();
    const [x, feet, z] = from;
    await page.evaluate(({ player, at }) => {
      const game = window.__mythwroughtTest;
      const [x, feet, z] = player;
      game.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      game.aimAtStagedPoint(at[0] + .5, at[1] + 3, at[2] + .5);
    }, { player: [x, feet, z], at: anchor.at });
    const render = await civicRenderAtCurrentPose(page,
      nativeCityVisuals || woodlandVisuals || mountainVisuals || brookmereVisuals || dunefluteVisuals ||
      generatedVillageVisuals || surveyedGeneratedSnow || nativeTownVisuals || nativeSchoolhouseVisuals ? 55000 : undefined);
    assert.ok(Math.abs(render.pose.x - x) < .03 && Math.abs(render.pose.z - z) < .03);
    const file = plan.canonicalId.split(':').slice(1).join('-') + '.png';
    const png = await page.screenshot();
    await writeFile(resolve(directory, file), png, { flag: 'wx' });
    return { file, sha256: createHash('sha256').update(png).digest('hex'), bytes: png.length,
      viewport: page.viewportSize(), ...plan, render };
  }

  async function enterTownHouses(page) {
    const entrances = [];
    for (const [index, { plan }] of roadWitness.buildings.entries()) {
      const { at, facing } = plan.entrances[0];
      const { exteriorWalk: { from: [x, feet, z] } } = naturalTownEvidence.replay.houses[index];
      const cross = facing === 'east' || facing === 'west' ? 2 : 0;
      await enterService(page, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
      entrances.push({ canonicalId: plan.canonicalId, at, facing });
    }
    return entrances;
  }

  async function verifyApproachSupports(page) {
    const supports = [];
    for (const { approachFill = [] } of roadWitness.buildings) {
      for (const { x, z, fromY, toYExclusive } of approachFill)
        for (let y = fromY; y < toYExclusive; y++) supports.push([x, y, z]);
    }
    assert.ok(supports.length > 0);
    assert.ok(await page.evaluate(({ cells, stone }) =>
      cells.every(cell => window.__mythwroughtTest.block(...cell) === stone), { cells: supports, stone: BLOCK.STONE }));
    return supports;
  }

  async function walkRoadStep(page, sample, timeout = 20000) {
    const start = sample?.from ?? roadWitness.connection.route[2];
    const next = sample?.to ?? roadWitness.connection.route[3];
    await page.evaluate(({ start, next }) => {
      window.__mythwroughtTest.teleportCave(...start);
      window.__mythwroughtTest.aimAt(...next);
    }, { start, next });
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    const releaseForward = await holdSurveyedForward(page);
    try {
      await page.waitForFunction(([x, , z]) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z;
      }, next, { timeout });
    } finally { await releaseForward(); }
    return { from: start, to: next };
  }

  async function verifyOasisBridge(page) {
    const { start, end, deck } = oasisBridgeEvidence;
    const center = surveyedEvidence.materialized.oasis.center;
    const readWater = active => active.evaluate(([cx, y, cz]) => {
      const water = [];
      for (let z = cz - 4; z <= cz + 4; z++) for (let x = cx - 4; x <= cx + 4; x++)
        if (window.__mythwroughtTest.block(x, y, z) === 76) water.push([x, y, z]);
      return water;
    }, center);
    const readDeck = active => active.evaluate(cells => cells.map(at => window.__mythwroughtTest.block(...at)), deck);
    const water = await readWater(page);
    assert.equal(water.length, oasisBridgeEvidence.checkedWaterSources);
    assert.ok((await readDeck(page)).every(id => id === BLOCK.WOOD));
    await page.bringToFront();
    await page.evaluate(at => window.__mythwroughtTest.teleportCave(...at), start);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    async function crossTo(point) {
      await page.evaluate(([x, feet, z]) =>
        window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5), point);
      await page.keyboard.down('w');
      try {
        return await page.waitForFunction(([x, feet, z]) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z &&
            Math.abs(pose.feet - feet) < .025 ? pose : null;
        }, point, { timeout: 20000 }).then(handle => handle.jsonValue());
      } finally { await page.keyboard.up('w'); }
    }
    const forward = await crossTo(end);
    const reverse = await crossTo(start);
    const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.equal(glError, 0);
    assert.equal(contextLost, false);
    const expected = await setup.evaluate(() => window.fixture.readNativeSave());
    await saveThroughMenu(page);
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const cold = await setup.evaluate(() => window.fixture.readNativeSave());
    assert.equal(cold.base[0], expected.base[0]);
    assert.deepEqual(cold.pack2, expected.pack2);
    assert.ok((await readDeck(reopened)).every(id => id === BLOCK.WOOD));
    assert.deepEqual(await readWater(reopened), water);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    return { reopened, bridge: { forward, reverse, deck, waterSources: water.length, glError, contextLost,
      receiptRevision: oasisBridgeReceipt.revision, exactColdTerrainAndPack2: true } };
  }

  async function readCivicLandmark(page, id, wait = false) {
    await page.evaluate(async ({ scope, seed }) => {
      if (window.readCivLandmark) return;
      const [{ civFixtureStorage }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }] = await Promise.all([
        import(scope + 'src/civilization/game-host-fixture.mjs'),
        import(scope + 'src/navigation00/navigation-observation-catalog.mjs'),
      ]);
      const { worldStorage } = civFixtureStorage(localStorage, indexedDB);
      window.readCivLandmarkRecords = id => {
        const marks = key => {
          const raw = worldStorage.getItem(key + seed);
          return raw ? JSON.parse(raw).marks.filter(mark => mark.id === id) : [];
        };
        return { companion: marks(NAVIGATION_LANDMARK_STORAGE_PREFIX),
          legacy: marks('mythwrought-navigation00-observations-v1-') };
      };
      window.readCivLandmark = id => {
        const { companion, legacy } = window.readCivLandmarkRecords(id);
        return companion.length ? companion : legacy;
      };
    }, { scope, seed });
    if (!wait) return page.evaluate(id => window.readCivLandmark(id), id);
    const observed = await page.waitForFunction(id => {
      const markers = window.readCivLandmark(id);
      return markers.length ? markers : null;
    }, id, { timeout: 12000 });
    return observed.jsonValue();
  }

  async function verifyWillowsettingWorkday(reopened, { point, exhibition, placementRevision }) {
    const id = 'willowsetting-jeweler', label = 'Willowsetting Cross Hall Jeweler';
    assert.deepEqual(await readCivicLandmark(reopened, id), []);
    await reopened.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + 1.55, z + .5), point);
    await reopened.keyboard.down('w');
    try {
      await reopened.waitForFunction(([x, y, z]) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z && Math.abs(pose.feet - y) < .025;
      }, point, { timeout: 20000 });
    } finally { await reopened.keyboard.up('w'); }
    const [x, y, z] = point;
    const marker = { id, kind: 'institution', x: x + .5, y, z: z + .5, label };
    assert.deepEqual(await readCivicLandmark(reopened, id, true), [marker]);
    await showCivicLandmark(reopened, id, label);
    await reopened.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, y + 1.55, z), exhibition);
    const working = await reopened.waitForFunction(() => {
      const game = window.__mythwroughtTest, jeweler = game.willowsettingCitizen?.();
      if (jeweler?.intent !== 'tend-exhibition' || !jeweler.actor?.grounded) return null;
      const visual = game.mobAcceptanceSnapshot(jeweler.actor.id);
      return visual.tracked && visual.drawn ? { ...jeweler, glError: visual.glError } : null;
    }, undefined, { timeout: 105000 }).then(handle => handle.jsonValue());
    assert.equal(working.id, 'citizen:willowsetting:' + seed + ':jeweler');
    assert.equal(working.registrationRevision, 1);
    assert.equal(working.placementRevision, placementRevision);
    assert.equal(working.glError, 0);
    assert.ok(working.actor.position.every((value, index) => Math.abs(value - exhibition[index]) < .13));
    await reopened.locator('#menu').click();
    const savedShift = await reopened.evaluate(() => window.__mythwroughtTest.willowsettingCitizen());
    await reopened.locator('#advancedMenu summary').click();
    await reopened.locator('#save').click();
    assert.equal(await reopened.locator('#status').textContent(), 'World edits verified and saved');
    await reopened.close();
    reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await readCivicLandmark(reopened, id), [marker]);
    await reopened.evaluate(point => window.__mythwroughtTest.teleportCave(...point), point);
    const restored = await reopened.waitForFunction(() => {
      const jeweler = window.__mythwroughtTest.willowsettingCitizen?.();
      return jeweler?.restored && jeweler.actor?.grounded ? jeweler : null;
    }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
    assert.equal(restored.id, savedShift.id);
    assert.equal(restored.intent, savedShift.intent);
    assert.deepEqual(restored.actor.position, savedShift.actor.position);
    return { reopened, landmark: { marker, discoveredAtOrdersGallery: true, coldExact: true },
      citizen: { working, restored, exactSavedShift: true } };
  }

  async function saveThroughMenu(page) {
    await page.bringToFront();
    await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    try {
      await page.locator('#save').tap({ timeout: surveyedEvidence?.originalCatalogRehearsal ? 65000 : undefined });
    } catch (error) {
      const lastText = selector => page.locator(selector).textContent({ timeout: 3000 }).catch(() => null);
      const [status, health] = await Promise.all([lastText('#status'), lastText('#saveHealth')]);
      console.error('Stock Save did not complete', JSON.stringify({ status, health }));
      throw error;
    }
    assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
    await page.locator('#closeHelp').tap();
  }

  async function mineNativeBlock(page, stance, target) {
    await page.evaluate(({ stance, target }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...stance);
      game.aimAt(...target);
    }, { stance, target });
    await page.bringToFront();
    const targetKey = target.join(',');
    await page.waitForFunction(key => !document.hidden && document.querySelector('#help').hidden &&
      document.querySelector('#explorationOverlay').hidden && window.__mythwroughtTest.m5ObservedPose().onGround &&
      document.querySelector('#scene').dataset.targetBlock === key, targetKey, { timeout: 20000 });
    try {
      await page.locator('#dig').tap();
      await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, target, { timeout: 12000 });
    } catch (error) {
      const observed = await page.evaluate(cell => ({
        block: window.__mythwroughtTest.block(...cell),
        status: document.querySelector('#status').textContent,
        mine: document.querySelector('#dig').getAttribute('aria-label'),
        visibility: document.visibilityState,
        disabled: document.querySelector('#dig').disabled,
        modal: !document.querySelector('#help').hidden || !document.querySelector('#explorationOverlay').hidden,
        graphicsLost: document.querySelector('#scene').getContext('webgl2')?.isContextLost(),
        target: document.querySelector('#scene').dataset.targetBlock,
        pose: window.__mythwroughtTest.m5ObservedPose(),
      }), target);
      throw Error('Native mine result ' + JSON.stringify({ ...observed, errors }), { cause: error });
    }
  }

  async function verifyRoadMining(page, receipts) {
    const [stance, [x, feet, z]] = roadWitness.connection.route.slice(2, 4);
    const target = [x, feet - 1, z];
    const targetKey = target.join(',');
    await saveThroughMenu(page);
    const before = await setup.evaluate(() => window.fixture.readPhysicalWorld());
    assert.equal(before.pack2.cells.find(cell => cell.slice(0, 3).join(',') === targetKey)?.[3], 71);
    await mineNativeBlock(page, stance, target);
    await saveThroughMenu(page);
    const after = await setup.evaluate(() => window.fixture.readPhysicalWorld());
    assert.deepEqual(after.base, before.base);
    assert.deepEqual(after.pack2, { ...before.pack2, cells: before.pack2.cells.filter(cell => cell.slice(0, 3).join(',') !== targetKey) });
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPhysicalWorld()), after);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readServiceReceipts()), receipts);
    assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), target), 0);
    return { reopened, mining: { target, untouchedPaving: networkRoad.length - 1, stockMine: true,
      exactColdPlayerEdit: true, exactColdSettlementReceipts: true } };
  }

  async function mineSignedSnowOwners(page) {
    const table = [5314, 11, 4334], tableStance = [5313, 11, 4335];
    const { from: streetStance, to: [x, feet, z] } = westernSnowStreetProof.streets[0].sample;
    const cobble = [x, feet - 1, z];
    const sameCell = (left, right) => right.every((value, axis) => left[axis] === value);
    const read = () => setup.evaluate(() => window.fixture.readNativeSave());
    const before = await read();
    const furnishing = JSON.parse(before.manual14[0]), pack2 = JSON.parse(before.pack2[0]);
    assert.equal(furnishing.entries.find(({ at }) => sameCell(at, table))?.numericId, 172);
    assert.equal(pack2.cells.find(cell => sameCell(cell, cobble))?.[3], 71);
    await mineNativeBlock(page, tableStance, table);
    await mineNativeBlock(page, streetStance, cobble);
    await saveThroughMenu(page);
    const changed = await read();
    assert.deepEqual(JSON.parse(changed.manual14[0]),
      { ...furnishing, entries: furnishing.entries.filter(({ at }) => !sameCell(at, table)) });
    assert.equal(changed.manual14[1], before.manual14[0]);
    assert.deepEqual(JSON.parse(changed.pack2[0]),
      { ...pack2, cells: pack2.cells.filter(cell => !sameCell(cell, cobble)) });
    assert.deepEqual(JSON.parse(changed.base[0]), JSON.parse(before.base[0]));
    for (const owner of ['profile', 'pack5', 'pack3']) assert.deepEqual(changed[owner], before[owner]);
    const remainingCobble = pack2.cells.filter(cell => cell[3] === 71 && !sameCell(cell, cobble)).map(cell => cell.slice(0, 3));
    assert.equal(remainingCobble.length, 671);
    return { changed, table, cobble, remainingCobble };
  }

  async function verifySurveyedDestruction(page, placementReceipt, roadReceipt) {
    const [wall, wallStance] = surveyedGeneratedVillage ? [[-503, 10, -1841], [-505, 8, -1842]] :
      [[2810, 14, 3467], [2812, 12, 3466]];
    const wallKey = wall.join(',');
    const { from: roadStance, to: [x, feet, z] } = surveyedEvidence.materialized.paved.sample;
    const cobble = [x, feet - 1, z], cobbleKey = cobble.join(',');
    const cellKey = cell => cell.slice(0, 3).join(',');
    await saveThroughMenu(page);
    const before = await setup.evaluate(() => window.fixture.readPhysicalWorld());
    assert.equal(before.base.edits.find(cell => cellKey(cell) === wallKey)?.[3], BLOCK.STONE);
    assert.equal(before.pack2.cells.find(cell => cellKey(cell) === cobbleKey)?.[3], 71);
    await mineNativeBlock(page, wallStance, wall);
    await mineNativeBlock(page, roadStance, cobble);
    await saveThroughMenu(page);

    const changed = await setup.evaluate(() => window.fixture.readNativeSave());
    const after = await setup.evaluate(() => window.fixture.readPhysicalWorld());
    assert.deepEqual(after.base, { ...before.base, edits: before.base.edits.filter(cell => cellKey(cell) !== wallKey) });
    assert.deepEqual(after.pack2, { ...before.pack2, cells: before.pack2.cells.filter(cell => cellKey(cell) !== cobbleKey) });
    await page.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary(undefined, false)),
      { ok: true, replayed: true, receipt: placementReceipt });
    assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: surveyedVillage.paved, predecessor: placementReceipt.request }), { ok: true, replayed: true, receipt: roadReceipt });
    assert.deepEqual(await setup.evaluate(() => window.fixture.readNativeSave()), changed);

    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const { stage } = openVillagePlacementStage(surveyedVillage.paved, identity);
    const intact = stage.road.map(({ at }) => at).filter(at => at.join(',') !== cobbleKey);
    assert.ok(await reopened.evaluate(({ wall, cobble, intact }) => {
      const { block } = window.__mythwroughtTest;
      return block(...wall) === 0 && block(...cobble) === 0 && intact.every(at => block(...at) === 71);
    }, { wall, cobble, intact }));
    assert.deepEqual(await setup.evaluate(() => window.fixture.readNativeSave()), changed);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    const cold = await state();
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    return { reopened, destruction: { wall, cobble, remainingPaving: intact.length, exactNativeSave: true,
      recoveredReceipts: [placementReceipt.revision, roadReceipt.revision] } };
  }

  async function showCivicLandmark(page, id, label) {
    await page.locator('#miniMapButton').tap();
    const list = page.locator('#navLandmarkList'), option = list.locator('option[value="' + id + '"]');
    await option.waitFor({ state: 'attached' });
    assert.equal(await option.textContent(), label);
    await list.selectOption(id);
    await page.waitForFunction(name => document.querySelector('#navMarkerStatus').textContent.startsWith(name + ' · '), label);
    await page.locator('#closeExploration').tap();
  }

  async function verifyRedwashStaff(page, point, generated) {
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.redwashCitizen?.()?.registrationRevision), 1);
    let counter;
    try {
      const observed = await page.waitForFunction(() => {
        const game = window.__mythwroughtTest;
        const citizen = game.redwashCitizen?.();
        if (citizen?.intent !== 'staff-counter' || !citizen.actor?.grounded) return null;
        const visual = game.mobAcceptanceSnapshot(citizen.actor.id);
        if (!visual.tracked || !visual.drawn) return null;
        return { ...citizen, awake: visual.counts.awake, actors: visual.drawn, glError: visual.glError,
          contextLost: visual.contextLost };
      }, undefined, { timeout: 105000 });
      counter = await observed.jsonValue();
    } catch (error) {
      const actual = await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        const citizen = game.redwashCitizen?.();
        return { citizen, visual: game.mobAcceptanceSnapshot(citizen?.actor?.id), pose: game.m5ObservedPose() };
      });
      throw Error('Redwash merchant did not staff the counter ' + JSON.stringify(actual), { cause: error });
    }
    const staff = [point[0] - 1.5, point[1], point[2] + .5];
    assert.equal(counter.id, generated?.id ?? 'citizen:redwash:' + seed + ':merchant');
    assert.equal(counter.registrationRevision, 1);
    assert.equal(counter.placementRevision, generated?.revision ?? (desertTownRedwash && secondServiceFixture ? 4 : 3));
    assert.ok(counter.actor.position.every((value, index) => Math.abs(value - staff[index]) < .13));
    assert.equal(counter.actor.state, 'idle');
    assert.ok(counter.awake >= 1 && counter.awake <= 8);
    assert.equal(counter.glError, 0);
    assert.equal(counter.contextLost, false);
    return { counter };
  }

  function redwashTouchTools(redwash) {
    const itemId = 'artifice:material:dry-twig';
    const terms = { merchantId: redwash.canonicalId, placementVersion: redwash.sourceVersion, itemId,
      currencyRef: 'fixture:currency', catalogRevision: 'fixture:catalog:1', valuationRevision: 'fixture:valuation:1',
      stockPolicyRevision: 'fixture:stock:1', stockCapacity: 10, stock: 8, playerFunds: 1000, merchantFunds: 1000,
      items: 2, baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000 };
    const entry = page => page.getByRole('button', { name: 'Trade at Redwash' });
    const panel = page => page.getByRole('region', { name: 'Commerce' });
    async function feedback(page, text) {
      await panel(page).locator('p[aria-live="polite"]').filter({ hasText: text }).waitFor({ timeout: 20000 });
    }
    async function review(page, side, units) {
      const row = panel(page).locator('article').filter({ hasText: side + ' 2 Dry Twigs' });
      await row.getByRole('button', { name: 'Review offer' }).tap();
      await feedback(page, units + ' fixture units — confirm to trade.');
    }
    async function read(page, tryRestock = false) {
      return page.evaluate(async ({ terms, tryRestock, trackSupply }) => {
        const owner = await window.__mythwroughtTest.openRedwashCommerce(terms);
        try {
          const decision = tryRestock ? await owner.restock() : null;
          const saved = await owner.read();
          if (!saved.ok) throw Error('Trade state unavailable');
          const log = await owner.receipts();
          if (!log.ok) throw Error('Trade history unavailable');
          return { revision: saved.revision, state: JSON.parse(saved.state),
            ...(trackSupply ? { decision, supply: log.receipts.filter(row => row.request.source === 'civ:commerce:restock') } : {}),
            actions: log.receipts.filter(row => row.request.source === 'civ:commerce:action').map(row => row.revision) };
        } finally { owner.close(); }
      }, { terms, tryRestock, trackSupply: redwashRestock || surveyedRedwashRestock });
    }
    return { itemId, entry, panel, feedback, review, read };
  }

  async function verifyVillageResidents(page) {
    const { desertVillageHomes } = await import('../assets/civilization/seed27206-v55-desert-village/residents.mjs');
    const ids = desertVillageHomes.map(({ id }) => id);
    const { id, route } = desertVillageHomes[0];
    const home = route.at(-1);
    const visit = target => target.evaluate(([x, feet, z]) => {
      window.__mythwroughtTest.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x),
        offsetZ: z - Math.floor(z) });
    }, route[0]);
    const read = target => target.evaluate(() => window.__mythwroughtTest.desertCityResidents?.() ?? []);
    await visit(page);
    const moving = await page.waitForFunction(({ id, home }) => {
      const citizen = window.__mythwroughtTest.desertCityResidents?.().find(row => row.id === id);
      const position = citizen?.actor?.position;
      return citizen?.actor?.grounded && citizen.intent === 'walk-to-home-door' &&
        Math.hypot(position[0] - home[0], position[2] - home[2]) > 1 ? citizen : null;
    }, { id, home }, { timeout: 55000 }).then(handle => handle.jsonValue());
    const registered = (await read(page)).map(({ id, registrationRevision, placementRevision }) =>
      ({ id, registrationRevision, placementRevision }));
    assert.deepEqual(registered.map(row => row.id).sort(), ids.toSorted());
    assert.ok(registered.every(row => row.registrationRevision === 1 && row.placementRevision === 1));
    const awake = await page.evaluate(() => window.__mythwroughtTest.mobStatus().counts.awake);
    assert.ok(awake > 0 && awake <= DEFAULT_ACTIVE_MOBS);

    const readSavedWorkday = () => setup.evaluate(id => window.fixture.readDesertResidentWorkday(id), id);
    if (surveyedUnloadedResidents) {
      const observed = target => target.waitForFunction(id => {
        const row = window.__mythwroughtTest.desertCityResidents?.().find(row => row.id === id);
        return row?.distant && !row.actor ? row : null;
      }, id, { timeout: 60000 }).then(handle => handle.jsonValue());
      await page.evaluate(([x, , z]) => window.__mythwroughtTest.teleport(Math.floor(x) + 224, Math.floor(z)), home);
      const left = await observed(page);
      const advanced = await page.waitForFunction(({ id, previous }) => {
        const row = window.__mythwroughtTest.desertCityResidents?.().find(row => row.id === id);
        const current = row?.distant?.position;
        return current && Math.hypot(current[0] - previous[0], current[2] - previous[2]) >= 1 ? row : null;
      }, { id, previous: left.distant.position }, { timeout: 60000 }).then(handle => handle.jsonValue());
      await page.locator('#menu').tap();
      const saved = await observed(page);
      await page.locator('#advancedMenu summary').tap();
      await page.locator('#save').tap({ timeout: 65000 });
      assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
      const bytes = await readSavedWorkday();
      assert.deepEqual(JSON.parse(JSON.parse(bytes).payload).movement.position, saved.distant.position);
      await page.close();
      const reopened = await openApp();
      await expectHost(reopened, 'active');
      const restoredDistant = await observed(reopened);
      assert.equal(restoredDistant.restored, true);
      assert.equal(await readSavedWorkday(), bytes);
      await visit(reopened);
      const returned = await reopened.waitForFunction(id => {
        const row = window.__mythwroughtTest.desertCityResidents?.().find(row => row.id === id);
        return row?.actor?.grounded && !row.distant ? row : null;
      }, id, { timeout: 60000 }).then(handle => handle.jsonValue());
      assert.equal(returned.registrationRevision, 1);
      assert.equal(returned.placementRevision, 1);
      assert.deepEqual((await read(reopened)).map(row => row.id).sort(), ids.toSorted());
      return { reopened, proof: { registered, awake, moving, left, advanced, saved, restoredDistant, returned, exactColdWorkday: true } };
    }
    await page.locator('#menu').tap();
    const saved = (await read(page)).find(row => row.id === id);
    assert.ok(saved?.actor?.grounded);
    await page.locator('#advancedMenu summary').tap();
    await page.locator('#save').tap({ timeout: 65000 });
    assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
    const savedWorkday = await readSavedWorkday();
    assert.deepEqual(JSON.parse(JSON.parse(savedWorkday).payload).movement.position, saved.actor.position);
    await page.close();

    const reopened = await openApp();
    await expectHost(reopened, 'active');
    await visit(reopened);
    const restored = await reopened.waitForFunction(id => {
      const row = window.__mythwroughtTest.desertCityResidents?.().find(row => row.id === id);
      return row?.restored && row.actor?.grounded ? row : null;
    }, id, { timeout: 40000 }).then(handle => handle.jsonValue());
    assert.equal(restored.registrationRevision, saved.registrationRevision);
    assert.equal(restored.placementRevision, saved.placementRevision);
    assert.ok(Math.hypot(...restored.actor.position.map((value, axis) => value - saved.actor.position[axis])) < 1.5);
    assert.equal(await readSavedWorkday(), savedWorkday);
    assert.deepEqual((await read(reopened)).map(row => row.id).sort(), ids.toSorted());
    return { reopened, proof: { registered, awake, moving, saved, restored, exactColdWorkday: true } };
  }

  async function verifyRedwashSupply(page, access, revisit, { sellAfterRestock = false } = {}) {
    const { itemId, entry, panel, feedback, review, read } = redwashTouchTools(access);
    await entry(page).tap();
    for (let index = 0; index < 2; index++) {
      await review(page, 'Buy', 240);
      await panel(page).getByRole('button', { name: 'Confirm trade' }).tap();
      await feedback(page, 'Trade confirmed.');
    }
    const before = await read(page, true);
    assert.deepEqual(before.actions, [2, 5]);
    assert.deepEqual(before.supply, []);
    assert.equal(before.decision.status, 'idle');
    assert.equal(before.state.economy.stock, 4);
    await panel(page).getByRole('button', { name: 'Close' }).tap();
    const completedWorkday = await page.waitForFunction(() => {
      const merchant = window.__mythwroughtTest.redwashCitizen();
      return merchant?.completedCycles === 1 ? merchant : null;
    }, undefined, { timeout: 105000 }).then(handle => handle.jsonValue());
    await entry(page).tap();
    await panel(page).waitFor();
    const supplied = await read(page);
    assert.equal(supplied.revision, 7);
    assert.deepEqual(supplied.state.economy, { ...before.state.economy, stock: 6, revision: 3, lastSupplyCycle: 1 });
    assert.deepEqual(supplied.state.inventory, before.state.inventory);
    assert.deepEqual(supplied.actions, before.actions);
    assert.equal(supplied.supply.length, 1);
    assert.deepEqual(JSON.parse(supplied.supply[0].outcome), { kind: 'adventure-merchant-restock',
      merchantId: access.canonicalId, itemId, cycle: 1, quantity: 2 });
    let expected = supplied, sale;
    if (sellAfterRestock) {
      await review(page, 'Sell', 160);
      await panel(page).getByRole('button', { name: 'Confirm trade' }).tap();
      await feedback(page, 'Trade confirmed.');
      expected = await read(page);
      assert.deepEqual(expected.actions, [2, 5, 9]);
      assert.equal(expected.revision, 10);
      assert.deepEqual(expected.supply, supplied.supply);
      assert.deepEqual(expected.state.economy, { wallet: 680, funds: 1320, stock: 8, revision: 4, lastSupplyCycle: 1 });
      assert.equal(expected.state.inventory.stock[itemId], 4);
      assert.equal(expected.state.adventure.pendingTrade, null);
      sale = { economy: expected.state.economy, actionReceipts: expected.actions, inventory: expected.state.inventory.stock };
    }
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const away = await read(reopened, true);
    assert.equal(away.decision.reason, 'out-of-reach');
    assert.deepEqual(away.state, expected.state);
    const counter = await revisit(reopened);
    assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.redwashCitizen().completedCycles), 1);
    await entry(reopened).tap();
    await panel(reopened).waitFor();
    assert.deepEqual(await read(reopened), expected);
    await panel(reopened).getByRole('button', { name: 'Close' }).tap();
    const commerce = { touchUi: true, itemId, actionReceipts: supplied.actions, beforeSupply: before.state.economy,
      economy: supplied.state.economy, supplyReceipt: supplied.supply[0], coldExact: true,
      repeatDenied: true, remoteRestockDenied: true, playerInventoryUnchanged: true, ...(sale ? { sale } : {}) };
    return { reopened, counter, completedWorkday, commerce };
  }

  async function verifyRedwashMap(page, point, { itemId, entry, panel, feedback, review, read }) {
    const label = 'Redwash Provision House';
    assert.deepEqual(await readCivicLandmark(page, 'redwash'), []);
    await entry(page).tap();
    await review(page, 'Buy', 240);
    assert.deepEqual(await readCivicLandmark(page, 'redwash'), []);
    await panel(page).getByRole('button', { name: 'Confirm trade' }).tap();
    await feedback(page, 'Trade confirmed.');
    const bought = await read(page);
    assert.equal(bought.revision, 3);
    assert.deepEqual(bought.actions, [2]);
    assert.deepEqual(bought.state.economy, { wallet: 760, funds: 1240, stock: 6, revision: 1 });
    assert.equal(bought.state.inventory.stock[itemId], 4);
    const [marker] = await readCivicLandmark(page, 'redwash', true);
    assert.deepEqual(marker, { id: 'redwash', kind: 'institution', x: point[0] + .5, y: point[1], z: point[2] + .5, label });
    await panel(page).getByRole('button', { name: 'Close' }).tap();
    await showCivicLandmark(page, 'redwash', label);
    await page.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    await showCivicLandmark(reopened, 'redwash', label);
    assert.deepEqual(await readCivicLandmark(reopened, 'redwash'), [marker]);
    assert.deepEqual(await read(reopened), bought);
    return { reopened, commerce: { touchUi: true, itemId, actionReceipts: bought.actions, finalRevision: bought.revision,
      marker, quoteDidNotReveal: true, exactColdLandmarkAndTrade: true } };
  }

  async function verifyTownGuard(page) {
    const nearby = [3563, 8, 414], station = [3569.5, 6.93017578125, 413.5];
    const viewRoad = active => active.evaluate(point => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...point);
      game.setOrientation(Math.PI / 2, 0);
    }, nearby);
    const atWatch = async (active, restored) => {
      const reply = await active.waitForFunction(expected => {
        const game = window.__mythwroughtTest, guard = game.townGuard?.();
        if (guard?.intent !== 'watch-east' || !guard.actor?.grounded || guard.restored !== expected) return null;
        const graphics = game.mobAcceptanceSnapshot(guard.actor.id);
        return graphics.tracked && graphics.drawn ? { ...guard, glError: graphics.glError, contextLost: graphics.contextLost } : null;
      }, restored, { timeout: 85000 });
      const guard = await reply.jsonValue();
      assert.equal(guard.id, 'citizen:town-street:180:guard');
      assert.equal(guard.registrationRevision, 1);
      assert.equal(guard.placementRevision, 2);
      assert.ok(guard.actor.position.every((value, axis) => Math.abs(value - station[axis]) < .13));
      assert.equal(guard.glError, 0);
      assert.equal(guard.contextLost, false);
      return guard;
    };
    await viewRoad(page);
    const patrol = await atWatch(page, false);
    await page.locator('#menu').tap();
    await page.locator('#advancedMenu summary').tap();
    await page.locator('#save').tap();
    assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
    await page.close();
    const active = await openApp();
    await expectHost(active, 'active');
    await viewRoad(active);
    const cold = await atWatch(active, true);
    assert.equal(cold.id, patrol.id);
    assert.deepEqual(cold.actor.position, patrol.actor.position);
    const hostile = await active.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleportCave(3568, 7, 413);
      game.setOrientation(Math.PI / 2, 0);
      return game.mobAcceptanceFixture('goblin', { freeze: false, preserveCitizens: true });
    });
    const alert = await active.waitForFunction(id => {
      const guard = window.__mythwroughtTest.townGuard?.();
      return guard?.intent === 'watch-threat' && guard.alert?.id === id ? guard.alert : null;
    }, hostile.entityId, { timeout: 20000 }).then(handle => handle.jsonValue());
    assert.equal(alert.species, 'goblin');
    assert.equal(alert.post, 'watch-east');
    await active.waitForFunction(() => document.querySelector('#status').textContent === 'Town guard spotted Goblin');
    return { page: active, guard: { patrol, historicalPost: cold, alert, coldPatrolExact: true } };
  }

  if (extensionResult && !cityResidence && !dunefluteResidencePath) {
    await first.close();
    let reopened = await openApp();
    await expectHost(reopened, 'active');
    if (priorRoster) {
      assert.equal(priorRoster.revision, 4);
      await reopened.waitForFunction(id => window.__mythwroughtTest.mobRoster().some(actor => actor.id === id), priorRoster.id);
      assert.equal((await setup.evaluate(() => window.fixture.rosterSidecars())).primary, 'retired legacy primary sentinel');
    }
    for (const door of extensionResult.doors)
      assert.ok(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), door));
    let oasisWalk;
    if (connectedGalleriesOasisBuildings) {
      const entrances = [];
      for (const [index, build] of extensionFixture.builds.entries()) {
        const plan = build.candidate?.plan ?? build.plan;
        const { exterior, exteriorWalk } = connectedGalleriesOasisBuildings[index];
        for (const [door, { at, facing }] of plan.entrances.entries()) {
          const [x, feet, z] = (exterior?.[door] ?? exteriorWalk).from;
          const cross = facing === 'east' || facing === 'west' ? 2 : 0;
          await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
          entrances.push(at);
        }
      }
      assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), roadResult.cell), 71);
      oasisWalk = { entrances, road: await walkRoadStep(reopened) };
    } else if (townResidence || temperateVillageResidence) {
      const arrivals = additionalExtension ? [firstExtension, additionalExtension] : [extensionResult];
      for (const { access: { from: [x, feet, z] }, doors: [at] } of arrivals) {
        const cross = Math.floor(x) === at[0] ? 0 : 2;
        await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
      }
    } else {
      await reopened.evaluate(({ access: { from }, doors: [door] }) => {
        const [x, feet, z] = from;
        window.__mythwroughtTest.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetZ: z - Math.floor(z) });
        window.__mythwroughtTest.aimAt(door[0], door[1], z - .5);
      }, extensionResult);
      await reopened.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
      await reopened.keyboard.down('w');
      try {
        await reopened.waitForFunction(([x]) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.x < x;
        }, extensionResult.doors[0], { timeout: 20000 });
      } finally { await reopened.keyboard.up('w'); }
    }
    let redwash, commerce, citizen;
    let jewelerAccess, theaterAccess, templeAccess, tavernAccess, stableAccess, westAccess, eastAccess;
    if (townJeweler) {
      const id = 'willowsetting-jeweler', point = [3400, 12, 533];
      assert.deepEqual(await readCivicLandmark(reopened, id), []);
      const entrances = townJeweler.builds[0].candidate.plan.entrances;
      const { exterior } = townJewelerEvidence.replay.buildings[0];
      for (const [i, { at }] of entrances.entries()) {
        const [x, feet, z] = exterior[i].from;
        await enterService(reopened, { at, cross: 0, lane: x, approach: [Math.floor(x), feet, Math.floor(z)] });
      }
      const workday = await verifyWillowsettingWorkday(reopened, {
        point, exhibition: [3397.5, 12, 523.5], placementRevision: townJewelerEvidence.buildings,
      });
      reopened = workday.reopened;
      const placementOutcome = await setup.evaluate(() => window.fixture.extensionPlacementOutcome());
      const { stage } = openVillagePlacementStage(townJeweler.record, identity);
      assert.deepEqual(placementOutcome, {
        reference: villagePlacementReceiptReference(identity, townJewelerEvidence.replay.stage.sha256, 'extension', 'town-commerce-hall'),
        placements: stage.plots,
      });
      jewelerAccess = { ...townServiceResults[0], id: townJewelerEvidence.id, buildings: townJewelerEvidence.buildings,
        southEntrances: entrances.map(({ at }) => at), landmark: workday.landmark,
        citizen: workday.citizen, placementOutcome,
        changedExtensionPoseRefused: true, exactExtensionRetry: true };
    }
    async function enterTownService(fixture, evidence, result) {
      const { exterior, exteriorWalk } = evidence.replay.buildings[0];
      const build = fixture.builds[0];
      const entrances = (build.candidate?.plan ?? build.plan).entrances;
      for (const [index, { at, facing }] of entrances.entries()) {
        const [x, feet, z] = (exterior?.[index] ?? exteriorWalk).from;
        const cross = facing === 'east' || facing === 'west' ? 2 : 0;
        await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
      }
      return { ...result, entrances: entrances.map(({ at }) => at), coldNativeAccess: true };
    }
    if (desertTownTheater) theaterAccess = await enterTownService(desertTownTheater, desertTownTheaterEvidence, townServiceResults[0]);
    if (desertTownTemple) {
      templeAccess = await enterTownService(desertTownTemple, desertTownTempleEvidence, townServiceResults[1]);
      if (sunshaleAttendant) {
        const workday = await verifySunshaleWorkday(reopened);
        reopened = workday.reopened;
        templeAccess.workday = workday.workday;
      }
    }
    if (desertTownTavern) tavernAccess = await enterTownService(desertTownTavern.fixture, desertTownTavern.evidence, townServiceResults[2]);
    if (desertTownStable) stableAccess = await enterTownService(desertTownStable.fixture, desertTownStable.evidence, townServiceResults[3]);
    if (desertTownWest) westAccess = await enterTownService(desertTownWest.fixture, desertTownWest.evidence, townServiceResults[4]);
    if (desertTownEast) eastAccess = await enterTownService(desertTownEast.fixture, desertTownEast.evidence, townServiceResults[5]);
    if (counterWitness) {
      const point = counterWitness.access.point;
      redwash = await walkToCounter(reopened, redwashServiceResult, point, counterWitness.sourceVersion);
      assert.equal(redwash.canonicalId, counterWitness.canonicalId);
      if (redwashCitizen) {
        citizen = await verifyRedwashStaff(reopened, point);
        if (redwashWorkday) {
          await reopened.locator('#menu').click();
          const paused = await reopened.evaluate(() => window.__mythwroughtTest.redwashCitizen());
          assert.equal(paused.intent, 'staff-counter');
          assert.equal(paused.restored, false);
          assert.deepEqual(paused.actor.position, counter.actor.position);
          await reopened.locator('#advancedMenu summary').click();
          await reopened.locator('#save').click();
          assert.equal(await reopened.locator('#status').textContent(), 'World edits verified and saved');
          await reopened.locator('#closeHelp').click();
          citizen.menuSave = paused;
        }
      }
      if (redwashCommerceUi) {
        const ui = redwashTouchTools(redwash);
        const { itemId, entry, panel, feedback, review, read } = ui;
        if (redwashMap) {
          ({ reopened, commerce } = await verifyRedwashMap(reopened, point, ui));
        } else if (redwashRestock) {
          const supplied = await verifyRedwashSupply(reopened, redwash, page =>
            walkToCounter(page, redwashServiceResult, point, counterWitness.sourceVersion));
          reopened = supplied.reopened;
          redwash = supplied.counter;
          citizen.completedWorkday = supplied.completedWorkday;
          commerce = supplied.commerce;
        } else {
          await entry(reopened).tap();
          await review(reopened, 'Buy', 240);
          await panel(reopened).getByRole('button', { name: 'Confirm trade' }).tap();
          await feedback(reopened, 'Trade confirmed.');
          const bought = await read(reopened);
          assert.equal(bought.revision, 3);
          assert.equal(bought.state.economy.wallet, 760);
          assert.equal(bought.state.inventory.stock[itemId], 4);
          await review(reopened, 'Sell', 160);
          await armInterruptedWrite(reopened, 'civ:commerce:action');
          await panel(reopened).getByRole('button', { name: 'Confirm trade' }).tap();
          await feedback(reopened, 'Unresolved trade. Recover before trading.');
          const pending = await read(reopened);
          assert.equal(pending.revision, 4);
          assert.ok(pending.state.adventure.pendingTrade?.quoteId);
          assert.deepEqual(pending.state.economy, bought.state.economy);
          assert.deepEqual(pending.state.inventory, bought.state.inventory);
          await reopened.close();
          reopened = await openApp();
          await expectHost(reopened, 'active');
          assert.equal(await entry(reopened).isVisible(), false);
          redwash = await walkToCounter(reopened, redwashServiceResult, point, counterWitness.sourceVersion);
          await entry(reopened).tap();
          await feedback(reopened, 'Unresolved trade. Recover before trading.');
          await panel(reopened).getByRole('button', { name: 'Recover trade' }).tap();
          await feedback(reopened, 'Trade denied.');
          const cleared = await read(reopened);
          assert.equal(cleared.revision, 5);
          assert.equal(cleared.state.adventure.pendingTrade, null);
          assert.deepEqual(cleared.state.economy, bought.state.economy);
          assert.deepEqual(cleared.state.inventory, bought.state.inventory);
          await review(reopened, 'Sell', 160);
          await panel(reopened).getByRole('button', { name: 'Confirm trade' }).tap();
          await feedback(reopened, 'Trade confirmed.');
          const sold = await read(reopened);
          assert.deepEqual(sold.actions, [2, 7]);
          assert.equal(sold.revision, 8);
          assert.deepEqual(sold.state.economy, { wallet: 920, funds: 1080, stock: 8, revision: 2 });
          assert.equal(sold.state.inventory.stock[itemId], 2);
          assert.equal(sold.state.adventure.pendingTrade, null);
          await panel(reopened).getByRole('button', { name: 'Close' }).tap();
          assert.equal(await panel(reopened).isVisible(), false);
          commerce = { touchUi: true, fixtureTerms: true, itemId, actionReceipts: sold.actions, finalRevision: sold.revision,
            coldPendingRecovery: true, cancelledWithoutDebits: true, economy: sold.state.economy, stock: sold.state.inventory.stock };
        }
      } else if (redwashCommerce) {
        const itemId = 'artifice:material:dry-twig';
        const terms = { merchantId: redwash.canonicalId, placementVersion: redwash.sourceVersion, itemId,
          currencyRef: 'fixture:currency', catalogRevision: 'fixture:catalog:1', valuationRevision: 'fixture:valuation:1',
          stockPolicyRevision: 'fixture:stock:1', stockCapacity: 10, stock: 8, playerFunds: 1000, merchantFunds: 1000,
          items: 2, baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000 };
        const openCommerce = page => page.evaluate(async terms => {
          window.fixtureCommerce = await window.__mythwroughtTest.openRedwashCommerce(terms);
        }, terms);
        const readCommerce = page => page.evaluate(async () => {
          const saved = await window.fixtureCommerce.read();
          if (!saved.ok) throw Error('Trade aggregate is unavailable');
          return { revision: saved.revision, state: JSON.parse(saved.state) };
        });
        const quoteTrade = (page, side) => page.evaluate(side => window.fixtureCommerce.quote(side, 2), side);
        const submitTrade = (page, id) => page.evaluate(id => window.fixtureCommerce.submit(id), id);
        await openCommerce(reopened);
        const buy = await quoteTrade(reopened, 'buy');
        assert.equal(buy.totalUnits, 240);
        const bought = await submitTrade(reopened, buy.quoteId);
        assert.equal(bought.status, 'committed');
        assert.equal(bought.receipt.revision, 2);
        const afterBuy = await readCommerce(reopened);
        assert.equal(afterBuy.revision, 3);
        assert.equal(afterBuy.state.economy.wallet, 760);
        assert.equal(afterBuy.state.inventory.stock[itemId], 4);

        const sell = await quoteTrade(reopened, 'sell');
        assert.equal(sell.totalUnits, 160);
        await armInterruptedWrite(reopened, 'civ:commerce:action');
        await assert.rejects(() => submitTrade(reopened, sell.quoteId), /Injected strict transaction interruption/);
        const pending = await readCommerce(reopened);
        assert.equal(pending.revision, 4);
        assert.equal(pending.state.adventure.pendingTrade.quoteId, sell.quoteId);
        assert.deepEqual(pending.state.economy, afterBuy.state.economy);
        assert.deepEqual(pending.state.inventory, afterBuy.state.inventory);
        await reopened.close();
        reopened = await openApp();
        await expectHost(reopened, 'active');
        await openCommerce(reopened);
        assert.deepEqual(await readCommerce(reopened), pending);
        assert.equal((await quoteTrade(reopened, 'sell')).reason, 'out-of-reach');
        assert.equal((await reopened.evaluate(() => window.fixtureCommerce.recover())).status, 'denied');
        const cancelled = await readCommerce(reopened);
        assert.equal(cancelled.revision, 5);
        assert.equal(cancelled.state.adventure.pendingTrade, null);
        assert.deepEqual(cancelled.state.economy, afterBuy.state.economy);
        assert.deepEqual(cancelled.state.inventory, afterBuy.state.inventory);
        if (redwashWorkday) {
          await reopened.evaluate(({ counterApproach, counterLane }) => {
            window.__mythwroughtTest.teleportCave(...counterApproach, { offsetZ: counterLane - Math.floor(counterLane) });
          }, serviceResult);
          const resumed = await reopened.waitForFunction(() => {
            const entry = window.__mythwroughtTest.redwashCitizen?.();
            return entry?.actor?.grounded ? entry : null;
          }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
          assert.equal(resumed.restored, true);
          assert.equal(resumed.intent, 'staff-counter');
          assert.equal(resumed.id, citizen.menuSave.id);
          assert.deepEqual(resumed.actor.position, citizen.menuSave.actor.position);
          citizen.savedShiftRestored = resumed;
        }
        redwash = await walkToCounter(reopened, redwashServiceResult, point, counterWitness.sourceVersion);
        if (citizen) {
          const restored = await reopened.evaluate(() => window.__mythwroughtTest.redwashCitizen());
          assert.equal(restored.id, citizen.counter.id);
          assert.equal(restored.registrationRevision, citizen.counter.registrationRevision);
          assert.equal(restored.placementRevision, citizen.counter.placementRevision);
          citizen.cold = restored;
        }
        const retry = await quoteTrade(reopened, 'sell');
        assert.equal(retry.totalUnits, 160);
        const sold = await submitTrade(reopened, retry.quoteId);
        assert.equal(sold.status, 'committed');
        assert.equal(sold.receipt.revision, 7);
        const afterSell = await readCommerce(reopened);
        assert.equal(afterSell.revision, 8);
        assert.deepEqual(afterSell.state.economy, { wallet: 920, funds: 1080, stock: 8, revision: 2 });
        assert.equal(afterSell.state.inventory.stock[itemId], 2);
        assert.equal(afterSell.state.adventure.pendingTrade, null);
        const history = await reopened.evaluate(() => window.fixtureCommerce.receipts());
        assert.equal(history.receipts.length, 8);
        assert.deepEqual(history.receipts.filter(row => row.request.source === 'civ:commerce:action').map(row => row.revision), [2, 7]);
        commerce = { fixtureTerms: true, itemId, actionReceipts: [2, 7], finalRevision: afterSell.revision,
          coldPendingRecovery: true, cancelledWithoutDebits: true, economy: afterSell.state.economy, stock: afterSell.state.inventory.stock };
      }
      if (!redwashMap) {
        const edit = [point[0], 31, point[2]];
        const revoked = await reopened.evaluate(edit => {
          const game = window.__mythwroughtTest;
          if (!game.redwashAccess() || game.block(...edit) !== 0 || !game.editBiomeCell(...edit, 3) || !game.editBiomeCell(...edit, 0))
            throw Error('Could not exercise counter terrain revision');
          return game.redwashAccess();
        }, edit);
        assert.equal(revoked, null);
      }
      if (redwashWorkday) {
        await reopened.close();
        await setup.evaluate(async ({ scope, seed }) => {
          const { civFixtureStorage } = await import(scope + 'src/civilization/game-host-fixture.mjs');
          const { saveFingerprint } = await import(scope + 'src/persistence.mjs');
          const { worldStorage } = civFixtureStorage(localStorage, indexedDB);
          const key = 'mythwrought-civ-redwash-workday-v1:' + seed;
          const { payload } = JSON.parse(worldStorage.getItem(key));
          const valid = JSON.parse(payload);
          const foreign = JSON.stringify({ ...valid, id: 'citizen:redwash:' + (seed === 42 ? 180 : 42) + ':merchant' });
          worldStorage.setItem(key, JSON.stringify({ payload: foreign, checksum: saveFingerprint(foreign) }));
        }, { scope, seed });
        reopened = await openApp();
        await expectHost(reopened, 'active');
        const fallback = await reopened.evaluate(() => window.__mythwroughtTest.redwashCitizen());
        assert.equal(fallback.id, citizen.menuSave.id);
        assert.equal(fallback.registrationRevision, 1);
        assert.equal(fallback.restored, false);
        assert.equal(fallback.intent, 'walk-to-counter');
        citizen.foreignWorkdayRefused = true;
      }
    }
    assert.equal(await setup.evaluate(() => window.fixture.extensionRecovered()), true);
    const receipts = await setup.evaluate(() => window.fixture.extensionReceipts());
    const expectedReceiptCount = townServiceResults.length ? 6 + townServiceResults.length : additionalExtension ? 6 :
      priorRoster || townResidence || temperateVillageResidence ? 5 : 4;
    assert.deepEqual(receipts, Array.from({ length: expectedReceiptCount }, (_, index) => index + 1));
    let townGuardEvidence;
    if (townGuard) ({ page: reopened, guard: townGuardEvidence } = await verifyTownGuard(reopened));
    if (oasisVillage) assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.block(2002, 7, -526)), 76);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content'),
      chromium: browser.version(), seed, ...extensionResult, receipts,
      mountHeldForExtensionReceipt: true, coldNativeAccess: true, earlierReceiptsPreserved: true,
      ...(townResidence ? { generator: identity.generator, classification: 'town', compactWitness: true, roadCount: roadResult.count } : {}),
      ...(temperateVillageResidence ? { generator: identity.generator, classification: 'village', roadCount: roadResult.count } : {}),
      ...(additionalExtension ? { previousResidence: firstExtension, bothResidenceEntrancesReopened: true } : {}),
      ...(temperateVillageResidence && followupFixture ? { approachFill: followupFixture.builds[0].approachFill } : {}),
      ...(desertTownResidence ? { approaches: [extensionFixture, followupFixture].filter(Boolean).map(stage => stage.builds[0].approachFill) } : {}),
      ...(jewelerAccess ? { jeweler: jewelerAccess } : {}),
      ...(theaterAccess ? { theater: theaterAccess } : {}),
      ...(templeAccess ? { temple: templeAccess } : {}),
      ...(tavernAccess ? { tavern: tavernAccess } : {}),
      ...(stableAccess ? { stable: stableAccess } : {}),
      ...(westAccess ? { westResidence: westAccess } : {}),
      ...(eastAccess ? { eastResidence: eastAccess } : {}),
      ...(townGuardEvidence ? { townGuard: townGuardEvidence } : {}),
      ...(oasisVillage ? { generator: identity.generator, classification: 'village', nativeWaterCell: [2002, 7, -526],
        pavingCount: roadResult.count } : {}),
      ...(oasisWalk ? { oasisWalk } : {}),
      ...(redwash ? { redwash: { ...redwash, serviceWitnessSha256: redwashServiceResult.digest, nativeCounterWalk: true,
        awayRefused: true, ...(!redwashMap ? { revertedEditRefused: true } : {}) } } : {}),
      ...(commerce ? { commerce } : {}),
      ...(citizen ? { citizen } : {}),
      ...(priorRoster ? { coldAdoptedActor: priorRoster.id, rosterAdoptionBeforeExtension: true } : {}) }, null, 2));
  } else if (civicRoadReceipt) {
    const priorReceipts = await setup.evaluate(() => window.fixture.readServiceReceipts());
    await first.close();
    let reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await setup.evaluate(() => window.fixture.readServiceReceipts()), priorReceipts);
    assert.ok(await reopened.evaluate(cells => cells.every(({ at, state }) =>
      window.__mythwroughtTest.block(...at) === state.id), networkRoad));
    let roadMining;
    if (civicRoadMine) {
      const result = await verifyRoadMining(reopened, priorReceipts);
      reopened = result.reopened;
      roadMining = result.mining;
      const intact = networkRoad.filter(({ at }) => at.join(',') !== roadMining.target.join(','));
      assert.ok(await reopened.evaluate(cells => cells.every(({ at, state }) =>
        window.__mythwroughtTest.block(...at) === state.id), intact));
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content'),
      chromium: browser.version(), seed, generator: identity.generator, receipts: priorReceipts.map(receipt => receipt.revision),
      roadReceipt: { revision: 2, missingPrimaryRefused: true, exactRetry: true }, exactColdPaving: networkRoad.length,
      ...(roadMining ? { roadMining } : {}) }, null, 2));
  } else if (serviceResult) {
    const priorReceipts = stagedSettlement ? await setup.evaluate(() => window.fixture.readServiceReceipts()) : null;
    await first.close();
    let reopened = await openApp();
    await expectHost(reopened, 'active');
    const entrances = temperateTown || secondTown || temperateVillage || naturalTown ?
      serviceResult.entrances : serviceResult.entrances.slice(0, 1);
    for (const entrance of entrances) await enterService(reopened, entrance);
    const nativeVisuals = desertTownVisuals ? [await captureTownService(reopened, serviceFixture, 'cinnabar')] : null;
    let redwash, commerce, citizen;
    if (oasisVillage) {
      redwash = await walkToCounter(reopened, serviceResult, serviceFixture.point, serviceFixture.candidate.plan.sourceVersion);
      assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.block(2002, 7, -526)), 76);
    }
    const districtHouseDoors = [];
    let villageRoadWalk;
    if (temperateVillage) {
      assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), roadResult.cell), 71);
      villageRoadWalk = await walkRoadStep(reopened);
    }
    if (secondTown || temperateVillage) {
      for (const { plan, approaches: [lane] } of roadWitness.buildings) {
        const { at, facing } = plan.entrances[0];
        assert.equal(facing, 'north');
        await enterService(reopened, { at, cross: 0, lane: at[0] + .6, approach: lane.at(-1) });
        districtHouseDoors.push({ canonicalId: plan.canonicalId, at });
      }
      assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    }
    if (secondServiceResult) {
      for (const entrance of secondServiceResult.entrances) await enterService(reopened, entrance);
      if (nativeVisuals) nativeVisuals.push(await captureTownService(reopened, secondServiceFixture, 'redwash'));
      assert.deepEqual(priorReceipts.slice(0, 3), townEarlierReceipts);
      assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    }
    if (townRedwashTrade) {
      const point = counterWitness.access.point;
      redwash = await walkToCounter(reopened, redwashServiceResult, point, counterWitness.sourceVersion);
      assert.equal(redwash.canonicalId, counterWitness.canonicalId);
      citizen = await verifyRedwashStaff(reopened, point);
      ({ reopened, commerce } = await verifyRedwashMap(reopened, point, redwashTouchTools(redwash)));
    }
    let relocatedJeweler;
    if (temperateJewelerArg) {
      assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), roadResult.cell), 71);
      const workday = await verifyWillowsettingWorkday(reopened,
        { point: [1907, 11, 310], exhibition: [1904.5, 11, 300.5], placementRevision: 3 });
      reopened = workday.reopened;
      relocatedJeweler = { landmark: workday.landmark, citizen: workday.citizen };
    }
    if (priorReceipts) assert.deepEqual(await setup.evaluate(() => window.fixture.readServiceReceipts()), priorReceipts);
    let placementOutcome;
    if (retainServicePlacement) {
      const receipt = priorReceipts.at(-1);
      placementOutcome = JSON.parse(receipt.outcome);
      const { canonicalId, sourceVersion, origin, turns } = serviceFixture.candidate.plan;
      assert.deepEqual(placementOutcome, { reference: receipt.request.evidence,
        placement: { canonicalId, sourceVersion, origin, turns } });
    }
    assert.equal(await setup.evaluate(() => window.fixture.serviceRecovered()), true);
    const townEntrances = naturalTown ? await enterTownHouses(reopened) : null;
    const supports = supportedResidences ? await verifyApproachSupports(reopened) : null;
    if (networkRoad) assert.ok(await reopened.evaluate(cells => cells.every(({ at, state }) =>
      window.__mythwroughtTest.block(...at) === state.id), networkRoad));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content'),
            chromium: browser.version(), seed, ...serviceResult, receipts: secondServiceResult ? [1, 2, 3, 4] : [1, 2, 3],
      ...(secondServiceResult ? { generator: identity.generator, secondService: secondServiceResult,
        mountHeldForSecondServiceReceipt: true } : {}),
      mountHeldForServiceReceipt: true, nativeApproachReopened: true, earlierReceiptsPreserved: true,
      ...(redwash && oasisVillage ? { redwash, placementSha256: sha256, nativeWaterCell: [2002, 7, -526], roadCount: roadResult.count } : {}),
      ...(townRedwashTrade ? { redwash, commerce, citizen } : {}),
      ...(placementOutcome ? { placementOutcome, changedPoseRefused: true, unmatchedStageRefused: true,
        missingPredecessorRefused: true, exactServiceRetry: true, exactColdPlacementOutcome: true } : {}),
      ...(temperateTown ? { classification: 'town', southEntrances: entrances, roadCount: roadResult.count } : {}),
      ...(secondTown ? { generator: identity.generator, classification: 'town', serviceEntrances: entrances,
        districtHouseDoors, roadCount: roadResult.count } : {}),
      ...(temperateVillage ? { generator: identity.generator, classification: 'village', districtHouseDoors,
        villageRoadWalk, roadCount: roadResult.count, nativeRoadReopened: true } : {}),
      ...(relocatedJeweler ? { generator: identity.generator, classification: 'town', temperateEntrances: townEntrances,
        supports, jewelerEntrances: entrances, roadCount: roadResult.count, jeweler: relocatedJeweler,
        primaryReceipt: { revision: primaryReceipt.revision, priorBytesRefused: true, serviceStageRefused: true, exactRetry: true },
        ...(networkRoad ? { exactColdRoadNetwork: true, roadSha256: roadResult.digest } : {}) } : {}),
      ...(naturalTown && !temperateJewelerArg ? { generator: identity.generator, classification: 'town', desertEntrances: townEntrances,
        ...(supports ? { supports, provisionEntrances: entrances } : { marketEntrances: entrances }),
        roadCount: roadResult.count, ...(networkRoad ? { exactColdRoadNetwork: true, roadSha256: roadResult.digest } : {}),
        ...(nativeVisuals ? { nativeVisuals } : {}),
        ...(secondServiceResult ? { provisionEntrances: secondServiceResult.entrances } : {}) } : {}) }, null, 2));
  } else if (settlementRoad) {
    assert.equal(await first.evaluate(cell => window.__mythwroughtTest.block(...cell), roadResult.cell), 71);
    const roadWalk = await walkRoadStep(first);
    await first.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), roadResult.cell), 71);
    assert.equal(await setup.evaluate(() => window.fixture.roadRecovered()), true);
    const northEntrances = [];
    if (temperateTown || secondTown || temperateVillage) for (const { plan, approaches: [lane] } of roadWitness.buildings) {
      const door = plan.entrances[0];
      assert.equal(door.facing, 'north');
      assert.ok(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), door.at));
      const approach = lane.at(-1);
      await reopened.evaluate(({ approach, door }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...approach, { offsetX: .6 });
        game.aimAtStagedPoint(door[0] + .6, door[1] + 1.55, door[2] + 1.5);
      }, { approach, door: door.at });
      await reopened.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
      await reopened.keyboard.down('w');
      try {
        await reopened.waitForFunction(([x, feet, z]) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.floor(pose.x) === x && Math.abs(pose.feet - feet) < .025 && pose.z >= z + 1;
        }, door.at, { timeout: 20000 });
      } finally { await reopened.keyboard.up('w'); }
      northEntrances.push({ canonicalId: plan.canonicalId, approach, door: door.at });
    }
    const townEntrances = naturalTown ? await enterTownHouses(reopened) : null;
    const supports = supportedResidences ? await verifyApproachSupports(reopened) : null;
    if (mountainTownArg) assert.equal(JSON.parse((await state()).privateDestination).seed, destinationSeed);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content'),
      chromium: browser.version(), seed, generator: identity.generator, priorPlacementSha256: sha256, ...roadResult,
      roadReceiptRevision: 2, priorPlacementReceiptPreserved: true, changedStageRefused: true, staleSourceRefused: true,
      interruptedPrimaryRepaired: true, mountHeldForRoadReceipt: true, realForwardControlFrom: roadWalk.from,
      realForwardControlTo: roadWalk.to, nativeRoadReopened: true,
      ...(supports ? { supports } : {}),
      ...(mountainTownArg ? { classification: 'town', mountainEntrances: townEntrances, signedDestinationSeed: destinationSeed } :
        naturalTown ? { classification: 'town', desertEntrances: townEntrances } : {}),
      ...(northEntrances.length ? { classification: temperateVillage ? 'village' : 'town', northEntrances } : {}) }, null, 2));
  } else if (cityVisuals) {
    assert.equal(Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex'),
      schoolhouseEvidence?.saveSha256 ?? surveyedEvidence.pavedSaveSha256);
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { stage } = openVillagePlacementStage(schoolhouse?.record ?? surveyedVillage.paved, identity);
    const captures = [];
    const hasMatchingVisual = ({ builderVisuals, stockVisual, origin, turns }) => builderVisuals.length ||
      nativeCityVisuals && stockVisual?.turns === turns && stockVisual.origin.every((value, axis) => value === origin[axis]);
    const needsVisual = cityIntake.buildings.filter(row => !hasMatchingVisual(row));
    for (const { canonicalId, sourceVersion } of needsVisual) {
      const plan = stage.plots.find(plot => plot.canonicalId === canonicalId);
      assert.equal(plan.sourceVersion, sourceVersion);
      const school = canonicalId === schoolhouseEvidence?.id;
      const native = school ? schoolhouseEvidence.replay.buildings[0] :
        surveyedEvidence.native.buildings.find(building => building.id === canonicalId);
      assert.equal(native.id, canonicalId);
      const { from } = native.exteriorWalk;
      // The native replay stops just beyond the far edge of the exact portal.
      const anchor = entranceFromExteriorWalk(native.exteriorWalk);
      if (school) {
        const { at, facing } = schoolhouseEvidence.stockEntrance.anchor;
        assert.deepEqual(anchor, { at, facing });
      }
      const capture = await captureSettlementEntrance(active, plan, anchor, from, cityVisuals);
      await enterService(active, entranceWitness(anchor, from), undefined,
        { openPortal: native.doorPairsChecked === 0, timeout: nativeCityVisuals ? 45000 : undefined });
      captures.push({ ...capture, entrance: anchor, enteredWithStockControls: true });
    }
    assert.equal(captures.length, nativeCityVisuals ? needsVisual.length : 4);
    assert.deepEqual(errors, []);
    const release = await active.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await active.close();
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity,
      ...(nativeCityVisuals ? { placementSha256: cityIntake.cityStageSha256, pavedStageSha256: cityIntake.pavedStageSha256 } : {}),
      captures }, null, 2));
  } else if (athenaeumLibrarian) {
    const { athenaeumLibrarianId, athenaeumLibrarianRoute } = await import('../src/civilization/athenaeum-librarian.mjs');
    const { readTemperateCityInstitutions } = await import('../src/civilization/game-host-fixture.mjs');
    const library = readTemperateCityInstitutions(primaryReceipt).find(({ id }) => id === 'twin-wing-athenaeum');
    assert.ok(library);
    const { origin } = recordedPlacements.find(({ canonicalId }) => canonicalId === library.canonicalId);
    const course = athenaeumLibrarianRoute.map(point => point.map((coordinate, axis) => coordinate + origin[axis]));
    const beforeSave = await setup.evaluate(() => window.fixture.sourceDigest());
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { anchor, from } = surveyedEvidence.stockEntrances.find(({ canonicalId }) => canonicalId === library.canonicalId);
    await enterService(active, entranceWitness(anchor, from), library.point, { timeout: 45000 });
    const viewReadingHall = page => page.evaluate(({ view, hall }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...view);
      game.aimAtStagedPoint(hall[0], hall[1] + 1, hall[2]);
    }, { view: course.at(-4).map(Math.floor), hall: course.at(-1) });
    const intent = 'tend-reading-hall';
    await viewReadingHall(active);
    const serving = await active.waitForFunction(intent => {
      const game = window.__mythwroughtTest;
      const librarian = game.athenaeumLibrarian?.();
      if (librarian?.intent !== intent || !librarian.actor?.grounded) return null;
      const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(librarian.actor.id);
      return tracked && drawn ? { librarian, glError, contextLost } : null;
    }, intent, { timeout: 65000 }).then(handle => handle.jsonValue());
    assert.equal(serving.librarian.id, athenaeumLibrarianId);
    assert.equal(serving.librarian.placementRevision, primaryReceipt.revision);
    assert.equal(serving.librarian.registrationRevision, 1);
    assert.equal(serving.glError, 0);
    assert.equal(serving.contextLost, false);
    const { reopened, saved, restored } = await reopenCitizenShift(active, 'athenaeumLibrarian', intent, viewReadingHall);
    assert.deepEqual(await setup.evaluate(() => window.fixture.sourceDigest()), beforeSave);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), surveyedEvidence.selection);
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()),
      { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: surveyedVillage.paved, predecessor: primaryReceipt.request }),
    { ok: true, replayed: true, receipt: surveyedRoadReceipt });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, building: library.canonicalId,
      stockEntrance: true, serving, saved, restored, exactCitySaveAndReceipts: true }, null, 2));
  } else if (generatedCityReceipts) {
    assert.deepEqual(recordedPlacements, surveyedEvidence.selection);
    await first.close();
    let reopened = await openApp();
    await expectHost(reopened, 'active');
    let stockSave;
    if (generatedCitySave) {
      const start = performance.now();
      await saveThroughMenu(reopened);
      stockSave = { millisecondsFromMenuToClose: Math.round(performance.now() - start) };
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
    }
    assert.equal(Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex'),
      surveyedEvidence.pavedSaveSha256);
    const cold = await state();
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.resumeGenerated()),
      { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: surveyedVillage.paved, predecessor: primaryReceipt.request }),
    { ok: true, replayed: true, receipt: surveyedRoadReceipt });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity,
      placements: recordedPlacements.length, pavingCells: surveyedEvidence.native.paved.pavingCells,
      ...(stockSave ? { stockSave } : {}),
      generatedRecovery: { originalOwnerResumed: true, unknownSavePreserved: true, foreignStageRefused: true,
        exactColdReopen: true, exactTypedReceiptReplay: true, revisions: [primaryReceipt.revision, surveyedRoadReceipt.revision] } }, null, 2));
  } else if (desertCityBathhouse) {
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { readDesertCityBathhouseLandmark } = await import('../src/civilization/desert-city-resident.mjs');
    const landmark = readDesertCityBathhouseLandmark(primaryReceipt);
    assert.ok(landmark);
    assert.equal(readDesertCityBathhouseLandmark({ ...primaryReceipt, claim: 'foreign' }), null);
    const native = surveyedEvidence.native.buildings.find(({ id }) => id === landmark.canonicalId);
    const { point: [x, y, z], id, label } = landmark;
    const entrance = { at: [x, y, z - 1], facing: 'north' };
    assert.deepEqual(await readCivicLandmark(active, id), []);
    await enterService(active, entranceWitness(entrance, native.exteriorWalk.from), landmark.point,
      { openPortal: native.doorPairsChecked === 0, timeout: 45000 });
    const marker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
    assert.deepEqual(await readCivicLandmark(active, id, true), [marker]);
    await showCivicLandmark(active, id, label);
    assert.deepEqual(errors, []);
    const release = await active.locator('meta[name="mythwrought-release"]').getAttribute('content');
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, source: landmark.canonicalId,
      placementReceiptRevision: primaryReceipt.revision, entrance, marker, discoveredThroughStockEntrance: true }, null, 2));
  } else if (desertCityCinnabarEntrance) {
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const proof = JSON.parse(await readFile(resolve(root,
      'docs/developer-checkpoints/evidence/2026-12-05/v351-saffroncup-cinnabar-native-journey.json'), 'utf8'));
    assert.equal(proof.pavedStageSha256, createHash('sha256').update(surveyedVillage.paved).digest('hex'));
    const [x, y, z] = proof.marketDoor.at;
    const door = proof.route.findIndex(point => point.feet === y && point.z === z);
    assert.ok(door > 0);
    const outside = proof.route[door - 1], inside = proof.route[door + 1];
    await active.evaluate(({ outside, inside, door }) => {
      const game = window.__mythwroughtTest, x = Math.floor(outside.x + .5);
      if (game.block(...door) !== 67) throw Error('The original Cinnabar door is missing');
      game.teleportCave(x, outside.feet, outside.z, { offsetX: outside.x + .5 - x });
      game.aimAtStagedPoint(inside.x + .5, inside.feet + 1.55, inside.z + .5);
    }, { outside, inside, door: [x, y, z] });
    const started = await active.waitForFunction(({ outside, z }) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && Math.floor(pose.z) > z && Math.abs(pose.feet - outside.feet) < .025 ? pose : null;
    }, { outside, z }, { timeout: 45000 }).then(handle => handle.jsonValue());
    await active.keyboard.down('w');
    let entered;
    try {
      entered = await active.waitForFunction(({ inside, y, z }) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && pose.z < z - .15 &&
          Math.abs(pose.feet - y) < .025 && Math.abs(pose.x - inside.x - .5) < .1 ? pose : null;
      }, { inside, y, z }, { timeout: 45000 }).then(handle => handle.jsonValue());
    } finally { await active.keyboard.up('w'); }
    assert.deepEqual(errors, []);
    const release = await active.locator('meta[name="mythwrought-release"]').getAttribute('content');
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity,
      originalDoor: proof.marketDoor, started, entered, stockForward: true }, null, 2));
  } else if (desertCityStreetGuard) {
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const proof = JSON.parse(await readFile(resolve(root,
      'docs/developer-checkpoints/evidence/2026-12-05/v351-negative88-guard-native.json'), 'utf8'));
    assert.equal(proof.pavedStageSha256, createHash('sha256').update(surveyedVillage.paved).digest('hex'));
    await active.evaluate(({ camera, from }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(camera[0]), Math.ceil(camera[1]), Math.floor(camera[2]));
      game.aimAtStagedPoint(from[0], from[1] + 1, from[2]);
    }, { camera: proof.route[4], from: proof.route[0] });
    const patrol = await active.waitForFunction(start => {
      const game = window.__mythwroughtTest, guard = game.cityGuard?.();
      if (guard?.intent !== 'patrol-east' || !guard.actor?.grounded || guard.actor.position[0] - start < 1.5) return null;
      return { guard, awakeActors: game.mobStatus().counts.awake };
    }, proof.route[0][0], { timeout: 55000 }).then(handle => handle.jsonValue());
    assert.equal(patrol.guard.id, 'citizen:saffroncup-street:-88:guard');
    assert.equal(patrol.guard.registrationRevision, 1);
    assert.equal(patrol.guard.placementRevision, surveyedRoadReceipt.revision);
    assert.ok(patrol.awakeActors >= 1 && patrol.awakeActors <= DEFAULT_ACTIVE_MOBS);
    assert.deepEqual(errors, []);
    const release = await active.locator('meta[name="mythwrought-release"]').getAttribute('content');
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, patrol,
      roadReceiptRevision: surveyedRoadReceipt.revision, activeLimit: DEFAULT_ACTIVE_MOBS }, null, 2));
  } else if (desertCityCinnabarQuest) {
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const result = await verifyCinnabarQuest(active, primaryReceipt);
    const release = await result.reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex'),
      surveyedEvidence.pavedSaveSha256);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, quest: result.quest,
      exactCitySave: true }, null, 2));
  } else if (desertCityCounter) {
    await first?.close();
    let nativeService, legacyWorkplace, legacyWorkday;
    if (desertCityStaffedCounter) {
      const proof = JSON.parse(await readFile(resolve(root,
        'docs/developer-checkpoints/evidence/2026-12-05/v347-saffroncup-ledger-native.json'), 'utf8'));
      const { saffroncupLedgerWorkdaySuffix } = await import('../src/civilization/desert-city-resident.mjs');
      assert.equal(proof.placementSha256, surveyedEvidence.placementSha256);
      assert.equal(proof.pavedStageSha256, createHash('sha256').update(surveyedVillage.paved).digest('hex'));
      nativeService = proof.serviceCounter.liveWorkday;
      const workplace = nativeService.serving.id + saffroncupLedgerWorkdaySuffix;
      if (desertCityFreshLedger) {
        assert.equal(await setup.evaluate(key => window.fixture.readDesertResidentWorkday(key), workplace), null);
      } else {
        await setup.evaluate(record => window.fixture.stageDesertPublicanWorkday(record), {
          id: nativeService.serving.id, workplace, placement: proof.placementSha256, movement: nativeService.servingSave,
        });
        const oldProof = JSON.parse(await readFile(resolve(root,
          'docs/developer-checkpoints/evidence/2026-12-05/v344-saffroncup-live-service-native.json'), 'utf8'));
        legacyWorkplace = nativeService.serving.id + ':saffroncup-publican';
        await setup.evaluate(record => window.fixture.stageDesertPublicanWorkday(record), {
          id: nativeService.serving.id, workplace: legacyWorkplace,
          placement: oldProof.placementSha256, movement: oldProof.serviceCounter.liveWorkday.servingSave,
        });
        legacyWorkday = await setup.evaluate(key => window.fixture.readDesertResidentWorkday(key), legacyWorkplace);
        assert.ok(legacyWorkday);
      }
    }
    const active = await openApp();
    await expectHost(active, 'active');
    const { saffroncupCommute: { publicCounter } } = await import('../src/civilization/saffroncup-city-commute.mjs');
    let landmark;
    if (desertCityCounterLandmark) {
      const { readSaffroncupWorkday } = await import('../src/civilization/saffroncup-publican.mjs');
      landmark = readSaffroncupWorkday(primaryReceipt).landmark;
      assert.deepEqual(await readCivicLandmark(active, landmark.id), []);
    }
    await active.evaluate(({ point, fixture }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...point);
      game.aimAtStagedPoint(fixture[0] + .5, fixture[1] + 1, fixture[2] + .5);
    }, publicCounter);
    const status = await active.waitForFunction(({ point, fixture, asset, variant, rotation, staffed, fresh }) => {
      const game = window.__mythwroughtTest;
      const pose = game.m5ObservedPose();
      const worker = game.desertCityResidents().find(({ id }) => id.endsWith('large-014-west-bedroom'));
      const pack5 = game.pack5Block(...fixture);
      if (document.hidden || pose.creative || !pose.onGround || !worker ||
          Math.floor(pose.x) !== point[0] || Math.abs(pose.feet - point[1]) > .001 || Math.floor(pose.z) !== point[2] ||
          pack5?.symbolicId !== asset || pack5.variant !== variant || pack5.rotation !== rotation) return null;
      const access = game.desertCityPublicanAccess();
      if (staffed && (!access || worker.restored !== !fresh)) return null;
      return { pose, worker, pack5, access };
    }, { ...publicCounter, staffed: desertCityStaffedCounter, fresh: desertCityFreshLedger },
    { timeout: 55000 }).then(handle => handle.jsonValue());
    let departed;
    if (desertCityStaffedCounter) {
      assert.equal(status.worker.intent, 'serve-in-taproom');
      assert.deepEqual(status.access.point, nativeService.liveVisit.point);
      assert.equal(status.access.citizenId, nativeService.liveVisit.citizenId);
      assert.equal(status.access.sourceVersion, nativeService.liveVisit.sourceVersion);
      if (!desertCityCounterLandmark) {
        departed = await active.waitForFunction(id => {
          const game = window.__mythwroughtTest;
          const worker = game.desertCityResidents().find(worker => worker.id === id);
          return worker?.intent === 'return-to-bedside' ? { worker, access: game.desertCityPublicanAccess() } : null;
        }, status.worker.id, { timeout: 55000 }).then(handle => handle.jsonValue());
        assert.equal(departed.access, null);
      }
      if (legacyWorkplace) {
        assert.equal(await setup.evaluate(workplace => window.fixture.readDesertResidentWorkday(workplace), legacyWorkplace),
          legacyWorkday);
      }
    } else {
      assert.equal(status.worker.intent, 'walk-to-tavern-counter');
      assert.equal(status.access, null);
    }
    let discoveredMarker;
    if (landmark) {
      const { id, label, point: [x, y, z] } = landmark;
      discoveredMarker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
      assert.deepEqual(await readCivicLandmark(active, id, true), [discoveredMarker]);
      await showCivicLandmark(active, id, label);
    }
    const release = await active.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, publicCounter,
      status, ...(desertCityFreshLedger ? { freshWorkplaceStart: true } : {}),
      ...(legacyWorkplace ? { restoredNativeServingSnapshot: true, legacyWorkdayPreserved: true } : {}),
      ...(!desertCityStaffedCounter ? { refusedUnstaffedCounter: true } : {}), ...(departed ? { departed } : {}),
      ...(discoveredMarker ? { landmark: discoveredMarker } : {}) }, null, 2));
  } else if (desertCityResident) {
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const commute = desertCityCommute ? (await import('../src/civilization/saffroncup-city-commute.mjs')).saffroncupCommute : null;
    const visit = page => page.evaluate(camera => {
      const game = window.__mythwroughtTest;
      if (camera) {
        const [x, feet, z] = camera.from;
        game.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
        game.aimAtStagedPoint(camera.target[0], camera.target[1] + 1, camera.target[2]);
      } else {
        game.teleportCave(-1914, 11, -426);
        game.aimAtStagedPoint(-1913.6, 12, -413.5);
      }
    }, commute && { from: commute.route[4], target: commute.route[0] });
    await visit(active);
    const intent = desertCityCommute ? 'walk-to-tavern-counter' : 'walk-to-home-door';
    const homes = commute ? [{ id: 'citizen:desert-city:-88:-3:-1:large-014-west-bedroom', home: commute.route[0] }] :
      [{ id: 'citizen:desert-city:-88:-3:-1:medium-011-bedroom-west', home: [-1911.5, 11, -440.5] }];
    if (desertCityNeighbors) homes.push({ id: 'citizen:desert-city:-88:-3:-1:medium-014-west-bedroom', home: [-1890.5, 12, -438.5] });
    const inspectResidents = () => active.evaluate(() => {
      const game = window.__mythwroughtTest;
      return { exposed: typeof game?.desertCityResidents === 'function', residents: game?.desertCityResidents?.(),
        position: game?.m5ObservedPose?.(), mob: game?.mobStatus?.(),
        furnishings: document.getElementById('pack5Status')?.textContent };
    });
    const explainResident = async error => {
      console.error('Resident browser state', JSON.stringify(await inspectResidents()), JSON.stringify(errors));
      throw error;
    };
    const observed = await active.waitForFunction(({ homes, intent }) => {
      const residents = window.__mythwroughtTest.desertCityResidents?.() ?? [];
      const selected = homes.map(({ id }) => residents.find(resident => resident.id === id));
      return selected.every((status, index) => {
        const home = homes[index].home;
        const position = status?.actor?.position;
        return status?.actor?.grounded && status.intent === intent &&
          Math.hypot(position[0] - home[0], position[2] - home[2]) > 1.5;
      }) ? selected : null;
    }, { homes, intent }, { timeout: 55000 }).then(handle => handle.jsonValue()).catch(explainResident);
    assert.equal(new Set(observed.map(row => row.actor.id)).size, homes.length);
    assert.ok(observed.every(row => row.registrationRevision === 1 && row.placementRevision === primaryReceipt.revision));
    const awakeActors = await active.evaluate(() => window.__mythwroughtTest.mobStatus().counts.awake);
    assert.ok(awakeActors >= homes.length && awakeActors <= DEFAULT_ACTIVE_MOBS);
    await active.locator('#menu').tap();
    const saved = await active.evaluate(ids => {
      const residents = window.__mythwroughtTest.desertCityResidents();
      return ids.map(id => residents.find(resident => resident.id === id));
    }, homes.map(({ id }) => id));
    assert.ok(saved.every(row => row.intent === intent && row.actor?.grounded));
    await active.locator('#advancedMenu summary').tap();
    await active.locator('#save').tap({ timeout: 65000 });
    assert.equal(await active.locator('#status').textContent(), 'World edits verified and saved');
    const { saffroncupLedgerWorkdaySuffix } = await import('../src/civilization/desert-city-resident.mjs');
    const readWorkdays = () => setup.evaluate(ids => ids.map(id => window.fixture.readDesertResidentWorkday(id)),
      saved.map(({ id }) => desertCityCommute ? id + saffroncupLedgerWorkdaySuffix : id));
    const savedWorkdays = await readWorkdays();
    assert.deepEqual(savedWorkdays.map(bytes => JSON.parse(JSON.parse(bytes).payload).movement.position),
      saved.map(row => row.actor.position));
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    await visit(reopened);
    const restored = await reopened.waitForFunction(ids => {
      const residents = window.__mythwroughtTest.desertCityResidents?.() ?? [];
      const selected = ids.map(id => residents.find(resident => resident.id === id));
      return selected.every(status => status?.restored && status.actor?.grounded) ? selected : null;
    }, homes.map(({ id }) => id), { timeout: 30000 }).then(handle => handle.jsonValue());
    for (const [index, row] of restored.entries()) {
      assert.equal(row.id, saved[index].id);
      assert.equal(row.intent, saved[index].intent);
      assert.equal(row.registrationRevision, saved[index].registrationRevision);
      assert.equal(row.placementRevision, saved[index].placementRevision);
      assert.ok(Math.hypot(...row.actor.position.map((value, axis) => value - saved[index].actor.position[axis])) < 1);
    }
    assert.deepEqual(await readWorkdays(), savedWorkdays);
    let population;
    if (desertCityPopulation) {
      const remoteId = 'citizen:desert-city:-88:-3:-1:large-001-west-bedroom';
      const registered = await reopened.evaluate(() => window.__mythwroughtTest.desertCityResidents()
        .map(({ id, registrationRevision, placementRevision }) => ({ id, registrationRevision, placementRevision })));
      assert.equal(registered.length, 32);
      assert.equal(new Set(registered.map(row => row.id)).size, 32);
      assert.ok(registered.every(row => row.registrationRevision === 1 && row.placementRevision === primaryReceipt.revision));
      assert.ok(registered.some(row => row.id === remoteId));
      const marketWorker = await reopened.evaluate(() => {
        const { id, registrationRevision, placementRevision } = window.__mythwroughtTest.cinnabarWorker();
        return { id, registrationRevision, placementRevision };
      });
      assert.deepEqual(marketWorker, { id: 'citizen:cinnabar:-88:-3:-1:market-worker',
        registrationRevision: 1, placementRevision: primaryReceipt.revision });
      await reopened.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(-2192, 13, -655);
        game.aimAtStagedPoint(-2196.5, 14, -654.5);
      });
      const remote = await reopened.waitForFunction(({ remoteId, earlierIds }) => {
        const game = window.__mythwroughtTest;
        const statuses = game.desertCityResidents?.() ?? [];
        const resident = statuses.find(row => row.id === remoteId);
        const previouslyNearby = earlierIds.map(id => statuses.find(row => row.id === id));
        if (!resident?.actor?.grounded || !['idle', 'active'].includes(resident.actor.state) ||
            !previouslyNearby.every(row => row?.actor?.state === 'dormant')) return null;
        return { resident, previouslyNearby, awakeActors: game.mobStatus().counts.awake };
      }, { remoteId, earlierIds: homes.map(({ id }) => id) }, { timeout: 55000 }).then(handle => handle.jsonValue());
      assert.ok(remote.awakeActors >= 1 && remote.awakeActors <= DEFAULT_ACTIVE_MOBS);
      population = { registered, marketWorker, remote,
        nativeRosterLimit: DEFAULT_MOB_ROSTER_SIZE, nativeActiveLimit: DEFAULT_ACTIVE_MOBS };
    }
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    const digest = await setup.evaluate(() => window.fixture.sourceDigest());
    assert.equal(Buffer.from(digest).toString('hex'), surveyedEvidence.pavedSaveSha256);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), surveyedEvidence.selection);
    await reopened.close();
    assert.deepEqual(errors, []);
    const residents = observed.map((row, index) => ({ observed: row, saved: saved[index], restored: restored[index] }));
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity,
      ...(desertCityNeighbors ? { residents, awakeActors, activeLimit: DEFAULT_ACTIVE_MOBS } : { resident: residents[0] }),
      ...(population ? { population } : {}),
      ...(desertCityCommute ? { employment: saffroncupLedgerWorkdaySuffix.slice(1), wroteThroughStockMenu: true } : {}),
      exactStockCity: true, exactSavedResidentWorkdayBytes: true }, null, 2));
  } else if (surveyedNaturalCity) {
    const stockCityWalkTimeout = surveyedSnowInstitutions || surveyedEvidencePath ? 45000 : 20000;
    if (surveyedSnowInstitutions) assert.equal(recordedPlacements.length, 2);
    else assert.ok(recordedPlacements.length >= 20 && recordedPlacements.length <= 30);
    assert.deepEqual(recordedPlacements, surveyedEvidence.selection);
    const hashSave = async () => Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex');
    const finalSnowRecord = signedSnowStages.at(-1)?.record;
    const snowSave = finalSnowRecord && openVillagePlacementStage(finalSnowRecord, identity).stage.staged;
    let expectedSave = snowSave ? createHash('sha256').update(JSON.stringify(snowSave)).digest('hex') :
      schoolhouseEvidence?.saveSha256 ?? surveyedEvidence.pavedSaveSha256;
    assert.equal(await hashSave(), expectedSave);
    await first?.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const entrances = signedSnowOwnerEdits || saffroncupGuard ? [] : focusedSnowProposals.length ?
      focusedSnowProposals.map(({ evidence }) => evidence.stockEntrance) : focusedSnowBuilding ? [focusedSnowBuilding.stockEntrance] :
      nativeSchoolhousePath ? [{ canonicalId: schoolhouseEvidence.id, ...schoolhouseEvidence.stockEntrance }] :
      [...(surveyedEvidence.stockEntrances ?? [schoolhouseEvidence?.stockEntrance ?? surveyedEvidence.stockEntrance]),
        ...signedSnowStages.flatMap(({ building }) => building ? [building.stockEntrance] : [])];
    const discovered = [];
    let schoolhouseCapture, northernWard, workplace, workplaceReceipt;
    if (signedSnowLibrarian || signedSnowInnkeeper || saffroncupPublican) {
      const readWorkday = saffroncupPublican ? (await import('../src/civilization/saffroncup-publican.mjs')).readSaffroncupWorkday :
        signedSnowLibrarian ?
        (await import('../src/civilization/snow-library-librarian.mjs')).readSnowLibraryWorkday :
        (await import('../src/civilization/meltglass-innkeeper.mjs')).readMeltglassWorkday;
      workplaceReceipt = saffroncupPublican ? primaryReceipt : signedSnowReceipts.find(receipt => readWorkday(receipt));
      workplace = readWorkday(workplaceReceipt);
      assert.ok(workplace);
      assert.equal(readWorkday({ ...workplaceReceipt, claim: 'foreign:snow-workplace' }), null);
      assert.deepEqual(await readCivicLandmark(active, workplace.landmark.id), []);
    }
    if (surveyedNaturalTemperateCity) {
      const { readTemperateCityInstitutions } = await import('../src/civilization/game-host-fixture.mjs');
      const institutions = readTemperateCityInstitutions(primaryReceipt);
      assert.deepEqual(institutions.map(({ canonicalId }) => canonicalId), entrances.map(({ canonicalId }) => canonicalId));
      assert.deepEqual(readTemperateCityInstitutions({ ...primaryReceipt, claim: identity.site + ':foreign' }), []);
      for (const [index, { id, label, point }] of institutions.entries()) {
        assert.deepEqual(await readCivicLandmark(active, id), []);
        const { anchor, from } = entrances[index];
        await enterService(active, entranceWitness(anchor, from), point, { timeout: 45000 });
        const [x, y, z] = point;
        const marker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
        assert.deepEqual(await readCivicLandmark(active, id, true), [marker]);
        discovered.push(marker);
      }
    } else {
      if (surveyedSnowInstitutions && !focusedSnowBuilding) {
        const { readAvalancheHospitalWorkday } = await import('../src/civilization/avalanche-hospital.mjs');
        northernWard = readAvalancheHospitalWorkday(primaryReceipt);
        assert.ok(northernWard);
        assert.equal(northernWard.citizenId, 'citizen:avalanche-field-hospital:19777:healer');
        assert.deepEqual(northernWard.treatmentPoint, [5756, 9, 4348]);
        assert.deepEqual(await readCivicLandmark(active, northernWard.landmark.id), []);
      }
      for (const { canonicalId, anchor, from, openPortal = false } of entrances) {
        if (nativeSchoolhouseVisuals && canonicalId === schoolhouseEvidence.id) {
          await mkdir(nativeSchoolhouseVisuals, { recursive: true });
          const { stage: extension } = openVillagePlacementStage(schoolhouse.record, identity);
          const plot = extension.plots.find(plot => plot.canonicalId === canonicalId);
          assert.equal(plot?.sourceVersion, schoolhouseEvidence.sourceVersion);
          schoolhouseCapture = await captureSettlementEntrance(active, plot, anchor, from, nativeSchoolhouseVisuals);
        }
        const landmark = canonicalId === 'r4:healers-house:snow:medium:01' ? northernWard?.landmark : workplace?.landmark;
        await enterService(active, entranceWitness(anchor, from), landmark?.point,
          { openPortal, timeout: stockCityWalkTimeout });
        if (landmark) {
          const { id, label, point: [x, y, z] } = landmark;
          const marker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
          assert.deepEqual(await readCivicLandmark(active, id, true), [marker]);
          discovered.push(marker);
        }
      }
    }
    if (nativeSchoolhouseVisuals) assert.ok(schoolhouseCapture);
    if (schoolhouseEvidence) assert.ok(await active.evaluate(fixtures => fixtures.every(({ at, id }) =>
      window.__mythwroughtTest.block(...at) === id), schoolhouseEvidence.fixtures));
    if (signedSnowLibrary && !signedSnowBarn) assert.ok(await active.evaluate(fixtures => fixtures.every(({ at, id }) =>
      window.__mythwroughtTest.block(...at) === id), signedSnowLibraryEvidence.materials.fixtures));
    for (const { evidence } of focusedSnowProposals) assert.ok(await active.evaluate(({ mount, backing, wood }) => {
      const game = window.__mythwroughtTest, fixture = game.manual14Block(...mount);
      return fixture?.asset === 'pack4:064' && fixture.supports.some(at => at.every((value, axis) => value === backing[axis])) &&
        game.block(...backing) === wood;
    }, { ...evidence.fixtures, wood: BLOCK.WOOD }));
    const step = focusedSnowBuilding || saffroncupPublican || saffroncupGuard ? null : await walkRoadStep(active, surveyedEvidence.native.paved.sample,
      stockCityWalkTimeout);
    const streetChecks = signedSnowOwnerEdits ? [] : focalSnowStreets.length ? focalSnowStreets :
      focusedSnowBuilding ? westernSnowStreetProof?.streets ?? [] : allSignedSnowStreets;
    const branchSteps = [];
    for (const { extension, count, sample } of streetChecks) {
      const at = ([x, feet, z]) => [x, feet - 1, z];
      assert.ok(await active.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 71),
        [at(sample.from), at(sample.to)]));
      branchSteps.push({ extension, count, step: await walkRoadStep(active, sample, 45000) });
    }
    const { stage } = openVillagePlacementStage(surveyedVillage.paved, identity);
    assert.equal(stage.road.length, surveyedEvidence.native.paved.pavingCells);
    assert.ok(await active.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 71),
      stage.road.map(({ at }) => at)));
    let reopened, wardProof, workplaceProof, guardProof, ownerEdits;
    if (northernWard && !signedSnowStreetProof) {
      const readWard = async page => {
        await page.evaluate(({ at, healer }) => {
          const game = window.__mythwroughtTest;
          game.teleportCave(...at);
          game.aimAtStagedPoint(healer[0], healer[1] + 1, healer[2]);
        }, { at: northernWard.treatmentPoint, healer: northernWard.course.at(-1) });
        await page.getByRole('button', { name: 'Ask Avalanche Field Healer for aid' }).waitFor({ timeout: 65000 });
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus().healthAuthority), 'canonical');
      };
      await readWard(active);
      const shift = await reopenCitizenShift(active, 'avalancheHospitalHealer', 'staff-treatment', readWard);
      reopened = shift.reopened;
      assert.equal(shift.saved.placementRevision, primaryReceipt.revision);
      wardProof = { point: northernWard.treatmentPoint, saved: shift.saved, restored: shift.restored, canonicalAidAvailable: true };
    } else if (workplace) {
      const { course, citizenId } = workplace;
      const viewWorkplace = page => page.evaluate(({ view, destination }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...view);
        game.aimAtStagedPoint(destination[0], destination[1] + 1, destination[2]);
      }, { view: course.at(-4).map(Math.floor), destination: course.at(-1) });
      await viewWorkplace(active);
      const probe = saffroncupPublican ? 'saffroncupPublican' : signedSnowLibrarian ? 'snowLibraryLibrarian' : 'meltglassInnkeeper';
      const intent = saffroncupPublican ? 'serve-in-taproom' : signedSnowLibrarian ? 'tend-reading-hall' : 'staff-reception';
      const serving = await active.waitForFunction(({ intent, probe }) => {
        const game = window.__mythwroughtTest;
        const citizen = game[probe]?.();
        if (citizen?.intent !== intent || !citizen.actor?.grounded) return null;
        const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(citizen.actor.id);
        return tracked && drawn && { id: citizen.id, glError, contextLost };
      }, { intent, probe }, { timeout: 65000 }).then(handle => handle.jsonValue());
      assert.deepEqual(serving, { id: citizenId, glError: 0, contextLost: false });
      const shift = await reopenCitizenShift(active, probe, intent, viewWorkplace);
      reopened = shift.reopened;
      assert.equal(shift.saved.placementRevision, workplaceReceipt.revision);
      assert.equal(shift.saved.registrationRevision, 1);
      workplaceProof = { serving, saved: shift.saved, restored: shift.restored };
    } else if (saffroncupGuard) {
      const { course, digest, owners } = JSON.parse(await readFile(resolve(root,
        'docs/developer-checkpoints/evidence/2026-12-04/v335-saffroncup-street-guard-native.json'), 'utf8'));
      assert.equal(digest, surveyedEvidence.native.paved.stageSha256);
      const point = course.at(-3), station = course.at(-1);
      const view = page => page.evaluate(({ point, station }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(Math.floor(point[0]), Math.ceil(point[1]), Math.floor(point[2]));
        game.aimAtStagedPoint(station[0], station[1] + 1, station[2]);
      }, { point, station });
      await view(active);
      const serving = await active.waitForFunction(() => {
        const game = window.__mythwroughtTest, guard = game.cityGuard?.();
        if (guard?.intent !== 'watch-east' || !guard.actor?.grounded) return null;
        const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(guard.actor.id);
        return tracked && drawn ? { guard, glError, contextLost } : null;
      }, undefined, { timeout: 110000 }).then(handle => handle.jsonValue());
      assert.equal(serving.guard.id, 'citizen:saffroncup-street:42:guard');
      assert.equal(serving.guard.placementRevision, surveyedRoadReceipt.revision);
      assert.ok(serving.guard.actor.position.every((value, axis) => Math.abs(value - station[axis]) < .13));
      assert.equal(serving.glError, 0);
      assert.equal(serving.contextLost, false);
      const shift = await reopenCitizenShift(active, 'cityGuard', 'watch-east', view);
      reopened = shift.reopened;
      assert.equal(shift.saved.registrationRevision, 1);
      guardProof = { serving, saved: shift.saved, restored: shift.restored, owners };
    } else {
      if (signedSnowOwnerEdits) {
        ownerEdits = await mineSignedSnowOwners(active);
        expectedSave = createHash('sha256').update(JSON.stringify(ownerEdits.changed)).digest('hex');
      } else await saveThroughMenu(active);
      await active.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
    }
    assert.equal(await hashSave(), expectedSave);
    if (ownerEdits) {
      const { table, cobble, remainingCobble } = ownerEdits;
      assert.ok(await reopened.evaluate(({ table, cobble, remainingCobble }) => {
        const { block } = window.__mythwroughtTest;
        return block(...table) === 0 && block(...cobble) === 0 && remainingCobble.every(at => block(...at) === 71);
      }, { table, cobble, remainingCobble }));
    }
    const cold = await state();
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    for (const marker of discovered) assert.deepEqual(await readCivicLandmark(reopened, marker.id), [marker]);
    if (discovered.length) await showCivicLandmark(reopened, discovered[0].id, discovered[0].label);
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()),
      { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
      { record: surveyedVillage.paved, predecessor: primaryReceipt.request }),
    { ok: true, replayed: true, receipt: surveyedRoadReceipt });
    if (schoolhouse) assert.deepEqual(await commitSchoolhouse(), { ok: true, replayed: true, receipt: schoolhouseReceipt });
    for (const [index, receipt] of signedSnowReceipts.entries())
      assert.deepEqual(await signedSnowRetries[index](), { ok: true, replayed: true, receipt });
    if (ownerEdits) assert.equal(await hashSave(), expectedSave);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity,
      placements: signedSnowPlots.length + Number(Boolean(schoolhouse)),
      pavingCells: stage.road.length + allSignedSnowStreets.reduce((total, branch) => total + branch.count, 0),
      ...(surveyedTouch && (entrances.length || step) ? { stockInput: 'touch' } : {}),
      ...(step ? { streetStep: step } : {}),
      ...(surveyedNaturalTemperateCity ? { stockEntrances: entrances.map(({ canonicalId }) => canonicalId), discoveredInstitutions: discovered } :
        surveyedSnowInstitutions ? { stockEntrances: entrances.map(({ canonicalId }) => canonicalId), discoveredInstitutions: discovered,
          ward: wardProof, ...(workplaceProof ? { [signedSnowLibrarian ? 'librarian' : 'innkeeper']: workplaceProof } : {}),
          ...(signedSnowReceipts.length ? { extensionReceiptRevisions: signedSnowReceipts.map(({ revision }) => revision) } : {}),
          ...(branchSteps.length ? { branchSteps } : {}),
          ...(signedSnowOwnerEdits || signedSnowProposals.length ? {} : signedSnowStable ? { openStablePortalCrossed: true } :
            signedSnowBarn ? { openBarnPortalCrossed: true } :
            signedSnowLibrary ? { libraryFixturesVerified: signedSnowLibraryEvidence.materials.fixtures.length } : {}) } :
          entrances.length ? { stockEntrance: schoolhouseEvidence?.id ?? entrances[0].canonicalId } : {}),
      ...(schoolhouseEvidence ? { schoolhouseFixtures: schoolhouseEvidence.fixtures.length,
        schoolhouseReceiptRevision: schoolhouseReceipt.revision,
        ...(schoolhouseCapture ? { schoolhouseCapture } : {}) } : {}),
      ...(saffroncupPublican ? { publican: workplaceProof, discoveredInstitutions: discovered } : {}),
      ...(guardProof ? { streetGuard: guardProof } : {}),
      ...(ownerEdits ? { stockPlayerEdits: { table: ownerEdits.table, cobble: ownerEdits.cobble,
        remainingCobble: ownerEdits.remainingCobble.length, nativeSaveSha256: expectedSave } } : {}),
      ...(signedSnowProposals.length ? { originalPlacements: signedSnowPlots.length - signedSnowProposals.length,
        proposedResidences: signedSnowProposals.map(({ evidence }) => ({
          id: evidence.id, originalVersion: evidence.sourceVersion, proposedVersion: evidence.proposedVersion,
        })),
        fixtureSupportsVerified: focusedSnowProposals.map(({ evidence }) => evidence.id) } : {}),
      exactStockSaveAndColdReopen: true, exactTypedReceiptReplay: true, roadReceiptRevision: surveyedRoadReceipt.revision }, null, 2));
  } else if (duneclaspTrade) {
    const { readCinnabarMarket, readCinnabarTown, readCinnabarWorkday } = await import('../src/civilization/cinnabar-citizen.mjs');
    const workday = readCinnabarWorkday(duneclaspTradeReceipt);
    assert.ok(workday && workday.placementCount === 8);
    assert.equal(readCinnabarTown(workday), null);
    const { id, label } = readCinnabarMarket(workday);
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const result = await verifyCourtWorkday(active, { ...workday, id, label, probe: 'cinnabarWorker',
      restIntent: 'staff-market-court', placementRevision: duneclaspTradeReceipt.revision, faceFromCourt: true });
    const release = await result.reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await result.reopened.close();
    assert.equal(Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex'), duneclaspTradeEvidence.saveSha256);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    assert.deepEqual(await commitDuneclaspTrade(), { ok: true, replayed: true, receipt: duneclaspTradeReceipt });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, tradeReceiptRevision: duneclaspTradeReceipt.revision,
      exactColdTradeSave: true, repeatReceipt: true, workday: result.workday }, null, 2));
  } else if (duneclaspGates) {
    const hashSave = async () => Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex');
    assert.equal(await hashSave(), duneclaspGatesEvidence.saveSha256);
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { stage } = openVillagePlacementStage(duneclaspGates.record, identity);
    const lane = duneclaspGates.lanes.at(-1);
    const arrival = lane.inside;
    const [x, feet, z] = lane.route.find(([x, , z]) => x === arrival[0] && z === 8314);
    const panel = JSON.parse(stage.staged.pack2[0]).cells.find(([px, y, z, id, state]) =>
      px === x && y === 16 && id === 67 && state.open && z < 8314).slice(0, 3);
    await enterService(active, entranceWitness({ at: panel, facing: 'south' }, [x + .4, feet, z + .5]), undefined,
      { timeout: 60000, arrivalPlane: arrival[2] + 1 });
    const inside = await active.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const newCobble = new Set();
    const beforeCobble = new Set(JSON.parse(stage.before.pack2[0]).cells.map(cell => cell.slice(0, 3).join(',')));
    for (const [x, y, z, id] of JSON.parse(stage.staged.pack2[0]).cells) {
      const key = [x, y, z].join(',');
      if (id === 71 && !beforeCobble.has(key)) newCobble.add(key);
    }
    assert.equal(newCobble.size, duneclaspGatesEvidence.newCobbleCells);
    const actual = duneclaspGates.connections.at(-1).route;
    const inRoad = ([x, y, z]) => newCobble.has([x, y - 1, z].join(','));
    const step = actual.findIndex((point, i) => i && point[1] === actual[i - 1][1] && inRoad(point) && inRoad(actual[i - 1]));
    assert.ok(step > 0);
    const road = await walkRoadStep(active, { from: actual[step - 1], to: actual[step] });
    await saveThroughMenu(active);
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.equal(await hashSave(), duneclaspGatesEvidence.saveSha256);
    const cold = await state();
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await commitDuneclaspGates(), { ok: true, replayed: true, receipt: duneclaspGatesReceipt });
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, gate: lane.openingId,
      stockGatePanel: panel, stockInteriorArrival: [inside.x, inside.feet, inside.z], stockStreetStep: road,
      exactStockSaveAndColdReopen: true, exactTypedReceiptReplay: true, receiptRevision: duneclaspGatesReceipt.revision }, null, 2));
  } else if (surveyedCityWall) {
    const digest = async () => Buffer.from(await setup.evaluate(() => window.fixture.sourceDigest())).toString('hex');
    assert.equal(await digest(), surveyedEvidence.originalConstructionSha256);
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { threshold, lane } = duneclaspSite.accepted.approaches[0];
    const { stage } = openVillagePlacementStage(record, identity);
    const gate = JSON.parse(stage.staged.pack2[0]).cells.filter(([x, y, z, id, options]) =>
      x === threshold[0] && y === threshold[1] && z < threshold[2] && id === 67 && options.open);
    assert.equal(gate.length, 1);
    const panel = gate[0].slice(0, 3);
    const [x, feet, z] = lane[0];
    await enterService(active, entranceWitness({ at: panel, facing: 'south' }, [x + .4, feet, z + .5]), undefined,
      { timeout: 60000 });
    await saveThroughMenu(active);
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.equal(await digest(), surveyedEvidence.originalConstructionSha256);
    const sizes = await setup.evaluate(() => window.fixture.terrainStorageSizes());
    assert.deepEqual(sizes, { primary: surveyedEvidence.baseAndJournal[0].storedBytes,
      journal: surveyedEvidence.baseAndJournal[1].storedBytes });
    const cold = await state();
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()),
      { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placement: recordedPlacements[0],
      placementSha256: sha256, exactNativeConstruction: true, stockGateCrossed: panel,
      exactStockSaveAndColdReopen: true, exactTypedReceiptReplay: true, storageSizes: sizes }, null, 2));
  } else if (surveyedEvidence) {
    const saved = await state();
    await first.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    let entrances = surveyedEvidence.materialized.entrances;
    if (surveyedTownLife) entrances = entrances.filter(({ id }) =>
      ['r2:temple:desert:small:03', 'r2:butcher:desert:small:01'].includes(id));
    else if (surveyedSunshale) entrances = entrances.filter(({ id }) => id === 'r2:temple:desert:small:03');
    else if (surveyedCinnabar) entrances = entrances.filter(({ id }) => id === 'r2:market-square:desert:medium:04');
    else if (surveyedRedwash || surveyedVillageResidents || surveyedDestruction && surveyedGeneratedVillage || surveyedTownIdentity || surveyedCinnabarQuest || oasisBridge) entrances = [];
    else if (surveyedSnowInnkeeper) entrances = entrances.filter(({ id }) => id === 'r1:tavern:snow:small:001');
    else if (surveyedMountainVillage && !mountainVisuals) entrances = entrances.filter(({ id }) => id === 'r1:bathhouse:mountain:small:001');
    else if (surveyedWoodland && !woodlandVisuals) entrances = entrances.filter(({ id }) => id ===
      (surveyedNaturalWoodland ? 'r1:stable:enchanted-forest:small:004' : 'r1:greenhouse:enchanted-forest:small:001'));
    else if (surveyedNaturalSnow && !snowVisuals) entrances = entrances.filter(({ id }) => id === 'r1:greenhouse:snow:small:001');
    else if (placementIdentities && !hearthVisuals) entrances = entrances.slice(0, 1);
    let snowWorkday;
    if (surveyedSnowInnkeeper) {
      const { readFrostmugWorkday } = await import('../src/civilization/frostmug-citizen.mjs');
      snowWorkday = readFrostmugWorkday(primaryReceipt);
      assert.ok(snowWorkday);
      assert.equal(readFrostmugWorkday({ ...primaryReceipt, claim: identity.site + ':foreign' }), null);
      assert.deepEqual(await readCivicLandmark(reopened, snowWorkday.landmark.id), []);
    }
    const hearthCaptures = [];
    for (const { id, anchor, from, openPortal: originalOpenPortal } of entrances) {
      if (hearthVisuals && (!surveyedNativeTown || !hearthCaptures.some(capture => capture.canonicalId === id)))
        hearthCaptures.push(await captureSettlementEntrance(reopened,
          recordedPlacements.find(plan => plan.canonicalId === id), anchor, from, hearthVisuals));
      const openPortal = originalOpenPortal ?? (verifySurveyedHearthSave &&
        surveyedEvidence.materialized.buildings.find(building => building.id === id).doorPairsChecked === 0);
      await enterService(reopened, entranceWitness(anchor, from), snowWorkday?.landmark.point,
        { openPortal, ...(surveyedGeneratedVillage || surveyedGeneratedSnow || surveyedNativeTown ? { timeout: 65000 } : surveyedProtectedOasis || woodlandVisuals ||
          mountainVisuals || brookmereVisuals || dunefluteVisuals ? { timeout: 45000 } : {}) });
    }
    let surveyedRoad;
    if (surveyedRoadReceipt) {
      const { stage } = openVillagePlacementStage(surveyedVillage.paved, identity);
      assert.equal(stage.road.length, surveyedEvidence.materialized.paved.pavingCells);
      assert.ok(await reopened.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 71),
        stage.road.map(cell => cell.at)));
      assert.equal(await setup.evaluate(() => window.fixture.secondaryRecovered()), true);
      surveyedRoad = { receiptRevision: surveyedRoadReceipt.revision, pavingCells: stage.road.length };
      if (!placementIdentities || verifySurveyedHearthSave && !snowWorkday) surveyedRoad.walk = await walkRoadStep(reopened, surveyedEvidence.materialized.paved.sample);
      const retainedApproaches = surveyedEvidence.materialized.paved.retainedApproaches;
      if (retainedApproaches?.length) {
        const witnessStorageBytes = await setup.evaluate(() => window.secondaryWitnessLength);
        const packed = isDerivedVillageRoadStage(surveyedVillage.paved) || villagePlacementIncludesPack3(surveyedVillage.paved);
        if (packed) assert.ok(witnessStorageBytes > 0 && witnessStorageBytes < surveyedVillage.paved.length);
        else assert.equal(witnessStorageBytes, surveyedVillage.paved.length);
        surveyedRoad.witnessStorageBytes = witnessStorageBytes;
        assert.ok(await reopened.evaluate(steps => steps.every(({ at, id }) => window.__mythwroughtTest.block(...at) === id),
          retainedApproaches));
        surveyedRoad.retainedApproachWalk = await walkRoadStep(reopened, retainedApproaches[0]);
      }
    }
    let surveyedOasis;
    const oasis = surveyedEvidence.materialized.oasis;
    if (oasis && (!placementIdentities || surveyedProtectedOasis)) {
      const { cell } = oasis.fishingSource.source;
      assert.equal(await reopened.evaluate(at => window.__mythwroughtTest.block(...at), cell), 76);
      surveyedOasis = { cell, shoreWalk: await walkRoadStep(reopened, { from: oasis.route.at(-2), to: oasis.route.at(-1) },
        surveyedProtectedOasis ? 45000 : undefined) };
    }
    const cold = await state();
    if (!surveyedRoadReceipt) assert.equal(cold.physicalRecovered, true);
    assert.equal(cold.privatePrimary, saved.privatePrimary);
    assert.equal(cold.witness, false);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    let sunshale, redwash, destruction, cinnabar, townIdentity, cinnabarQuest, bridge, hearthVillage, relocatedInnkeeper, residents;
    if (placementIdentities) {
      assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
      assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary(undefined, false)), { ok: false, state: 'busy' });
      let currentPage = reopened;
      if (surveyedDestruction) {
        const result = await verifySurveyedDestruction(reopened, primaryReceipt, surveyedRoadReceipt);
        currentPage = result.reopened;
        destruction = result.destruction;
      }
      if (surveyedCinnabar) {
        const { readCinnabarMarket, readCinnabarWorkday } = await import('../src/civilization/cinnabar-citizen.mjs');
        const workday = readCinnabarWorkday(primaryReceipt);
        assert.ok(workday);
        const { id, label } = readCinnabarMarket(workday);
        const result = await verifyCourtWorkday(currentPage, { ...workday, id, label, probe: 'cinnabarWorker',
          restIntent: 'staff-market-court', placementRevision: primaryReceipt.revision });
        currentPage = result.reopened;
        cinnabar = result.workday;
      }
      if (surveyedTownIdentity) {
        const result = await verifyTownIdentity(currentPage, primaryReceipt);
        currentPage = result.reopened;
        townIdentity = result.identity;
      }
      if (surveyedCinnabarQuest) {
        const result = await verifyCinnabarQuest(currentPage, primaryReceipt);
        currentPage = result.reopened;
        cinnabarQuest = result.quest;
      }
      if (oasisBridge) {
        const result = await verifyOasisBridge(currentPage);
        currentPage = result.reopened;
        bridge = result.bridge;
      }
      if (surveyedSunshale) {
        const { readSunshaleWorkday } = await import('../src/civilization/sunshale-citizen.mjs');
        const workday = readSunshaleWorkday(primaryReceipt);
        assert.ok(workday);
        const result = await verifySunshaleWorkday(currentPage, { ...workday, placementRevision: primaryReceipt.revision });
        currentPage = result.reopened;
        sunshale = result.workday;
      }
      if (surveyedVillageResidents) {
        const result = await verifyVillageResidents(currentPage);
        currentPage = result.reopened;
        residents = result.proof;
      }
      if (surveyedRedwash) {
        const { readRedwashWorkday } = await import('../src/civilization/redwash-citizen.mjs');
        const workday = readRedwashWorkday(primaryReceipt, { worldId: 'world:' + seed, profileId: identity.generator });
        assert.ok(workday);
        const { service, point } = workday.placement;
        const { sourceVersion } = recordedPlacements.find(plot => plot.canonicalId === service);
        const building = surveyedEvidence.materialized.buildings.find(({ id }) => id === service);
        const [x, feet, z] = surveyedTownLife || surveyedGeneratedVillage
          ? [point[0] + 1, point[1], point[2] + .5]
          : building.exterior.at(-1).from;
        const visit = page => walkToCounter(page, { service, counterApproach: [Math.floor(x), feet, Math.floor(z)],
          counterLane: z }, point, sourceVersion);
        const access = await visit(currentPage);
        const staff = await verifyRedwashStaff(currentPage, point, { id: workday.id, revision: primaryReceipt.revision });
        const result = surveyedRedwashRestock ? await verifyRedwashSupply(currentPage, access, visit, { sellAfterRestock: true }) :
          await verifyRedwashMap(currentPage, point, redwashTouchTools(access));
        currentPage = result.reopened;
        redwash = { access, staff: staff.counter, commerce: result.commerce,
          ...(result.completedWorkday ? { completedWorkday: result.completedWorkday } : {}) };
      }
      if (surveyedTownLife) {
        const { marker } = sunshale.landmark;
        assert.deepEqual(await readCivicLandmark(currentPage, marker.id), [marker]);
        await showCivicLandmark(currentPage, marker.id, marker.label);
        assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
      }
      if (verifySurveyedStockSave && !destruction) {
        const { stage } = openVillagePlacementStage(surveyedVillage.paved, identity);
        if (snowWorkday) {
          const result = await verifyFrostmugWorkday(currentPage, { ...snowWorkday, placementRevision: primaryReceipt.revision });
          currentPage = result.reopened;
          relocatedInnkeeper = result.innkeeper;
        } else {
          await saveThroughMenu(currentPage);
          await currentPage.close();
          currentPage = await openApp();
          await expectHost(currentPage, 'active');
        }
        const native = await setup.evaluate(() => window.fixture.readNativeSave());
        for (const [owner, bytes] of Object.entries(stage.staged)) {
          if (owner === 'base') assert.equal(native.base[0], bytes[0]);
          else assert.deepEqual(native[owner], bytes);
        }
        assert.ok(await currentPage.evaluate(cells => cells.every(({ at }) => window.__mythwroughtTest.block(...at) === 71), stage.road));
        if (surveyedPriorRoad) {
          assert.ok(await currentPage.evaluate(cells => cells.every(at => window.__mythwroughtTest.block(...at) === 71), surveyedPriorRoad));
        }
        const proof = { exactColdSidecars: true, exactPavingAfterStockSave: true };
        if (surveyedPriorRoad) proof.predecessorPavingCells = surveyedPriorRoad.length;
        if (surveyedProtectedOasis) {
          assert.deepEqual(native, stage.staged);
          assert.equal(await currentPage.evaluate(at => window.__mythwroughtTest.block(...at), surveyedOasis.cell), 76);
          Object.assign(surveyedOasis, proof, { nativeWaterAfterStockSave: true });
        } else hearthVillage = proof;
      }
      await currentPage.close();
      if (verifySurveyedStockSave && !destruction) {
        assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
          { record: surveyedVillage.paved, predecessor: primaryReceipt.request }),
        { ok: true, replayed: true, receipt: surveyedRoadReceipt });
        if (surveyedProtectedOasis) surveyedOasis.exactRoadReceiptRetry = true;
        else hearthVillage.exactRoadReceiptRetry = true;
      }
      if (!destruction) assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary(undefined, false)),
        { ok: true, replayed: true, receipt: primaryReceipt });
      if (oasisBridge) {
        assert.deepEqual(await commitOasisBridge(), { ok: true, replayed: true, receipt: oasisBridgeReceipt });
        bridge.exactReceiptRetry = true;
      }
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release,
      chromium: browser.version(), ...identity, placementSha256: sha256, placementReceiptRevision: primaryReceipt.revision,
      entrances: entrances.map(({ id, anchor }) => ({ id, anchor })), exactColdWorld: true,
      ...(surveyedTouch ? { movementControl: 'touch', physicalDevice: false } : {}),
      ...(surveyedRoad ? { road: surveyedRoad } : {}), ...(surveyedOasis ? { oasis: surveyedOasis } : {}),
      ...(destruction ? { destruction } : {}), ...(cinnabar ? { cinnabar } : {}),
      ...(townIdentity ? { townIdentity } : {}),
      ...(cinnabarQuest ? { cinnabarQuest } : {}),
      ...(bridge ? { bridge } : {}),
      ...(surveyedTownLife ? { exactTownWorkdaysAndCommerce: true } : {}),
      ...(hearthVillage ? { [surveyedNativeTown ? 'nativeTown' : surveyedDuneflute ? 'dunefluteTown' : surveyedBrookmere ? 'brookmereVillage' : surveyedMountainVillage ? 'mountainVillage' :
        surveyedWoodland ? 'woodlandVillage' : surveyedGeneratedVillage ? 'generatedVillage' : 'snowVillage']: hearthVillage } : {}),
      ...(hearthVisuals ? { [nativeTownVisuals ? 'nativeTownCaptures' : dunefluteVisuals ? 'dunefluteCaptures' : brookmereVisuals ? 'brookmereCaptures' : mountainVisuals ? 'mountainCaptures' :
        woodlandVisuals ? 'woodlandCaptures' : generatedVillageVisuals ? 'generatedVillageCaptures' : 'snowCaptures']: hearthCaptures } : {}),
      ...(relocatedInnkeeper ? { relocatedInnkeeper } : {}),
      ...(generatedRecovery ? { generatedRecovery: { repairedBeforeGameStartup: true, unknownSavePreserved: true,
        foreignStageRefused: true } } : {}),
      ...(placementIdentities ? { primaryPlacementIdentities: { recordedPlacements, foreignPoseRefused: true,
        exactLegacyRetry: true } } : {}), ...(sunshale ? { sunshale } : {}), ...(redwash ? { redwash } : {}),
      ...(residents ? { residents } : {}) }, null, 2));
  } else if (woodland) {
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    for (const [index, { plan }] of woodlandEvidence.placements.entries()) {
      const { from } = woodlandEvidence.replay.buildings[index].exteriorWalk;
      await enterService(active, entranceWitness(plan.entrances[0], from), undefined, { openPortal: true });
    }
    await saveThroughMenu(active);
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const { stage } = openVillagePlacementStage(woodland.extensions.at(-1), identity);
    const saved = await setup.evaluate(() => window.fixture.readNativeSave());
    assert.equal(saved.base[0], stage.staged.base[0]);
    for (const owner of ['pack2', 'manual14', 'pack5']) assert.deepEqual(saved[owner], stage.staged[owner]);
    assert.ok(await reopened.evaluate(({ planters, dirt }) =>
      planters.every(at => window.__mythwroughtTest.block(...at) === dirt), { planters: woodlandEvidence.originalPlanters, dirt: BLOCK.DIRT }));
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary(undefined, false)),
      { ok: true, replayed: true, receipt: primaryReceipt });
    for (const [index, receipt] of woodlandReceipts.slice(1).entries()) {
      assert.deepEqual(await commitWoodlandExtension(index), { ok: true, replayed: true, receipt });
    }
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placements: stage.plots,
      stockOpenPortals: woodlandEvidence.placements.map(({ id }) => id),
      originalDirtPlanters: woodlandEvidence.originalPlanters.length, exactStockSaveAndColdReopen: true,
      receiptRevisions: woodlandReceipts.map(receipt => receipt.revision), exactReceiptRetries: true }, null, 2));
  } else if (rimeglass) {
    const { stage } = openVillagePlacementStage(snowDistrictStreets?.records.at(-1) ?? rimeglass.record, identity);
    const { id, proposedVersion, origin, turns, stockEntrance, fixtures, link } = rimeglassEvidence;
    const placement = stage.plots.at(-1);
    assert.deepEqual(placement, { canonicalId: id, sourceVersion: proposedVersion, origin, turns });
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    const { anchor, from } = stockEntrance;
    const capture = rimeglassVisuals ? await captureSettlementEntrance(active, placement, anchor, from, rimeglassVisuals) : null;
    await enterService(active, entranceWitness(anchor, from), undefined, { timeout: 45000 });
    const readFittings = page => page.evaluate(cells => cells.map(at => window.__mythwroughtTest.block(...at)),
      [fixtures.mount, fixtures.backing]);
    assert.deepEqual(await readFittings(active), [frostpineEvidence.mount.numericId, BLOCK.WOOD]);
    const streets = [];
    if (snowDistrictStreetProof) {
      const hospitalEntrance = avalancheHospitalEvidence.stockEntrance;
      await enterService(active, entranceWitness(hospitalEntrance.anchor, hospitalEntrance.from), undefined, { timeout: 45000 });
      for (const { extension, count, sample } of snowDistrictStreetProof.streets) {
        streets.push({ extension, count, cobbleStep: await walkRoadStep(active, sample),
          receiptRevision: snowDistrictReceipts[extension].revision });
      }
    }
    await saveThroughMenu(active);
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await setup.evaluate(() => window.fixture.readNativeSave()), stage.staged);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    await verifySnowDistrictReceipts();
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placement, stockEntrance: true,
      connectedPositions: link.length, nativeMountVerified: true,
      ...(streets.length ? { hospitalStockEntrance: true, streets, exactColdWorldAndEightReceipts: true } : { exactColdWorldAndSixReceipts: true }),
      receiptRevision: rimeglassReceipt.revision, ...(capture ? { capture } : {}) }, null, 2));
  } else if (avalancheHospital) {
    const { avalancheHospitalCitizenId, readAvalancheHospitalWorkday } = await import('../src/civilization/avalanche-hospital.mjs');
    const workday = readAvalancheHospitalWorkday(avalancheHospitalReceipt);
    assert.ok(workday);
    assert.equal(readAvalancheHospitalWorkday({ ...avalancheHospitalReceipt, claim: identity.site + ':foreign' }), null);
    const { stage } = openVillagePlacementStage(avalancheHospital.record, identity);
    const { id, label, point: [x, y, z] } = workday.landmark;
    const marker = { id, label, kind: 'institution', x: x + .5, y, z: z + .5 };
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    assert.deepEqual(await readCivicLandmark(active, id), []);
    const { anchor, from } = avalancheHospitalEvidence.stockEntrance;
    await enterService(active, entranceWitness(anchor, from), [x, y, z], { timeout: 45000 });
    assert.deepEqual(await readCivicLandmark(active, id, true), [marker]);
    await showCivicLandmark(active, id, label);

    const viewTreatment = page => page.evaluate(({ view, treatment }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...view);
      game.aimAtStagedPoint(treatment[0], treatment[1] + 1, treatment[2]);
    }, { view: workday.course.at(-4).map(Math.floor), treatment: workday.course.at(-1) });
    await viewTreatment(active);
    const intent = 'staff-treatment';
    const serving = await active.waitForFunction(intent => {
      const game = window.__mythwroughtTest;
      const healer = game.avalancheHospitalHealer?.();
      if (healer?.intent !== intent || !healer.actor?.grounded) return null;
      const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(healer.actor.id);
      return tracked && drawn ? { healer, glError, contextLost } : null;
    }, intent, { timeout: 65000 }).then(handle => handle.jsonValue());
    assert.equal(serving.healer.id, avalancheHospitalCitizenId);
    assert.equal(serving.healer.placementRevision, avalancheHospitalReceipt.revision);
    assert.equal(serving.healer.registrationRevision, 1);
    assert.equal(serving.glError, 0);
    assert.equal(serving.contextLost, false);
    let treatment;
    if (avalancheTreatment) {
      const aid = active.getByRole('button', { name: 'Ask Avalanche Field Healer for aid' });
      assert.equal(await aid.isVisible(), false);
      const readHealth = () => setup.evaluate(() => window.fixture.readHospitalHealth());
      assert.equal(await active.evaluate(() => window.__mythwroughtTest.mobStatus().healthAuthority), 'canonical');
      const before = await readHealth();
      const hostile = await active.evaluate(([x, y, z]) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(x, y, z);
        game.setOrientation(0, 0);
        return game.mobAcceptanceFixture('goblin', { freeze: false, preserveCitizens: true });
      }, [2807, 10, 3455]);
      try {
        await active.waitForFunction(() => window.__mythwroughtTest.mobStatus().health < 100, undefined, { timeout: 20000 });
      } catch (error) {
        const aggregate = await readHealth();
        const live = await active.evaluate(id => ({ pose: window.__mythwroughtTest.m5ObservedPose(),
          status: window.__mythwroughtTest.mobAcceptanceSnapshot(id) }), hostile.entityId);
        throw Error(JSON.stringify({ hostile, live, tail: aggregate.receipts.slice(before.revision) }), { cause: error });
      }
      const harmed = await readHealth();
      const hit = harmed.receipts.slice(before.revision).find(({ request }) => request.source === 'health:event');
      assert.equal(JSON.parse(hit.request.evidence).source, hostile.entityId);
      assert.equal(JSON.parse(hit.outcome).healthAfter, 93);
      await active.evaluate(({ stance, healer }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(healer[0], healer[1] + 1, healer[2]);
      }, { stance: workday.treatmentPoint, healer: workday.course.at(-1) });
      await aid.tap({ timeout: 65000 });
      await active.waitForFunction(() => window.__mythwroughtTest.mobStatus().health === 100);
      const healed = await readHealth();
      const aidReceipts = healed.receipts.filter(({ request }) => request.source === 'civ:avalanche-hospital-aid');
      assert.equal(aidReceipts.length, 1);
      assert.deepEqual(healed.receipts.slice(0, harmed.revision), harmed.receipts);
      assert.equal(JSON.parse(healed.state).healthPending, null);
      const outcome = JSON.parse(aidReceipts[0].outcome);
      assert.deepEqual([outcome.kind, outcome.healthBefore, outcome.healthAfter], ['heal', 93, 100]);
      treatment = { hit: JSON.parse(hit.outcome), outcome, receipt: aidReceipts[0], aggregate: healed };
      await viewTreatment(active);
      await active.waitForFunction(() => window.__mythwroughtTest.avalancheHospitalHealer()?.intent === 'staff-treatment');
    }
    const { reopened, saved, restored } = await reopenCitizenShift(active, 'avalancheHospitalHealer', intent, viewTreatment);
    if (treatment) {
      await reopened.waitForFunction(() => window.__mythwroughtTest.mobStatus()?.healthAuthority === 'canonical');
      assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.mobStatus().health), 100);
      const { aggregate, ...proof } = treatment;
      assert.deepEqual(await setup.evaluate(() => window.fixture.readHospitalHealth()), aggregate);
      treatment = { ...proof, coldAggregateExact: true };
    }
    assert.deepEqual(await readCivicLandmark(reopened, id), [marker]);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readNativeSave()), stage.staged);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    await verifySnowDistrictReceipts();
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placement: stage.plots.at(-1),
      marker, stockEntrance: true, serving, saved, restored, exactCitySaveAndReceipts: true, ...(treatment ? { treatment } : {}) }, null, 2));
  } else if (frostpine) {
    const { id, proposedVersion, origin, accepted, approachFill, replay, timberRoofCells, roofWitness, mount, shelfPlacement } = frostpineEvidence;
    assert.deepEqual(recordedPlacements, [{ canonicalId: id, sourceVersion: proposedVersion, origin, turns: 0 }]);
    const { stage } = openVillagePlacementStage(snowHouseRoad ?? northglaze?.extension.record ?? winterglass?.extension.record ?? record, identity);
    const supports = approachFill.flatMap(({ x, z, fromY, toYExclusive }) =>
      Array.from({ length: toYExclusive - fromY }, (_, offset) => [x, fromY + offset, z]));
    const witness = entranceWitness(accepted.entrances[0], replay.exteriorWalk.from);
    await first.close();
    const active = await openApp();
    await expectHost(active, 'active');
    await enterService(active, witness, undefined, { timeout: 45000 });
    const readFixtures = page => page.evaluate(cells => cells.map(at => window.__mythwroughtTest.block(...at)),
      [roofWitness, mount.at, mount.backing, ...supports]);
    const expected = [BLOCK.WOOD, mount.numericId, BLOCK.WOOD, ...supports.map(() => BLOCK.STONE)];
    assert.deepEqual(await readFixtures(active), expected);
    if (winterglass) {
      const { stage: winterglassStage } = openVillagePlacementStage(winterglass.extension.record, identity);
      const { id, proposedVersion, origin, plan, replay, retained } = winterglassEvidence;
      const reference = villagePlacementReceiptReference(identity, winterglassEvidence.replay.stage.sha256, 'extension', winterglassStage.extension);
      assert.deepEqual(JSON.parse(winterglassReceipt.outcome), { reference, placements: [...recordedPlacements,
        { canonicalId: id, sourceVersion: proposedVersion, origin, turns: 0 }] });
      assert.deepEqual(winterglassStage.plots, JSON.parse(winterglassReceipt.outcome).placements);
      await enterService(active, entranceWitness(plan.entrances[0], replay.buildings[0].exteriorWalk.from), undefined, { timeout: 45000 });
      assert.deepEqual(await active.evaluate(({ mount, backing }) => [window.__mythwroughtTest.block(...mount),
        window.__mythwroughtTest.block(...backing)], retained), [mount.numericId, BLOCK.WOOD]);
    }
    if (northglaze) {
      const { plan } = northglaze.extension.neighborhood[0];
      const { id, origin, proposedVersion, replay } = northglazeEvidence;
      assert.deepEqual(stage.plots.at(-1), { canonicalId: id, origin, sourceVersion: proposedVersion, turns: 0 });
      await enterService(active, entranceWitness(plan.entrances[0], replay.buildings[0].exteriorWalk.from), undefined, { timeout: 45000 });
    }
    let snowStreetStep;
    if (snowHouseRoad) {
      assert.deepEqual(stage.plots, snowHouseRoadEvidence.placements);
      assert.equal(stage.road.length, snowHouseRoadEvidence.pavedCells);
      assert.ok(await active.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 71),
        stage.road.map(({ at }) => at)));
      snowStreetStep = await walkRoadStep(active, snowHouseRoadEvidence.sample);
    }
    await saveThroughMenu(active);
    await active.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    assert.deepEqual(await setup.evaluate(() => window.fixture.readNativeSave()), stage.staged);
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    await verifySnowDistrictReceipts();
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placement: recordedPlacements[0],
      stockEntrance: true, liveRoofAndMountVerified: true, timberRoofCells, shelfPlacement,
      ...(winterglass ? { winterglass: stage.plots[1], winterglassStockEntrance: true, connection: winterglassEvidence.connection,
        winterglassReceiptRevision: winterglassReceipt.revision, exactExtensionReplay: true } : {}),
      ...(northglaze ? { northglaze: stage.plots[2], northglazeStockEntrance: true, northglazeReceiptRevision: northglazeReceipt.revision } : {}),
      ...(snowHouseRoad ? { pavedCells: stage.road.length, snowStreetStep, roadReceiptRevision: snowHouseRoadReceipt.revision } : {}),
      exactStockSaveAndColdReopen: true, exactTypedReceiptReplay: true }, null, 2));
  } else if (nativeHouse) {
    const { stage } = openVillagePlacementStage(record, identity);
    assert.equal(recordedPlacements.length, 1);
    const [house] = recordedPlacements;
    assert.deepEqual(house, { canonicalId: nativeHouseReport.canonicalId, sourceVersion: nativeHouseReport.sourceVersion,
      origin: nativeHouseReport.origin, turns: nativeHouseReport.witness.turns });
    const anchor = nativeHouseReport.witness.entrances[0];
    const from = nativeHouseReport.replay.exteriorWalk.from;
    await mkdir(nativeHouseVisuals, { recursive: true });
    const visual = await captureSettlementEntrance(first, house, anchor, from, nativeHouseVisuals);
    await enterService(first, entranceWitness(anchor, from), undefined, { timeout: 65000 });
    await saveThroughMenu(first);
    await first.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const saved = await setup.evaluate(() => window.fixture.readNativeSave());
    for (const [owner, bytes] of Object.entries(stage.staged)) {
      if (owner === 'base') assert.equal(saved.base[0], bytes[0]);
      else assert.deepEqual(saved[owner], bytes);
    }
    assert.deepEqual(await setup.evaluate(() => window.fixture.readPrimaryPlacements()), recordedPlacements);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()),
      { ok: true, replayed: true, receipt: primaryReceipt });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, placementSha256: sha256,
      house, visual, nativeEntrance: anchor, exactColdConstruction: true, exactTypedReceiptReplay: true }, null, 2));
  } else if (singlePlotEvidence) {
    const entrance = entranceWitness(singlePlotEvidence.accepted.entrances[0], singlePlotEvidence.replay.exteriorWalk.from);
    const fills = [...singlePlotEvidence.approachFill, ...(snowTavernEvidence?.approachFill ?? []),
      ...(dunefluteResidencePath ? dunefluteEvidence.residence.approachFill : []), ...snowExtensions.flatMap(({ evidence }) => evidence.approachFill)];
    const supports = fills.flatMap(({ x, z, fromY, toYExclusive }) =>
      Array.from({ length: toYExclusive - fromY }, (_, index) => [x, fromY + index, z]));
    const saved = await state();
    let reopened = first;
    if (!snowFocused) {
      await first.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
    }
    const mapped = [];
    async function enterObserved(entrance, id, label, point) {
      if (!settlementMapDiscovery) {
        await enterService(reopened, entrance);
        return;
      }
      assert.deepEqual(await readCivicLandmark(reopened, id), []);
      await enterService(reopened, entrance, point);
      const [x, y, z] = point;
      const marker = { id, kind: 'institution', x: x + .5, y, z: z + .5, label };
      assert.deepEqual(await readCivicLandmark(reopened, id, true), [marker]);
      mapped.push(marker);
    }
    let snow;
    if (snowCottage) {
      const latest = snowExtensions.at(-1);
      const { staged, plots } = openVillagePlacementStage(latest?.bundle.extension.record ?? snowRoad ?? snowTavern?.record ?? record, identity).stage;
      const road = snowRoad && openVillagePlacementStage(snowRoad, identity).stage.road;
      assert.deepEqual(plots.map(plot => plot.canonicalId), [snowCottageEvidence.canonicalId,
        ...(snowTavernEvidence ? [snowTavernEvidence.id] : []), ...snowExtensions.map(({ evidence }) => evidence.id)]);
      const expected = { roof: JSON.parse(staged.pack3[0]).entries, fittings: JSON.parse(staged.manual14[0]).entries };
      assert.equal(expected.roof.length, snowTavernEvidence?.roofCells ?? snowCottageEvidence.roofCells);
      if (!snowFocused) await enterService(reopened, entrance);
      let tavernEntrance;
      let frostmugVisit;
      if (snowTavernEvidence) {
        tavernEntrance = entranceWitness(snowTavernEvidence.plan.entrances[0], snowTavernEvidence.native.buildings[0].exteriorWalk.from);
        if (snowInnkeeper) {
          const { readFrostmugVisit } = await import('../src/civilization/frostmug-citizen.mjs');
          frostmugVisit = readFrostmugVisit(snowTavernReceipt);
          assert.ok(frostmugVisit);
          const changed = structuredClone(snowTavernReceipt);
          const outcome = JSON.parse(changed.outcome);
          outcome.placements.at(-1).origin[0]++;
          changed.outcome = JSON.stringify(outcome);
          assert.equal(readFrostmugVisit(changed), null);
          assert.deepEqual(await readCivicLandmark(reopened, frostmugVisit.id), []);
        }
        if (!latest || snowInnkeeper) await enterService(reopened, tavernEntrance, frostmugVisit?.point);
      }
      const openEntrances = {};
      const entranceCount = snowGreenhousePath ? 2 : 1;
      for (const [index, { key, evidence }] of snowExtensions.entries()) {
        if (index < snowExtensions.length - entranceCount) continue;
        const { plan, replay } = evidence;
        const entrance = entranceWitness(plan.entrances[0], replay.buildings[0].exteriorWalk.from);
        await enterService(reopened, entrance, undefined, { openPortal: true });
        openEntrances[key] = { entrance, openPortalReached: true, receiptRevision: snowExtensionReceipts[index].revision };
      }
      let roadWalk;
      if (road) {
        assert.equal(road.length, snowRoadEvidence.roadCells);
        if (!snowFocused) {
          const { route } = snowCottage;
          roadWalk = { forward: await walkRoadStep(reopened, { from: route[2], to: route[3] }),
            reverse: await walkRoadStep(reopened, { from: route[3], to: route[2] }) };
        }
      }
      const verifyLayers = page => page.evaluate(({ roof, fittings }) => {
        const game = window.__mythwroughtTest;
        const canvas = document.querySelector('#scene').getContext('webgl2');
        return {
          roof: roof.filter(({ at, asset, orientation }) => {
            const live = game.pack3Block(...at);
            return live?.asset === asset && live.yaw === orientation;
          }).length,
          fittings: fittings.filter(({ at, asset, orientation }) => {
            const live = game.manual14Block(...at);
            return live?.asset === asset && live.orientation === orientation;
          }).length,
          graphicsError: canvas.getError(), contextLost: canvas.isContextLost(),
        };
      }, expected);
      const physical = { roof: expected.roof.length, fittings: expected.fittings.length, graphicsError: 0, contextLost: false };
      assert.deepEqual(await verifyLayers(reopened), physical);
      let innkeeper;
      if (frostmugVisit) {
        const { frostmugWorkdayCourse } = await import('../src/civilization/frostmug-citizen.mjs');
        const result = await verifyFrostmugWorkday(reopened, { landmark: frostmugVisit, course: frostmugWorkdayCourse,
          citizenId: 'citizen:frostmug:180:innkeeper', placementRevision: snowTavernReceipt.revision });
        reopened = result.reopened;
        innkeeper = result.innkeeper;
      } else {
        await saveThroughMenu(reopened);
        await reopened.close();
        reopened = await openApp();
        await expectHost(reopened, 'active');
      }
      assert.deepEqual(await verifyLayers(reopened), physical);
      if (road) {
        assert.ok(await reopened.evaluate(cells => cells.every(at => window.__mythwroughtTest.block(...at) === 71), road.map(cell => cell.at)));
        const coldSave = await setup.evaluate(() => window.fixture.readNativeSave());
        assert.deepEqual(coldSave.pack3, staged.pack3);
        assert.deepEqual(coldSave.pack2, staged.pack2);
      }
      snow = { ...physical, exactAfterStockSave: true,
        ...(tavernEntrance && (!latest || snowInnkeeper) ? { tavernEntrance, tavernReceiptRevision: snowTavernReceipt.revision } : {}),
        ...openEntrances,
        ...(innkeeper ? { innkeeper } : {}),
        ...(road ? { road: { ...roadWalk, cobbles: road.length, receiptRevision: snowRoadReceipt.revision, exactNativeBytes: true } } : {}) };
    } else {
      await enterObserved(entrance, 'duneflute-tavern', 'Duneflute Caravan Tavern', [2542, 13, 2705]);
    }
    let residence;
    if (dunefluteResidencePath) {
      const { plan } = extensionFixture.builds[0];
      const secondEntrance = entranceWitness(plan.entrances[0], dunefluteEvidence.residence.replay.buildings[0].exteriorWalk.from);
      await enterService(reopened, secondEntrance);
      const receipts = await setup.evaluate(() => window.fixture.extensionReceipts());
      assert.deepEqual(receipts, [1, 2]);
      const placement = await setup.evaluate(() => window.fixture.extensionPlacementOutcome());
      assert.deepEqual(placement.placements, openVillagePlacementStage(extensionFixture.record, identity).stage.plots);
      residence = { entrance: secondEntrance, receipts, exactPlacements: true };
    }
    if (duneflutePaving) {
      assert.equal(await setup.evaluate(() => window.fixture[window.secondarySettlement ? 'secondaryRecovered' : 'roadRecovered']()), true);
      assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), duneflutePaving.cell), 71);
      duneflutePaving.walk = await walkRoadStep(reopened);
    }
    let innkeeper;
    if (dunefluteInnkeeper) {
      const result = await verifyDunefluteWorkday(reopened);
      reopened = result.reopened;
      innkeeper = result.workday;
    }
    assert.ok(await reopened.evaluate(({ supports, stone }) => supports.every(at =>
      window.__mythwroughtTest.block(...at) === stone), { supports, stone: BLOCK.STONE }));
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    let forest, temperate;
    if (dualEvidence) {
      const forestEntrance = entranceWitness(dualEvidence.accepted.entrances[0], dualEvidence.replay.exteriorWalk.from);
      await enterObserved(forestEntrance, 'larkhollow-house', 'Larkhollow Lantern House', [-311, 10, 2688]);
      if (thirdStage) {
        const entrances = thirdStage.road.buildings.map(({ plan }, index) =>
          entranceWitness(plan.entrances[0], thirdEvidence.road.houses[index].exteriorWalk.from));
        await enterObserved(entrances[0], 'brookmere-house', 'Brookmere Forked Eave House', [3439, 8, -1055]);
        await enterService(reopened, entrances[1]);
        const { stage } = openVillagePlacementStage(thirdStage.paved, villagePlacementStageScope(thirdStage.paved));
        assert.equal(await reopened.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 71),
          stage.road.map(cell => cell.at)), true);
        temperate = { site: thirdEvidence.site, entrances, pavingCells: stage.road.length,
          receipts: thirdReceipts.map(receipt => receipt.revision), foreignPredecessorRefused: true };
        if (secondaryCivicServices) {
          temperate.services = [];
          for (const [index, name] of ['service', 'secondService'].entries()) {
            const { plan } = thirdStage[name].candidate;
            const proof = index === 0 ? thirdEvidence.road.service : thirdEvidence.road.extension;
            const entrance = entranceWitness(plan.entrances[0], proof.exterior[0].from);
            await enterService(reopened, entrance);
            temperate.services.push({ canonicalId: plan.canonicalId, entrance, revision: thirdReceipts[index + 2].revision,
              placement: JSON.parse(thirdReceipts[index + 2].outcome).placement });
          }
        }
        if (thirdResidences.length) {
          temperate.residences = [];
          for (const [index, { proof, neighborhood }] of thirdResidences.entries()) {
            const { plan } = neighborhood[0];
            const entrance = entranceWitness(plan.entrances[0], proof.replay.buildings[0].exteriorWalk.from);
            await enterService(reopened, entrance);
            const supports = (proof.approachFill ?? []).flatMap(({ x, z, fromY, toYExclusive }) =>
              Array.from({ length: toYExclusive - fromY }, (_, offset) => [x, fromY + offset, z]));
            assert.ok(await reopened.evaluate(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 3), supports));
            const receipt = thirdReceipts[index + 4];
            temperate.residences.push({ canonicalId: plan.canonicalId, entrance, supports, revision: receipt.revision,
              placements: JSON.parse(receipt.outcome).placements });
          }
        }
      }
      if (mapped.length) {
        const { id, label } = mapped.at(-1);
        await showCivicLandmark(reopened, id, label);
        await reopened.close();
        reopened = await openApp();
        await expectHost(reopened, 'active');
        for (const marker of mapped) assert.deepEqual(await readCivicLandmark(reopened, marker.id), [marker]);
      }
      const nativeCold = await setup.evaluate(() => window.fixture.secondaryRecovered());
      assert.equal(nativeCold, true);
      assert.equal(await setup.evaluate(() => window.fixture.townHistory()), priorTownHistory);
      await reopened.close();
      assert.deepEqual(await setup.evaluate(record => window.fixture.commitPrimary(record), dualStage),
        { ok: true, replayed: true, receipt: forestReceipt });
      if (thirdStage) {
        assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryRoad(args),
          { record: thirdStage.paved, predecessor: thirdReceipts[0].request }),
        { ok: true, replayed: true, receipt: thirdReceipts[1] });
        if (thirdResidences.length) {
          const predecessors = thirdReceipts.slice(0, -1).map(receipt => receipt.request);
          assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryExtension(args),
            { record: thirdResidences.at(-1).record, predecessors }),
          { ok: true, replayed: true, receipt: thirdReceipts.at(-1) });
        } else if (secondaryCivicServices) {
          const predecessors = thirdReceipts.slice(0, -1).map(receipt => receipt.request);
          assert.deepEqual(await setup.evaluate(args => window.fixture.commitSecondaryService(args),
            { record: thirdStage.secondService.record, predecessors }),
          { ok: true, replayed: true, receipt: thirdReceipts.at(-1) });
        }
      }
      assert.equal(await setup.evaluate(() => window.fixture.secondaryRecovered()), true);
      forest = { site: forestReceipt.claim, placementSha256: dualEvidence.placementSha256,
        revision: forestReceipt.revision, entrance: forestEntrance, exactColdWorld: nativeCold,
        priorTownHistoryPreserved: true, finalizedRetry: true };
    }
    const cold = await state();
    assert.equal(cold.privatePrimary, saved.privatePrimary);
    assert.equal(cold.ordinaryPrimary, 'ordinary-seed sentinel');
    assert.equal(cold.witness, false);
    if (snow) {
      await reopened.close();
      assert.deepEqual(await setup.evaluate(() => window.fixture.commitPrimary()),
        { ok: true, replayed: true, receipt: primaryReceipt });
      if (snowTavernReceipt) assert.deepEqual(await commitSnowTavern(),
        { ok: true, replayed: true, receipt: snowTavernReceipt });
      if (snowRoadReceipt) assert.deepEqual(await commitSnowRoad(),
        { ok: true, replayed: true, receipt: snowRoadReceipt });
      for (const [index, receipt] of snowExtensionReceipts.entries()) assert.deepEqual(await commitSnowExtension(index),
        { ok: true, replayed: true, receipt });
      snow.exactReceiptRetry = true;
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release,
      chromium: browser.version(), seed, ...identity, placementSha256: sha256, entrance, supports,
      placementReceiptRevision: 1, exactColdWorld: true, ...(snowFocused ? {} : { originalDoorReached: true }),
      ...(residence ? { residence } : {}), ...(duneflutePaving ? { road: duneflutePaving } : {}),
      ...(snow ? { snow } : {}), ...(innkeeper ? { innkeeper } : {}), ...(forest ? { forest } : {}), ...(temperate ? { temperate } : {}),
      ...(mapped.length ? { mapDiscovery: { markers: mapped, coldExact: true } } : {}) }, null, 2));
  } else if (canonical) {
    const rosterSidecars = () => setup.evaluate(() => window.fixture.rosterSidecars());
    const before = await rosterSidecars();
    if (copiedRoster) {
      assert.equal(before.primary, before.ordinaryBackup);
      assert.equal(before.backup, before.ordinaryBackup);
      assert.notEqual(before.ordinary, before.ordinaryBackup);
      assert.equal(createHash('sha256').update(before.ordinary).digest('hex'), adoption.copyProof.ordinaryPrimarySha256);
      const competing = await openApp();
      await expectHost(competing, 'busy');
      assert.equal(await competing.evaluate(() => typeof window.__mythwroughtTest), 'undefined');
      await competing.close();
    } else {
      assert.equal(before.primary, 'retired legacy primary sentinel');
      assert.equal(before.ordinary, 'ordinary creature primary sentinel');
    }
    assert.ok(before.backup);
    assert.equal(adoption.revision, 2);
    const starterSpecies = fiberLure ? 'zombie' : 'goblin';
    const starterName = fiberLure ? 'Zombie' : 'Goblin';
    if (natural && !reedRod) assert.deepEqual(adoption.starterBirth, { id: adoption.id, species: starterSpecies, origin: adoption.point,
      homeChunk: fiberLure ? '6,5,-4' : '6,6,-4', observer: fiberLure ? [104.5, -59, 88.5] : [96.5, -65, 104.5], worldRevision: 0 });
    if (reedRod) {
      const expectedBirths = rodRoute.births.flatMap((row, index) => row.stance ? [{ ...row, id: 'mob-50-' + (index + 1) }] : []);
      assert.equal(adoption.starterBirths.length, expectedBirths.length);
      for (const [index, birth] of adoption.starterBirths.entries()) {
        const { id, species, origin, observer, region } = expectedBirths[index];
        assert.deepEqual(birth, { id, species, origin, observer,
          worldRevision: 0, homeChunk: [region.cx, region.cz, region.section].join(',') });
      }
    }
    async function aimAtRodTarget(page, target) {
      await page.evaluate(({ stance, aim }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...stance);
        game.aimAtStagedPoint(...aim);
      }, target);
      await page.waitForFunction(id => {
        const game = window.__mythwroughtTest;
        return game.m5ObservedPose().onGround && game.mobRoster().some(actor => actor.id === id);
      }, target.id);
    }
    async function expectProjected(page) {
      if (reedRod) await aimAtRodTarget(page, adoption.rodTargets[0]);
      else if (natural) await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), fiberLure ? [104, -60, 92] : [104, -61, 98]);
      await page.waitForFunction(id => window.__mythwroughtTest.mobRoster().some(actor => actor.id === id), adoption.id);
      const actor = await page.evaluate(({ id, point, fiberLure, reedRod }) => {
        const game = window.__mythwroughtTest;
        if (fiberLure) game.aimAtStagedPoint(point[0], point[1] + .8, point[2]);
        else if (!reedRod) game.aimAt(...point.map(Math.floor));
        return { status: game.mobStatus(), actor: game.mobRoster().find(actor => actor.id === id) };
      }, { ...adoption, fiberLure, reedRod });
      assert.equal(actor.status.projection, 'uni-committed');
      assert.equal(actor.status.readonly, true);
      assert.equal(actor.status.damaged, false);
      const firstTarget = adoption.rodTargets?.[0];
      assert.deepEqual(actor.actor, { id: adoption.id, species: natural ? starterSpecies : 'glownewt',
        position: firstTarget?.position ?? adoption.point, state: firstTarget?.state ?? 'idle' });
      await page.waitForFunction(() => Number(document.querySelector('#scene').dataset.mobDrawCalls) > 0);
      return actor.actor;
    }
    const actor = await expectProjected(first);
    let active = first, hit, interruptions, cohortResult, handcraft, confirmedDamage;
    const combatState = (id = adoption.id) => setup.evaluate(id => window.fixture.combatState(id), id);
    const waitCombat = page => page.waitForFunction(() => document.querySelector('#scene').dataset.civCombat === 'ready');
    const displayedHealth = page => page.evaluate(id => window.__mythwroughtTest.mobCommittedHealth(id), adoption.id);
    async function reopen(page, actorExpected = true) {
      await page.close();
      const opened = await openApp();
      await expectHost(opened, 'active');
      if (actorExpected) assert.deepEqual(await expectProjected(opened), actor);
      if (attack) await waitCombat(opened);
      return opened;
    }
    async function swing(page, expected) {
      const previous = await page.locator('#status').textContent();
      await page.locator('#dig').tap();
      const status = await page.waitForFunction(previous => {
        const text = document.querySelector('#status').textContent;
        return text !== previous && /(?:Hit|Defeated) (Goblin|Zombie|Skeleton|Giant Spider)|Creature attack is unavailable|Creature roster needs to reopen/.test(text) && text;
      }, previous);
      assert.equal(await status.jsonValue(), expected);
    }
    async function interrupt(page, source) {
      await armInterruptedWrite(page, source);
      await swing(page, 'Creature attack is unavailable');
      assert.equal(await page.evaluate(() => window.interruptedCombatSource), source);
      const state = await combatState();
      assert.equal(state.attackPending?.request.source, 'mob:starter-nonlethal-hit');
      return state;
    }
    if (attack) {
      await waitCombat(active);
      const aggregate = await combatState();
      assert.equal(aggregate.health, fiberLure ? 32 : 31);
      if (reedRod) {
        const id = 'artifice:recipe:reed-fishing-rod';
        const lootReceipts = new Map();
        await active.locator('#menu').tap();
        await active.locator('#advancedMenu > summary').tap();
        const panel = active.getByRole('region', { name: 'Inventory' });
        const craft = panel.getByRole('button', { name: 'Craft Reed Fishing Rod' });
        assert.equal(await craft.isDisabled(), true);
        await active.locator('#closeHelp').tap();
        for (const [index, target] of adoption.rodTargets.entries()) {
          console.error('Reed Fishing Rod ingredient from ' + target.id + ' ' + target.label);
          await aimAtRodTarget(active, target);
          const species = adoption.starterBirths[index].species;
          assert.equal((await combatState(target.id)).health, target.health);
          for (let health = target.health - 8; health > 0; health -= 8)
            await swing(active, 'Hit ' + target.label + ' · ' + health + ' health');
          const table = lootTables.find(candidate => candidate.sourceRef === species), claim = 'loot:' + target.id;
          const loot = resolvePreview(table, { authority: 'isolated-preview', sourceRef: species, claimId: claim,
            seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
          assert.ok(loot.ok && loot.awards.length > 0);
          await swing(active, 'Defeated ' + target.label + ' · ' + loot.awards.map(({ itemId, quantity }) =>
            quantity + ' × ' + itemId.split(':').at(-1).replaceAll('-', ' ')).join(', '));
          const defeated = await combatState(target.id);
          assert.equal(defeated.health, null);
          assert.equal(defeated.attackPending, null);
          assert.equal(defeated.lootReceipt.claim, claim);
          assert.deepEqual(JSON.parse(defeated.lootReceipt.outcome).awards, loot.awards);
          lootReceipts.set(target.id, defeated.lootReceipt);
        }
        const funded = await combatState();
        assert.deepEqual(funded.inventory.stock, { 'artifice:material:dry-twig': 4, 'artifice:material:plant-fiber': fishingKit ? 5 : 3,
          'artifice:material:flint-shard': 2 });
        assert.equal(funded.inventory.revision, fishingKit ? 5 : 4);
        assert.equal(funded.revision, fishingKit ? 53 : 44);
        const wraith = fishingKit ? await combatState('mob-50-5') : null;
        if (wraith) {
          assert.ok(wraith.health > 0);
          assert.equal(wraith.lootReceipt, undefined);
        }
        await active.locator('#menu').tap();
        await active.locator('#advancedMenu > summary').tap();
        assert.equal(await craft.isEnabled(), true);
        await craft.tap();
        await panel.getByText('Crafted Reed Fishing Rod.', { exact: true }).waitFor();
        assert.equal(await craft.isDisabled(), true);
        const rod = await combatState();
        assert.equal(rod.revision, fishingKit ? 54 : 45);
        assert.equal(rod.inventory.revision, fishingKit ? 6 : 5);
        const leftovers = { 'artifice:material:dry-twig': 1, 'artifice:material:flint-shard': 1,
          'artifice:tool:reed-fishing-rod': 1 };
        assert.deepEqual(rod.inventory.stock, fishingKit ? { ...leftovers, 'artifice:material:plant-fiber': 2 } : leftovers);
        assert.equal(rod.priorDigest, aggregate.priorDigest);
        assert.equal(rod.rodReceipt.request.source, id);
        assert.equal(rod.receipts.filter(source => source === id).length, 1);
        assert.equal(JSON.parse(rod.rodReceipt.request.evidence).elapsedTicks, 20);
        hit = rod;
        const visible = ['1 × Dry Twig', '1 × Flint Shard', '1 × Reed Fishing Rod'];
        if (fishingKit) {
          const lure = panel.getByRole('button', { name: 'Craft Fiber Lure' });
          const lureId = 'artifice:recipe:fiber-lure';
          assert.equal(await lure.isEnabled(), true);
          await lure.tap();
          await panel.getByText('Crafted Fiber Lure.', { exact: true }).waitFor();
          assert.equal(await lure.isDisabled(), true);
          hit = await combatState();
          assert.equal(hit.revision, 55);
          assert.equal(hit.inventory.revision, 7);
          assert.deepEqual(hit.inventory.stock, { ...leftovers, 'artifice:consumable:fiber-lure': 1 });
          assert.equal(hit.priorDigest, aggregate.priorDigest);
          assert.deepEqual(hit.rodReceipt, rod.rodReceipt);
          assert.equal(hit.lureReceipt.request.source, lureId);
          assert.equal(hit.receipts.filter(source => source === lureId).length, 1);
          assert.equal(JSON.parse(hit.lureReceipt.request.evidence).elapsedTicks, 5);
          visible.push('1 × Fiber Lure');
        }
        for (const label of visible) assert.ok(await panel.getByText(label, { exact: true }).isVisible());
        await active.close();
        active = await openApp();
        await expectHost(active, 'active');
        await waitCombat(active);
        assert.deepEqual(await combatState(), hit);
        for (const [actorId, receipt] of lootReceipts) assert.deepEqual((await combatState(actorId)).lootReceipt, receipt);
        if (wraith) {
          const reopenedWraith = await combatState('mob-50-5');
          assert.equal(reopenedWraith.health, wraith.health);
          assert.equal(reopenedWraith.lootReceipt, undefined);
        }
        await active.locator('#menu').tap();
        await active.locator('#advancedMenu > summary').tap();
        for (const label of visible) assert.ok(await active.getByRole('region', { name: 'Inventory' })
          .getByText(label, { exact: true }).isVisible());
        let fishing;
        if (fishingAction) {
          const shore = [2596, 8, 506], cell = [2598, 6, 509];
          const savedBeforeFishing = await setup.evaluate(() => window.fixture.sourceDigest());
          await active.getByRole('button', { name: 'Equip Fishing Kit' }).tap();
          await active.locator('#closeHelp').tap();
          await active.evaluate(({ shore, cell }) => {
            const game = window.__mythwroughtTest;
            game.teleportCave(...shore, { offsetZ: .59791635526386 });
            game.aimAt(...cell);
          }, { shore, cell });
          await active.waitForFunction(() => {
            const game = window.__mythwroughtTest;
            return game.m5ObservedPose().onGround && game.block(2598, 6, 509) === 76;
          });
          const cast = active.getByRole('button', { name: 'Cast', exact: true });
          await active.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAt(x - 4, feet, z), shore);
          await cast.click();
          await active.getByText('Fishing needs an equipped kit and a clear view of nearby natural water', { exact: true }).waitFor();
          await active.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), cell);
          // The resident source enters through the native streamed owner, not
          // through the collision getter that can see unstreamed terrain.
          const owner = runtimeMeshKey(Math.floor(cell[0] / 16), Math.floor(cell[2] / 16), runtimeSectionForY(cell[1]));
          await active.waitForFunction(owner => window.__mythwroughtTest.m5ObservedPose().onGround &&
            window.__mythwroughtTest.snapshot().chunks.includes(owner), owner);
          const reel = await cast.evaluate(button => new Promise(resolve => {
            const status = document.querySelector('#status');
            const observer = new MutationObserver(() => {
              if (button.getAttribute('aria-label') === 'Reel in') {
                observer.disconnect();
                clearTimeout(timeout);
                button.click();
                resolve(status.textContent);
              }
            });
            const timeout = setTimeout(() => {
              observer.disconnect();
              resolve(status.textContent);
            }, 8000);
            observer.observe(button, { attributes: true, attributeFilter: ['aria-label'] });
            button.click();
          }));
          assert.equal(reel, fishingSettlement ? 'Verifying catch' : 'Successful reel · catch settlement pending');
          const review = await active.evaluate(() => window.__mythwroughtTest.civFishingReview());
          assert.deepEqual(review, { version: 'harvest-activity-v1', world: 'world:180', profile: identity.generator, actor: 'civ-builder',
            attempt: review.attempt, source: 'oasis:civ-host-fixture:180:2598:6:509', kind: 'fishing', cell,
            expectedRevision: review.expectedRevision, outcome: 'catch-request' });
          assert.match(review.attempt, /^private-fishing:[0-9a-f-]{36}$/);
          assert.ok(Number.isSafeInteger(review.expectedRevision));
          if (fishingSettlement) {
            await active.getByText('Caught Oasis Perch', { exact: true }).waitFor();
            const settled = await combatState();
            assert.equal(settled.revision, hit.revision + 1);
            assert.equal(settled.inventory.revision, hit.inventory.revision + 1);
            assert.deepEqual(settled.inventory.stock, { ...leftovers, 'artifice:material:oasis-perch': 1 });
            assert.deepEqual(settled.receipts, [...hit.receipts, 'harvest:fishing:oasis-perch']);
            assert.deepEqual(settled.fishingCatch, { source: review.source, rodWear: 1 });
            assert.deepEqual(JSON.parse(settled.fishingReceipt.request.evidence), review);
            assert.equal(settled.fishingReceipt.claim, review.source);
            assert.deepEqual(settled.rodReceipt, hit.rodReceipt);
            assert.deepEqual(settled.lureReceipt, hit.lureReceipt);
            hit = settled;
            visible.splice(visible.indexOf('1 × Fiber Lure'), 1, '1 × Oasis Perch');
          } else assert.deepEqual(await combatState(), hit);
          assert.deepEqual(await setup.evaluate(() => window.fixture.sourceDigest()), savedBeforeFishing);
          await active.close();
          active = await openApp();
          await expectHost(active, 'active');
          await waitCombat(active);
          await active.getByRole('button', { name: 'Mine targeted block' }).waitFor();
          assert.equal(await active.evaluate(() => window.__mythwroughtTest.civFishingReview()), null);
          assert.deepEqual(await combatState(), hit);
          if (fishingSettlement) {
            await active.locator('#menu').tap();
            await active.locator('#advancedMenu > summary').tap();
            const inventory = active.getByRole('region', { name: 'Inventory' });
            assert.ok(await inventory.getByText('1 × Oasis Perch', { exact: true }).isVisible());
            assert.equal(await inventory.getByText('1 × Fiber Lure', { exact: true }).count(), 0);
          }
          fishing = { shore, review, turnRefused: true, physicalSaveUnchanged: true, coldReopenHasNoActiveCast: true,
            ...(fishingSettlement ? { receipt: hit.fishingReceipt, baitConsumed: true, rodWear: hit.fishingCatch.rodWear,
              coldCatchPreserved: true } : { inventoryUnchanged: true }) };
        }
        handcraft = { births: adoption.starterBirths, before: funded.inventory.stock, after: hit.inventory.stock,
          receipt: hit.rodReceipt, lootReceipts: [...lootReceipts.values()], visibleInventory: visible,
          ...(fishingKit ? { lureReceipt: hit.lureReceipt, unrelatedWraithHealth: wraith.health } : {}),
          ...(fishing ? { fishing } : {}) };
      } else if (recovery) {
        const damageHistory = () => setup.evaluate(() => window.fixture.canonicalDamage());
        const pending = await interrupt(active, 'mob:starter-nonlethal-hit');
        assert.deepEqual(pending, { ...aggregate, revision: 3, attackPending: pending.attackPending,
          receipts: [...aggregate.receipts, 'mob:attack-reserve'] });
        assert.deepEqual(await damageHistory(), []);
        active = await reopen(active);
        assert.equal(await displayedHealth(active), 31);
        const cancelled = await combatState();
        assert.deepEqual(cancelled, { ...pending, revision: 4, attackPending: null,
          receipts: [...pending.receipts, 'mob:attack-clear'], clearStatuses: ['cancelled'] });
        assert.deepEqual(await damageHistory(), []);

        const committed = await interrupt(active, 'mob:attack-clear');
        assert.deepEqual(committed, { ...cancelled, revision: 6, attackPending: committed.attackPending, health: 23,
          receipts: [...cancelled.receipts, 'mob:attack-reserve', 'mob:starter-nonlethal-hit'] });
        assert.deepEqual(await damageHistory(), []);
        active = await reopen(active);
        assert.equal(await displayedHealth(active), 23);
        const reconciled = await combatState();
        assert.deepEqual(reconciled, { ...committed, revision: 7, attackPending: null,
          receipts: [...committed.receipts, 'mob:attack-clear'], clearStatuses: ['cancelled', 'committed'] });
        const [recoveredDamage] = await damageHistory();
        const { hitId } = JSON.parse(committed.attackPending.request.evidence);
        assert.deepEqual(recoveredDamage, { actorId: 'civ-builder', targetId: adoption.id, hitId,
          healthRevision: 6, appliedDamage: 8, permanentDefeat: false });

        await swing(active, 'Hit Goblin · 15 health');
        assert.equal(await displayedHealth(active), 15);
        hit = await combatState();
        assert.deepEqual(hit, { ...reconciled, revision: 10, health: 15,
          receipts: [...reconciled.receipts, 'mob:attack-reserve', 'mob:starter-nonlethal-hit', 'mob:attack-clear'],
          clearStatuses: ['cancelled', 'committed', 'committed'] });
        const confirmed = await damageHistory();
        assert.equal(confirmed.length, 2);
        const [firstHit, secondHit] = confirmed;
        assert.deepEqual(firstHit, recoveredDamage);
        assert.notEqual(secondHit.hitId, firstHit.hitId);
        assert.deepEqual(secondHit, { ...firstHit, hitId: secondHit.hitId, healthRevision: 9 });
        interruptions = { pending, cancelled, committed, reconciled, confirmed };
      } else if (terminalCombat) {
        const awardLabel = fiberLure ? '2 × Plant Fiber' : '2 × Dry Twig';
        let inventoryLabels = [awardLabel];
        assert.equal(await active.locator('#civInventoryEmpty').textContent(), 'No items yet.');
        assert.equal(await active.locator('#civInventory button:enabled').count(), 0);
        for (const health of [aggregate.health - 8, aggregate.health - 16, aggregate.health - 24]) {
          await swing(active, `Hit ${starterName} · ${health} health`);
          assert.equal(await displayedHealth(active), health);
          assert.equal((await combatState()).inventory, undefined);
        }
        const table = lootTables.find(candidate => candidate.sourceRef === starterSpecies);
        const claim = 'loot:' + adoption.id;
        const loot = resolvePreview(table, { authority: 'isolated-preview', sourceRef: starterSpecies, claimId: claim,
          seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
        assert.ok(loot.ok && loot.awards.length > 0);
        await swing(active, `Defeated ${starterName} · ` + loot.awards.map(({ itemId, quantity }) =>
          quantity + ' × ' + itemId.split(':').at(-1).replaceAll('-', ' ')).join(', '));
        assert.equal(await displayedHealth(active), null);
        hit = await combatState();
        assert.equal(hit.revision, 14);
        assert.equal(hit.health, null);
        assert.equal(hit.attackPending, null);
        assert.equal(hit.priorDigest, aggregate.priorDigest);
        assert.equal(hit.lootReceipt.claim, claim);
        assert.equal(hit.lootReceipt.revision, 13);
        assert.deepEqual(JSON.parse(hit.lootReceipt.outcome).awards, loot.awards);
        assert.equal(hit.inventory.revision, 1);
        assert.deepEqual(hit.inventory.stock, Object.fromEntries(loot.awards.map(({ itemId, quantity }) => [itemId, quantity])));
        assert.deepEqual(hit.receipts.slice(-3), ['mob:attack-reserve', 'mob:starter-lethal-hit', 'mob:attack-clear']);
        assert.equal(hit.receipts.filter(source => source === 'mob:starter-lethal-hit').length, 1);
        const readDamage = () => setup.evaluate(() => window.fixture.canonicalDamage());
        const confirmed = await readDamage();
        assert.deepEqual(confirmed.map(entry => entry.healthRevision), [4, 7, 10, 13]);
        assert.deepEqual(confirmed.map(entry => entry.appliedDamage), [8, 8, 8, aggregate.health - 24]);
        assert.ok(confirmed.every(entry => entry.targetId === adoption.id));
        assert.deepEqual(confirmed.map(entry => entry.permanentDefeat), [false, false, false, true]);
        confirmedDamage = confirmed;
        async function expectInventory(page) {
          await page.locator('#menu').tap();
          await page.locator('#advancedMenu > summary').tap();
          const panel = page.getByRole('region', { name: 'Inventory' });
          assert.equal(await panel.getByRole('listitem').count(), inventoryLabels.length);
          for (const label of inventoryLabels) assert.ok(await panel.getByText(label, { exact: true }).isVisible());
          assert.equal(await panel.locator('#civInventoryEmpty').isVisible(), false);
        }
        await expectInventory(active);
        if (fiberLure) {
          const panel = active.getByRole('region', { name: 'Inventory' });
          const craft = panel.getByRole('button', { name: 'Craft Fiber Lure' });
          assert.deepEqual(hit.inventory.stock, { 'artifice:material:plant-fiber': 2 });
          assert.equal(await craft.isEnabled(), true);
          await craft.tap();
          await panel.getByText('Crafted Fiber Lure.', { exact: true }).waitFor();
          assert.equal(await craft.isDisabled(), true);
          const crafted = await combatState();
          assert.deepEqual(crafted.inventory.stock, { 'artifice:consumable:fiber-lure': 1 });
          assert.equal(crafted.inventory.revision, 2);
          assert.equal(crafted.revision, 15);
          assert.equal(crafted.priorDigest, hit.priorDigest);
          assert.deepEqual(crafted.lootReceipt, hit.lootReceipt);
          assert.equal(crafted.lureReceipt.revision, 15);
          assert.equal(JSON.parse(crafted.lureReceipt.request.evidence).elapsedTicks, 5);
          inventoryLabels = ['1 × Fiber Lure'];
          handcraft = { before: hit.inventory.stock, after: crafted.inventory.stock, receipt: crafted.lureReceipt,
            visibleInventory: inventoryLabels };
          hit = crafted;
        }
        if (starterCohort) {
          const second = { id: 'mob-50-2', species: 'zombie', origin: [105.5, -60, 93.5], homeChunk: '6,5,-4',
            observer: [104.5, -59, 88.5], worldRevision: 0 };
          assert.deepEqual(adoption.starterBirths, [adoption.starterBirth, second]);
          await active.locator('#closeHelp').tap();
          await active.evaluate(({ origin }) => {
            const game = window.__mythwroughtTest;
            game.teleportCave(104, -60, 92);
            game.aimAtStagedPoint(origin[0], origin[1] + .8, origin[2]);
          }, second);
          await active.waitForFunction(id => window.__mythwroughtTest.mobRoster().some(entry => entry.id === id), second.id);
          assert.equal((await combatState(second.id)).health, 32);
          for (const health of [24, 16, 8]) await swing(active, 'Hit Zombie · ' + health + ' health');
          const originalTable = lootTables.find(candidate => candidate.sourceRef === second.species);
          const award = resolvePreview(originalTable, { authority: 'isolated-preview', sourceRef: second.species,
            claimId: 'loot:' + second.id, seed: 'seed-' + (seed >>> 0).toString(36) }, known, mobIds);
          assert.ok(award.ok && award.awards.length > 0);
          await swing(active, 'Defeated Zombie · ' + award.awards.map(({ itemId, quantity }) =>
            quantity + ' × ' + itemId.split(':').at(-1).replaceAll('-', ' ')).join(', '));
          const final = await combatState(second.id);
          assert.equal(final.revision, 26);
          assert.equal(final.health, null);
          assert.equal(final.attackPending, null);
          assert.equal(final.inventory.revision, 2);
          assert.equal(final.priorDigest, aggregate.priorDigest);
          const stock = { ...hit.inventory.stock };
          for (const { itemId, quantity } of award.awards) stock[itemId] = (stock[itemId] ?? 0) + quantity;
          assert.deepEqual(final.inventory.stock, stock);
          assert.deepEqual(JSON.parse(final.lootReceipt.outcome).awards, award.awards);
          assert.equal(final.lootReceipt.revision, 25);
          assert.equal(final.receipts.filter(source => source === 'mob:starter-lethal-hit').length, 2);
          const cohortDamage = await readDamage();
          assert.deepEqual(cohortDamage.slice(0, confirmedDamage.length), confirmedDamage);
          const secondDamage = cohortDamage.slice(confirmedDamage.length);
          assert.deepEqual(secondDamage.map(entry => entry.healthRevision), [16, 19, 22, 25]);
          assert.deepEqual(secondDamage.map(entry => entry.appliedDamage), [8, 8, 8, 8]);
          assert.ok(secondDamage.every(entry => entry.targetId === second.id));
          assert.deepEqual(secondDamage.map(entry => entry.permanentDefeat), [false, false, false, true]);
          confirmedDamage = cohortDamage;
          const afterFirst = await combatState();
          assert.deepEqual(afterFirst.lootReceipt, hit.lootReceipt);
          inventoryLabels = Object.entries(stock).map(([id, quantity]) =>
            quantity + ' × ' + materialCatalog.find(item => item.id === id).name);
          await expectInventory(active);
          cohortResult = { births: adoption.starterBirths, second: final, visibleInventory: inventoryLabels, earlierLootPreserved: true };
          hit = afterFirst;
          if (starterHandcraft) {
            const panel = active.getByRole('region', { name: 'Inventory' });
            const craft = panel.getByRole('button', { name: 'Craft Splitwood Slat' });
            assert.equal(await craft.isEnabled(), true);
            await craft.tap();
            await panel.getByText('Crafted Splitwood Slat.', { exact: true }).waitFor();
            assert.equal(await craft.isDisabled(), true);
            inventoryLabels = ['1 × Dry Twig', '1 × Splitwood Slat'];
            for (const label of inventoryLabels) assert.ok(await panel.getByText(label, { exact: true }).isVisible());
            const crafted = await combatState(second.id);
            assert.deepEqual(crafted.inventory.stock, { 'artifice:material:dry-twig': 1, 'artifice:material:splitwood-slat': 1 });
            assert.equal(crafted.inventory.revision, 3);
            assert.equal(crafted.revision, 27);
            assert.equal(crafted.priorDigest, aggregate.priorDigest);
            assert.deepEqual(crafted.lootReceipt, final.lootReceipt);
            assert.equal(crafted.receipts.filter(source => source === 'artifice:recipe:splitwood-slat').length, 1);
            assert.equal(crafted.craftReceipt.revision, 27);
            assert.equal(JSON.parse(crafted.craftReceipt.request.evidence).elapsedTicks, 9);
            hit = await combatState();
            assert.deepEqual(hit.lootReceipt, afterFirst.lootReceipt);
            cohortResult.second = crafted;
            handcraft = { before: stock, after: crafted.inventory.stock, receipt: crafted.craftReceipt, visibleInventory: inventoryLabels };
            if (materialHandcraft) {
              const peg = panel.getByRole('button', { name: 'Craft Wooden Peg' });
              assert.equal(await panel.getByRole('button', { name: /^Craft / }).count(), 10);
              assert.equal(await peg.isEnabled(), true);
              assert.equal(await panel.getByRole('button', { name: 'Craft Flint Flake' }).isDisabled(), true);
              await armInterruptedWrite(active, 'artifice:recipe:wooden-peg');
              await peg.tap();
              await panel.getByText('Crafting could not complete.', { exact: true }).waitFor();
              assert.equal(await active.evaluate(() => window.interruptedCombatSource), 'artifice:recipe:wooden-peg');
              assert.deepEqual(await combatState(second.id), crafted);
              assert.equal(await peg.isEnabled(), true);

              await peg.tap();
              await panel.getByText('Crafted Wooden Peg.', { exact: true }).waitFor();
              inventoryLabels = ['1 × Splitwood Slat', '2 × Wooden Peg'];
              for (const label of inventoryLabels) assert.ok(await panel.getByText(label, { exact: true }).isVisible());
              assert.equal(await peg.isDisabled(), true);
              const pegged = await combatState(second.id);
              assert.deepEqual(pegged.inventory.stock, { 'artifice:material:splitwood-slat': 1, 'artifice:material:wooden-peg': 2 });
              assert.equal(pegged.inventory.revision, 4);
              assert.equal(pegged.revision, 28);
              assert.deepEqual(pegged.craftReceipt, crafted.craftReceipt);
              assert.deepEqual(pegged.lootReceipt, crafted.lootReceipt);
              assert.equal(pegged.priorDigest, crafted.priorDigest);
              assert.equal(pegged.receipts.filter(source => source === 'artifice:recipe:wooden-peg').length, 1);
              assert.equal(pegged.pegReceipt.revision, 28);
              assert.equal(JSON.parse(pegged.pegReceipt.request.evidence).elapsedTicks, 5);
              hit = await combatState();
              assert.deepEqual(hit.lootReceipt, afterFirst.lootReceipt);
              cohortResult.second = pegged;
              handcraft.woodenPeg = { failedCommitPreservedInventory: true, before: crafted.inventory.stock, after: pegged.inventory.stock,
                receipt: pegged.pegReceipt, visibleInventory: inventoryLabels };
            }
          }
        }
        await active.close();
        active = await openApp();
        await expectHost(active, 'active');
        await waitCombat(active);
        assert.equal(await active.evaluate(id => window.__mythwroughtTest.mobPersistedRoster().some(actor => actor.id === id), adoption.id), false);
        assert.deepEqual(await combatState(), hit);
        if (cohortResult) assert.deepEqual(await combatState(cohortResult.births[1].id), cohortResult.second);
        await expectInventory(active);
      } else {
        await swing(active, 'Hit Goblin · 23 health');
        assert.equal(await displayedHealth(active), 23);
        hit = await combatState();
        assert.deepEqual(hit, { ...aggregate, revision: 5, attackPending: null, health: 23,
          receipts: [...aggregate.receipts, 'mob:attack-reserve', 'mob:starter-nonlethal-hit', 'mob:attack-clear'],
          clearStatuses: ['committed'] });
        active = await reopen(active);
        assert.equal(await displayedHealth(active), 23);
        assert.deepEqual(await combatState(), hit);
      }
    } else {
      active = await reopen(active);
    }
    let earnings;
    if (productionFunding) {
      const sourceRequest = handcraft.receipt.request;
      const terms = { merchantId: 'fixture:merchant', itemId: 'artifice:material:dry-twig', currencyRef: 'fixture:currency',
        catalogRevision: 'fixture:catalog:1', valuationRevision: 'fixture:valuation:1', stockPolicyRevision: 'fixture:stock:1',
        stockCapacity: 10, stock: 0, playerFunds: 0, merchantFunds: 0, items: 0,
        productionFunding: { recipeId: sourceRequest.source, fundRef: 'fixture:production-treasury', revision: 'fixture:production:1',
          units: 50, treasury: 100 } };
      const openFunding = page => page.evaluate(async terms => {
        window.fixtureFunding = await window.__mythwroughtTest.openProductionFunding(terms);
      }, terms);
      const fund = (page, request) => page.evaluate(request => window.fixtureFunding.fund(request), request);
      const readFunds = page => page.evaluate(async () => {
        const state = await window.fixtureFunding.read();
        if (!state.ok) throw Error('Production funding state is unavailable');
        return state;
      });
      await openFunding(active);
      const prior = await readFunds(active);
      assert.equal(prior.revision, 0);
      assert.equal((await fund(active, { ...sourceRequest, evidence: 'different handcraft witness' })).reason,
        'unverified-production-receipt');
      assert.equal((await fund(active, { ...sourceRequest, expectedRevision: sourceRequest.expectedRevision - 1 })).reason,
        'unverified-production-receipt');
      assert.deepEqual(await readFunds(active), prior);
      const awarded = await fund(active, sourceRequest);
      assert.equal(awarded.ok, true, awarded.reason);
      assert.equal(awarded.receipt.revision, 1);
      const outcome = JSON.parse(awarded.receipt.outcome);
      assert.equal(outcome.sourceReceipt, handcraft.receipt.claim);
      assert.equal(outcome.units, 50);
      const funded = await readFunds(active);
      assert.deepEqual(JSON.parse(funded.state).economy, { wallet: 50, funds: 0, stock: 0, revision: 0, treasury: 50 });
      const beforeCold = await combatState();
      active = await reopen(active, false);
      await openFunding(active);
      assert.deepEqual(await readFunds(active), funded);
      assert.deepEqual(await fund(active, sourceRequest), { ok: true, replayed: true, receipt: awarded.receipt });
      assert.deepEqual(await combatState(), beforeCold);
      earnings = { fixtureTerms: true, outcome, treasury: 50, wallet: 50, receipt: awarded.receipt.revision,
        coldExactRecovery: true, sameCraftCannotFundTwice: true, nativeInventoryPreserved: true };
    }
    if (confirmedDamage) assert.deepEqual(await setup.evaluate(() => window.fixture.canonicalDamage()), confirmedDamage);
    assert.deepEqual(await rosterSidecars(), before);
    assert.ok((await state()).physicalRecovered);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await active.locator('meta[name="mythwrought-release"]').getAttribute('content'),
      ...(profileEvidence ? { generator: identity.generator, placementSha256: sha256 } : {}),
      chromium: browser.version(), seed, recordSha256: sha256, revision: adoption.revision, actor,
      nativeDrawOnColdReopen: !terminalCombat, canonicalReadOnly: true, legacyAndOrdinarySidecarsUnchanged: true,
      ...(copiedRoster ? { ordinaryCopy: adoption.copyProof, secondHostRefused: true } : {}),
      ...(natural ? { starterBirth: adoption.starterBirth,
        ...(!fiberLure && !reedRod ? { manualSpawnRefused: true, staleSourceRevoked: true } : {}) } : {}),
      ...(attack ? { nativeMineCommitted: true, coldHealth: terminalCombat ? null : 23, combat: hit } : {}),
      ...(terminalCombat ? { coldDefeatAndLootPreserved: true, visibleInventory: reedRod ? handcraft.visibleInventory :
        fiberLure ? '2 × Plant Fiber' : '2 × Dry Twig',
        inventoryUpdatedOnAwardAndReopen: true } : {}),
      ...(cohortResult ? { cohort: cohortResult } : {}),
      ...(handcraft ? { handcraft, handcraftReopened: true } : {}),
      ...(earnings ? { earnings } : {}),
      ...(recovery ? { interruptions, subsequentNativeMine: true } : {}),
      ...(confirmedDamage ? { confirmedDamage } : {}),
      physicalPlacementUnchanged: true }, null, 2));
  } else if (willowchoirStreet) {
    const { junction, firstBranchCobble } = willowchoirStreetEvidence;
    const sourceRoad = cityRoadEvidence.witness.connection.route;
    const near = sourceRoad[sourceRoad.findIndex(([x, , z]) => x === junction.x && z === junction.z) - 1];
    assert.ok(near);
    const oldCell = [junction.x, Math.floor(junction.feet), junction.z];
    const cells = [oldCell, firstBranchCobble];
    const readCobbles = page => page.evaluate(points => points.map(at => window.__mythwroughtTest.block(...at)), cells);
    assert.deepEqual(await readCobbles(first), [71, 71]);
    await first.bringToFront();
    await first.evaluate(at => window.__mythwroughtTest.teleportCave(...at), near);
    await first.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    async function walkCenter([x, y, z]) {
      const expected = [x + .5, y, z + .5];
      await first.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, y + 1.55, z), expected);
      await first.keyboard.down('w');
      try {
        return await first.waitForFunction(([x, y, z]) => {
          const game = window.__mythwroughtTest;
          const pose = game.m5ObservedPose();
          if (pose.onGround && Math.hypot(pose.x - x, pose.z - z) <= .2 && Math.abs(pose.feet - y) <= .04) return pose;
          game.aimAtStagedPoint(x, y + 1.55, z);
          return null;
        }, expected, { timeout: 20000 }).then(handle => handle.jsonValue());
      } catch (error) {
        const pose = await first.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
        throw Error('Stock movement missed the street junction at ' + JSON.stringify({ expected, pose }), { cause: error });
      } finally { await first.keyboard.up('w'); }
    }
    const splice = [junction.x, junction.feet, junction.z];
    const arrived = await walkCenter(splice);
    const branch = await walkCenter([firstBranchCobble[0], junction.feet, firstBranchCobble[2]]);
    const returned = await walkCenter(splice);
    const { glError, contextLost } = await first.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.equal(glError, 0);
    assert.equal(contextLost, false);
    const expected = await setup.evaluate(() => window.fixture.readNativeSave());
    await saveThroughMenu(first);
    await first.close();
    const reopened = await openApp();
    await expectHost(reopened, 'active');
    const cold = await setup.evaluate(() => window.fixture.readNativeSave());
    assert.equal(cold.base[0], expected.base[0]);
    assert.deepEqual(cold.pack2, expected.pack2);
    assert.deepEqual(await readCobbles(reopened), [71, 71]);
    assert.equal((await state()).witness, false);
    const release = await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content');
    await reopened.close();
    assert.deepEqual(await commitWillowchoirStreet(), { ok: true, replayed: true, receipt: willowchoirStreetReceipt });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release, chromium: browser.version(), ...identity, oldCell, newCell: firstBranchCobble,
      arrived, branch, returned, glError, contextLost, exactColdTerrainAndPack2: true,
      priorReceiptRevisions: willowchoirPredecessors.map(receipt => receipt.revision), receipt: willowchoirStreetReceipt,
      exactReceiptRetry: true }, null, 2));
  } else if (temperateCity) {
    const native = JSON.parse(await readFile(resolve(root, 'docs/developer-checkpoints/evidence/2026-12-04',
      'civ-' + cityProfile + '-temperate-city-native.json'), 'utf8'));
    const exactBefore = await setup.evaluate(ignore => window.fixture.sourceDigest(ignore), hillwoodDoorControl);
    await first.close();
    let reopened = await openApp();
    await expectHost(reopened, 'active');
    const [x, feet, z] = native.replay.exteriorWalk.from;
    const at = villageEvidence.door, cross = Math.floor(x) === at[0] ? 0 : 2;
    await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
    let residence, scholar, hingedDoor;
    const expectedCityReceipts = cityTheater ? [1, 2, 3, 4, 5] : firstCityService ? [1, 2, 3, 4] : [1, 2];
    if (cityResidence) {
      const { access: { from: [x, feet, z] }, doors: [at], digest } = extensionResult;
      const cross = Math.floor(x) === at[0] ? 0 : 2;
      await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
      const receipts = await setup.evaluate(() => window.fixture.extensionReceipts());
      assert.deepEqual(receipts, expectedCityReceipts);
      assert.equal(await setup.evaluate(useRoad => useRoad ? window.fixture.roadRecovered() :
        window.fixture.extensionRecovered(), cityRoad && !firstCityService), true);
      residence = { digest, door: at, receipts: receipts.slice(0, 2), predecessorReceiptExact: true };
      if (hillwoodDoorControl) {
        const result = await verifyHillwoodDoor(reopened, at);
        reopened = result.reopened;
        hingedDoor = result.evidence;
      }
    }
    if (hillwoodScholar) {
      const goal = [-1974.5, 9, -1070.5];
      const atStudy = await reopened.waitForFunction(() => {
        const game = window.__mythwroughtTest, citizen = game.hillwoodScholar?.();
        if (citizen?.intent !== 'study' || !citizen.actor?.grounded) return null;
        const gpu = game.mobAcceptanceSnapshot(citizen.actor.id);
        return gpu.tracked && gpu.drawn ? { ...citizen, awake: gpu.counts.awake, drawn: gpu.drawn,
          glError: gpu.glError, contextLost: gpu.contextLost } : null;
      }, undefined, { timeout: 105000 }).then(handle => handle.jsonValue());
      assert.equal(atStudy.id, 'citizen:hillwood:2026:scholar');
      assert.equal(atStudy.registrationRevision, 1);
      assert.equal(atStudy.placementRevision, 2);
      assert.ok(atStudy.actor.position.every((value, axis) => Math.abs(value - goal[axis]) < .13));
      assert.equal(atStudy.actor.state, 'idle');
      assert.ok(atStudy.awake <= 8);
      assert.equal(atStudy.glError, 0);
      assert.equal(atStudy.contextLost, false);
      await reopened.locator('#menu').click();
      const menuSave = await reopened.evaluate(() => window.__mythwroughtTest.hillwoodScholar());
      assert.equal(menuSave.intent, 'study');
      assert.deepEqual(menuSave.actor.position, atStudy.actor.position);
      await reopened.locator('#advancedMenu summary').click();
      await reopened.locator('#save').click();
      assert.equal(await reopened.locator('#status').textContent(), 'World edits verified and saved');
      await reopened.locator('#closeHelp').click();
      const originalDoorCells = [[-1978, 9, -1079], [-1978, 10, -1079], [-1976, 9, -1073], [-1976, 10, -1073]];
      assert.deepEqual(await reopened.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)),
        originalDoorCells), [67, 67, 67, 67]);
      scholar = { atStudy, menuSave, originalDoorCells };
    }
    if (street) {
      assert.equal(await reopened.evaluate(cell => window.__mythwroughtTest.block(...cell), street.cell), 71);
      await walkRoadStep(reopened);
    }
    let temple, theater, discovery, allegiance, devotion, attendant, guard, civicQuest, institutionMap;
    if (cityGuard) {
      const home = [-1961, 9, -1094], west = [-1969.5, 8.93, -1093.5];
      await reopened.evaluate(point => window.__mythwroughtTest.teleportCave(...point), home);
      const guardAtWest = await reopened.waitForFunction(() => {
        const game = window.__mythwroughtTest, citizen = game.cityGuard?.();
        if (citizen?.intent !== 'watch-west' || !citizen.actor?.grounded) return null;
        const gpu = game.mobAcceptanceSnapshot(citizen.actor.id);
        return gpu.tracked && gpu.drawn ? { ...citizen, awake: gpu.counts.awake, drawn: gpu.drawn,
          glError: gpu.glError, contextLost: gpu.contextLost } : null;
      }, undefined, { timeout: 105000 }).then(handle => handle.jsonValue());
      assert.equal(guardAtWest.id, 'citizen:city-street:2026:guard');
      assert.equal(guardAtWest.registrationRevision, 1);
      assert.equal(guardAtWest.placementRevision, 3);
      assert.ok(guardAtWest.actor.position.every((value, axis) => Math.abs(value - west[axis]) < .13));
      assert.equal(guardAtWest.actor.state, 'idle');
      assert.ok(guardAtWest.awake <= 8);
      assert.equal(guardAtWest.glError, 0);
      assert.equal(guardAtWest.contextLost, false);
      guard = { patrolDestination: guardAtWest, roadOwnerSeamCrossed: true };
      if (cityGuardResponse) {
        const hostile = await reopened.evaluate(() => {
          const game = window.__mythwroughtTest;
          game.teleportCave(-1968, 9, -1094);
          game.setOrientation(Math.PI / 2, 0);
          return game.mobAcceptanceFixture('goblin', { freeze: false, preserveCitizens: true });
        });
        const alert = await reopened.waitForFunction(id => {
          const guard = window.__mythwroughtTest.cityGuard();
          return guard?.intent === 'watch-threat' && guard.alert?.id === id ? guard : null;
        }, hostile.entityId, { timeout: 20000 }).then(handle => handle.jsonValue());
        assert.equal(alert.actor.id, guardAtWest.actor.id);
        assert.equal(alert.alert.species, 'goblin');
        assert.equal(alert.alert.post, 'watch-west');
        assert.ok(alert.actor.position.every((value, axis) => Math.abs(value - guardAtWest.actor.position[axis]) < .025));
        await reopened.waitForFunction(() => document.querySelector('#status').textContent === 'City guard spotted Goblin');
        const residentPassive = await reopened.evaluate(() => {
          const game = window.__mythwroughtTest;
          game.setOrientation(Math.PI / 2, 0);
          return game.mobAcceptanceFixture('sheep', { freeze: false, preserveCitizens: true });
        });
        const rejoinedPatrol = await reopened.waitForFunction(west => {
          const guard = window.__mythwroughtTest.cityGuard();
          return guard?.intent === 'patrol-east' && guard.actor?.grounded && guard.actor.position[0] > west + .4 ? guard : null;
        }, guardAtWest.actor.position[0], { timeout: 25000 }).then(handle => handle.jsonValue());
        assert.equal(rejoinedPatrol.actor.id, guardAtWest.actor.id);
        assert.equal(rejoinedPatrol.alert, undefined);
        guard.response = { hostile, alert, residentPassive, rejoinedPatrol, heldOriginalPost: true, ignoredPassive: true };
      }
    }
    async function enterCityService(fixture, evidence) {
      const entrances = fixture.builds[0].candidate.plan.entrances;
      const exterior = evidence.replay.buildings[0].exterior;
      for (const [i, { at, facing }] of entrances.entries()) {
        const [x, feet, z] = exterior[i].from;
        const cross = facing === 'east' || facing === 'west' ? 2 : 0;
        await enterService(reopened, { at, cross, lane: cross === 0 ? x : z, approach: [Math.floor(x), feet, Math.floor(z)] });
      }
      return entrances.map(({ at }) => at);
    }
    if (firstCityService) {
      temple = { id: cityServiceEvidence.id, digest: firstCityService.digest,
        doors: await enterCityService(cityService, cityServiceEvidence), receipts: [1, 2, 3, 4], exactEarlierReceipts: true };
    }
    if (cityTheater) {
      const landmark = 'willowcue-theater', label = 'Willowcue Lantern Playhouse';
      assert.deepEqual(await readCivicLandmark(reopened, landmark), []);
      theater = { id: cityTheaterEvidence.id, digest: additionalExtension.digest,
        doors: await enterCityService(followupFixture, cityTheaterEvidence), receipts: expectedCityReceipts,
        coldNativeAccess: true, exactEarlierReceipts: true };
      assert.deepEqual(await readCivicLandmark(reopened, landmark), []);
      const foyer = [-1919, 13, -1145], [x, y, z] = foyer;
      await reopened.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + 1.55, z + .5), foyer);
      await reopened.keyboard.down('w');
      try {
        await reopened.waitForFunction(([x, y, z]) => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z && Math.abs(pose.feet - y) < .025;
        }, foyer, { timeout: 20000 });
      } finally { await reopened.keyboard.up('w'); }
      const marker = { id: landmark, kind: 'institution', x: x + .5, y, z: z + .5, label };
      const [observed] = await readCivicLandmark(reopened, landmark, true);
      assert.deepEqual(observed, marker);
      await showCivicLandmark(reopened, landmark, label);
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
      assert.deepEqual(await readCivicLandmark(reopened, landmark), [marker]);
      theater.landmark = { marker, discoveredAtFoyer: true, coldExact: true };
      if (guard && templeCitizen) {
        // The new tab only projects registered citizens when their home streams.
        await reopened.evaluate(() => window.__mythwroughtTest.teleportCave(-1961, 9, -1094));
        const remounted = await reopened.waitForFunction(() => {
          const citizen = window.__mythwroughtTest.cityGuard?.();
          return citizen?.actor?.grounded ? citizen : null;
        }, undefined, { timeout: 30000 }).then(handle => handle.jsonValue());
        assert.equal(remounted.id, guard.patrolDestination.id);
        assert.equal(remounted.placementRevision, guard.patrolDestination.placementRevision);
        guard.remountedAfterTheater = true;
      }
    }
    const point = [-1957, 10, -1162], altarApproach = [-1957, 10, -1158];
    async function walkToAltar(page) {
      await page.evaluate(({ start, point }) => {
        const game = window.__mythwroughtTest;
        game.teleportCave(...start);
        game.aimAt(...point);
      }, { start: altarApproach, point });
      await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
      await page.keyboard.down('w');
      try {
        return await (await page.waitForFunction(() => window.__mythwroughtTest.willowchoirVisit(),
          undefined, { timeout: 20000 })).jsonValue();
      } finally { await page.keyboard.up('w'); }
    }
    if (willowchoirQuest) {
      const ask = page => page.getByRole('button', { name: 'Ask Hillwood Scholar about Willowchoir', exact: true });
      const report = page => page.getByRole('button', { name: 'Report to Hillwood Scholar', exact: true });
      const journal = page => page.getByRole('region', { name: 'Adventure journal' });
      const openJournal = page => page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
      const track = page => journal(page).getByRole('button', { name: 'Track quest', exact: true }).tap();
      const studyLandmark = 'hillwood-study';
      const readBytes = page => page.evaluate(async ({ scope, seed, generator }) => {
        const { civFixtureStorage } = await import(scope + 'src/civilization/game-host-fixture.mjs');
        const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
        const { databaseFactory } = civFixtureStorage(localStorage, indexedDB);
        return new Promise((resolve, reject) => {
          const open = databaseFactory.open(GAMEPLAY_DB);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
            const request = transaction.objectStore(GAMEPLAY_STORE).get(
              JSON.stringify(['world:' + seed, generator, 'civ-host-fixture-willowchoir-quest']));
            transaction.oncomplete = () => { db.close(); resolve(request.result); };
            transaction.onabort = () => { db.close(); reject(transaction.error); };
          };
        });
      }, { scope, seed, generator: identity.generator });
      async function speakAtStudy(page, action) {
        await page.evaluate(() => {
          const game = window.__mythwroughtTest;
          game.teleportCave(-1975, 9, -1072, { offsetX: .63 });
          game.aimAtStagedPoint(-1974.5, 9.9744, -1070.5);
        });
        const source = await page.waitForFunction(label => {
          const scholar = window.__mythwroughtTest.hillwoodScholar();
          const button = [...document.querySelectorAll('.world-context-actions button')].find(node => node.textContent === label);
          return scholar?.intent === 'study' && scholar.actor?.grounded &&
            button && !button.disabled && !button.closest('[hidden]') ? scholar : null;
        }, action === ask ? 'Ask Hillwood Scholar about Willowchoir' : 'Report to Hillwood Scholar',
        { timeout: 105000 }).then(handle => handle.jsonValue());
        assert.equal(source.id, 'citizen:hillwood:2026:scholar');
        assert.equal(source.intent, 'study');
        assert.equal(source.registrationRevision, 1);
        assert.equal(source.placementRevision, 2);
        await action(page).tap({ timeout: 105000 });
        return source;
      }
      assert.equal(await ask(reopened).isVisible(), false);
      assert.deepEqual(await readCivicLandmark(reopened, studyLandmark), []);
      const offer = await speakAtStudy(reopened, ask);
      await reopened.waitForFunction(() => document.querySelector('#status').textContent === 'A Visit to Willowchoir started');
      const initial = JSON.parse(await readBytes(reopened));
      assert.equal(initial.revision, 1);
      assert.equal(JSON.parse(initial.receipts[0].outcome).providerId, offer.id);
      const [studyMarker] = await readCivicLandmark(reopened, studyLandmark);
      assert.deepEqual(studyMarker, { id: studyLandmark, kind: 'institution', x: -1974.5, y: 9, z: -1070.5, label: 'Hillwood Study' });
      await openJournal(reopened);
      await journal(reopened).getByText('Read the original altar inscription at Willowchoir. — 0/1', { exact: true }).waitFor();
      await track(reopened);
      await reopened.getByText('Read the altar inscription at Willowchoir, then report to the Hillwood Scholar.', { exact: true }).waitFor();
      assert.equal(await reopened.locator('#explorationOverlay').isVisible(), false);
      assert.deepEqual(await readCivicLandmark(reopened, 'willowchoir'), []);
      await journal(reopened).getByRole('button', { name: 'Close' }).tap();
      const visit = await walkToAltar(reopened);
      assert.deepEqual(visit.point, point);
      assert.equal(visit.placementDigest, cityServiceEvidence.replay.stage.sha256);
      await reopened.getByRole('button', { name: 'Read inscription', exact: true }).tap();
      await reopened.waitForFunction(() => document.querySelector('#status').textContent ===
        'Inscription recorded · report to the Hillwood Scholar');
      const observed = JSON.parse(await readBytes(reopened));
      assert.equal(observed.revision, 2);
      const shrineReceipt = JSON.parse(observed.state).observed.templeReceipt;
      assert.equal(shrineReceipt.claim, 'civ:willowchoir-altar-visit');
      const verified = await reopened.evaluate(async request => {
        const owner = await window.__mythwroughtTest.openTempleDiscovery();
        return owner.recover(request);
      }, shrineReceipt.request);
      assert.deepEqual(verified, { ok: true, replayed: true, receipt: shrineReceipt });
      assert.equal(await report(reopened).isVisible(), false);
      await openJournal(reopened);
      await track(reopened);
      await reopened.locator('#explorationOverlay').waitFor();
      assert.equal(await journal(reopened).isVisible(), false);
      assert.equal(await reopened.locator('#navLandmarkList').inputValue(), studyLandmark);
      assert.equal(await reopened.locator('#navMarkerStatus').textContent(), 'Hillwood Study · X -1974.5 Y 9.0 Z -1070.5');
      await reopened.locator('#closeExploration').tap();
      const reported = await speakAtStudy(reopened, report);
      await reopened.waitForFunction(() => document.querySelector('#status').textContent === 'A Visit to Willowchoir completed');
      const raw = await readBytes(reopened), complete = JSON.parse(raw);
      assert.equal(complete.revision, 3);
      assert.equal(JSON.parse(complete.state).run.status, 'completed');
      assert.deepEqual(complete.receipts.slice(0, 2), observed.receipts);
      assert.equal(JSON.parse(complete.receipts[2].outcome).providerId, reported.id);
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
      await openJournal(reopened);
      await journal(reopened).getByRole('button', { name: 'Completed', exact: true }).tap();
      await journal(reopened).getByRole('heading', { name: 'A Visit to Willowchoir', exact: true }).waitFor();
      await journal(reopened).getByText('Read the original altar inscription at Willowchoir. — 1/1', { exact: true }).waitFor();
      assert.equal(await readBytes(reopened), raw);
      await journal(reopened).getByRole('button', { name: 'Close' }).tap();
      assert.equal(await ask(reopened).isVisible(), false);
      assert.equal(await report(reopened).isVisible(), false);
      assert.deepEqual(await readCivicLandmark(reopened, studyLandmark), [studyMarker]);
      assert.deepEqual(await setup.evaluate(() => window.fixture.extensionReceipts()), expectedCityReceipts);
      civicQuest = { offer, visit, reported, shrineReceipt, receipts: complete.receipts,
        studyMarker, activeTrackKeptAltarHidden: true, returnTrackOpenedStudy: true, exactColdStudyMarker: true,
        awayRefused: true, exactColdQuest: true, originalPlacementReceipts: true };
    }
    if (willowchoirMap) {
      const ask = page => page.getByRole('button', { name: 'Read inscription', exact: true });
      const readTemples = page => page.evaluate(async () => (await window.__mythwroughtTest.openTempleDiscovery()).read());
      const findWillowchoir = page => readCivicLandmark(page, 'willowchoir');
      assert.deepEqual(await findWillowchoir(reopened), []);
      const visit = await walkToAltar(reopened);
      assert.deepEqual(visit.point, point);
      const before = await readTemples(reopened);
      await armInterruptedWrite(reopened, 'divinity-discovery');
      await ask(reopened).tap();
      await reopened.getByText('The inscription could not be recorded. Try again.', { exact: true }).waitFor();
      assert.deepEqual(await readTemples(reopened), before);
      assert.deepEqual(await findWillowchoir(reopened), []);
      await ask(reopened).tap();
      await reopened.getByText('Discovered The Wandering Light', { exact: true }).waitFor();
      const savedDiscovery = await readTemples(reopened);
      assert.equal(savedDiscovery.revision, 1);
      assert.equal(JSON.parse(savedDiscovery.state).willowchoir.known, true);
      const [marker] = await findWillowchoir(reopened);
      assert.deepEqual(marker, { id: 'willowchoir', kind: 'institution', x: point[0] + .5, y: point[1],
        z: point[2] + .5, label: 'Willowchoir' });
      await showCivicLandmark(reopened, 'willowchoir', 'Willowchoir');
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
      await showCivicLandmark(reopened, 'willowchoir', 'Willowchoir');
      assert.deepEqual(await findWillowchoir(reopened), [marker]);
      assert.deepEqual(await readTemples(reopened), savedDiscovery);
      assert.deepEqual(await setup.evaluate(() => window.fixture.extensionReceipts()), expectedCityReceipts);
      institutionMap = { marker, inscriptionRevision: savedDiscovery.revision, abortedInscriptionDidNotReveal: true,
        exactColdLandmark: true, originalCityReceiptsPreserved: true };
    } else if (templeDiscovery) {
      async function walkToCourt(page) {
        const turnPoints = [[-1957, 10, -1163], [-1958, 10, -1163], [-1958, 10, -1164],
          [-1966, 10, -1164], [-1966, 10, -1162]];
        for (const at of turnPoints) {
          await page.evaluate(([x, feet, z]) => {
            window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5);
          }, at);
          await page.keyboard.down('w');
          try {
            await page.waitForFunction(([x, feet, z]) => {
              const pose = window.__mythwroughtTest.m5ObservedPose();
              return pose.onGround && Math.abs(pose.feet - feet) < .025 &&
                Math.hypot(pose.x - x - .5, pose.z - z - .5) < .24;
            }, at, { timeout: 20000 });
          } catch (error) {
            const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
            throw Error('Choir court route stopped before ' + JSON.stringify(at) + ' at ' + JSON.stringify(pose), { cause: error });
          } finally { await page.keyboard.up('w'); }
        }
        return turnPoints;
      }
      const inscription = page => page.getByRole('button', { name: 'Read inscription' });
      async function readInscription(page, feedback) {
        await inscription(page).tap({ timeout: 20000 });
        await page.waitForFunction(value => document.querySelector('#status').textContent === value,
          feedback, { timeout: 20000 });
      }
      await reopened.evaluate(async () => { window.templeOwner = await window.__mythwroughtTest.openTempleDiscovery(); });
      assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.willowchoirVisit()), null);
      assert.deepEqual(await reopened.evaluate(() => window.templeOwner.discover()), { ok: false, reason: 'out-of-reach' });
      if (templeTouch) assert.equal(await inscription(reopened).isVisible(), false);
      const visit = await walkToAltar(reopened);
      assert.deepEqual(visit.point, point);
      assert.equal(visit.placementDigest, firstCityService.digest);
      const planBefore = await reopened.evaluate(() => window.templeOwner.read());
      await armInterruptedWrite(reopened, 'divinity-discovery');
      if (templeTouch) await readInscription(reopened, 'The inscription could not be recorded. Try again.');
      else assert.equal(await reopened.evaluate(async () => {
        try { await window.templeOwner.discover(); return false; }
        catch { return window.interruptedCombatSource === 'divinity-discovery'; }
      }), true);
      assert.deepEqual(await reopened.evaluate(() => window.templeOwner.read()), planBefore);
      if (templeTouch) await readInscription(reopened, 'Discovered The Wandering Light');
      const newDiscovery = await reopened.evaluate(() => window.templeOwner.discover());
      assert.equal(newDiscovery.ok, true, JSON.stringify(newDiscovery));
      assert.equal(newDiscovery.replayed, templeTouch);
      const outcome = JSON.parse(newDiscovery.receipt.outcome);
      assert.equal(outcome.covenant, 'divinity:covenant:wandering-light');
      assert.equal(outcome.locationId, temple.id);
      const claimed = await reopened.evaluate(() => window.templeOwner.read());
      const initial = JSON.parse(claimed.state), record = initial.divinity.core.records[0];
      assert.deepEqual(initial.willowchoir, { known: true, revision: 1 });
      assert.equal(initial.divinity.core.active, null);
      assert.equal(record.id, outcome.covenant);
      assert.equal(record.devotion, 0);
      assert.deepEqual(await reopened.evaluate(() => window.templeOwner.discover()),
        { ok: true, replayed: true, receipt: newDiscovery.receipt });
      if (templeCitizen) {
        const atAltar = await reopened.waitForFunction(() => {
          const game = window.__mythwroughtTest, citizen = game.willowchoirCitizen?.();
          if (citizen?.intent !== 'tend-altar' || !citizen.actor?.grounded) return null;
          const gpu = game.mobAcceptanceSnapshot(citizen.actor.id);
          return gpu.tracked && gpu.drawn ? { ...citizen, awake: gpu.counts.awake, drawn: gpu.drawn,
            glError: gpu.glError, contextLost: gpu.contextLost } : null;
        }, undefined, { timeout: 105000 }).then(handle => handle.jsonValue());
        const staff = [-1956.5, 10, -1159.5];
        assert.equal(atAltar.id, 'citizen:willowchoir:2026:attendant');
        assert.equal(atAltar.registrationRevision, 1);
        assert.equal(atAltar.placementRevision, 4);
        assert.ok(atAltar.actor.position.every((value, index) => Math.abs(value - staff[index]) < .13));
        assert.equal(atAltar.actor.state, 'idle');
        assert.ok(atAltar.awake >= 1 && atAltar.awake <= 8);
        assert.equal(atAltar.glError, 0);
        assert.equal(atAltar.contextLost, false);
        const publicCourtPath = await walkToCourt(reopened);
        const court = await reopened.evaluate(() => window.__mythwroughtTest.willowchoirCourt());
        assert.deepEqual(court?.point, [-1966, 10, -1162]);
        assert.equal(court.placementDigest, firstCityService.digest);
        await walkToAltar(reopened);
        attendant = { atAltar, publicCourtPath, publicCourt: court.point, publicAltar: visit.point };
        if (guard) {
          const both = await reopened.evaluate(() => window.__mythwroughtTest.mobPersistedRoster().filter(
            actor => actor.species.startsWith('citizen:')));
          assert.deepEqual(both.map(actor => actor.species).sort(), [guard.patrolDestination.id, atAltar.id].sort());
          assert.equal(both.find(actor => actor.species === guard.patrolDestination.id).state, 'dormant');
          guard.sharedEngineRoster = both;
        }
      }
      await reopened.evaluate(() => {
        const game = window.__mythwroughtTest, cell = [440, 256, 441], before = game.block(...cell);
        if (!game.editBiomeCell(...cell, before === 3 ? 0 : 3) || !game.editBiomeCell(...cell, before))
          throw Error('Temple edit revocation probe failed');
      });
      assert.equal(await reopened.evaluate(() => window.__mythwroughtTest.willowchoirVisit()), null);
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
      await reopened.evaluate(async () => { window.templeOwner = await window.__mythwroughtTest.openTempleDiscovery(); });
      if (attendant) {
        const cold = await reopened.evaluate(() => window.__mythwroughtTest.willowchoirCitizen());
        assert.equal(cold.id, attendant.atAltar.id);
        assert.equal(cold.registrationRevision, 1);
        assert.equal(cold.placementRevision, 4);
        attendant.cold = cold;
        if (guard) {
          const coldGuard = await reopened.evaluate(() => window.__mythwroughtTest.cityGuard());
          assert.equal(coldGuard.id, guard.patrolDestination.id);
          assert.equal(coldGuard.registrationRevision, 1);
          assert.equal(coldGuard.placementRevision, 3);
          guard.cold = coldGuard;
        }
      }
      assert.deepEqual(await reopened.evaluate(() => window.templeOwner.read()), claimed);
      assert.deepEqual(await reopened.evaluate(request => window.templeOwner.recover(request), newDiscovery.receipt.request),
        { ok: true, replayed: true, receipt: newDiscovery.receipt });
      if (templeTouch) {
        assert.equal(await inscription(reopened).isVisible(), false);
        if (templeAffiliation) {
          assert.equal(await reopened.getByRole('button', { name: 'Join The Wandering Light' }).isVisible(), false);
          assert.deepEqual(await reopened.evaluate(() => window.templeOwner.changeAffiliation('join')),
            { ok: false, reason: 'out-of-reach' });
        }
        await walkToAltar(reopened);
        await readInscription(reopened, 'Inscription recorded · The Wandering Light');
        assert.deepEqual(await reopened.evaluate(() => window.templeOwner.read()), claimed);
      }
      if (templeAffiliation) {
        async function choose(page, label, feedback, expectedDevotion = 0) {
          await page.getByRole('button', { name: label }).tap({ timeout: 20000 });
          await page.waitForFunction(value => document.querySelector('#status').textContent === value,
            feedback, { timeout: 20000 });
          const view = await page.evaluate(() => window.templeOwner.read());
          const state = JSON.parse(view.state);
          assert.equal(state.divinityPending, null);
          assert.deepEqual(state.willowchoir, initial.willowchoir);
          assert.equal(state.divinity.core.records[0].devotion, expectedDevotion);
          return { view, core: state.divinity.core };
        }
        await armInterruptedWrite(reopened, 'divinity');
        const denied = await choose(reopened, 'Join The Wandering Light', 'Affiliation could not be changed. Try again.');
        assert.equal(await reopened.evaluate(() => window.interruptedCombatSource), 'divinity');
        assert.equal(denied.core.active, null);
        assert.equal(denied.view.revision, 3);
        const joined = await choose(reopened, 'Join The Wandering Light', 'Joined The Wandering Light');
        assert.equal(joined.core.active, outcome.covenant);
        assert.equal(joined.core.records[0].joins, 1);
        assert.equal(joined.view.revision, 6);
        let expectedCold = joined.view, expectedDevotion = 0;
        if (templeDevotion) {
          assert.deepEqual(await reopened.evaluate(() => window.templeOwner.discoverCourt()), { ok: false, reason: 'out-of-reach' });
          const turnPoints = await walkToCourt(reopened);
          await reopened.waitForFunction(() => document.querySelector('#status').textContent ===
            'Choir court discovered · 4 devotion', undefined, { timeout: 20000 });
          const scored = await reopened.evaluate(() => window.templeOwner.discoverCourt());
          assert.ok(scored.ok && scored.replayed, JSON.stringify(scored));
          assert.equal(scored.discovery.revision, 7);
          assert.equal(scored.receipt.revision, 8);
          assert.equal(scored.credited, 4);
          expectedCold = await reopened.evaluate(() => window.templeOwner.read());
          expectedDevotion = 4;
          assert.equal(JSON.parse(expectedCold.state).divinity.core.records[0].devotion, expectedDevotion);
          devotion = { point: turnPoints.at(-1), firstDiscoveryRevision: scored.discovery.revision,
            awardedRevision: scored.receipt.revision, awarded: expectedDevotion, replayedWithoutDuplicate: true, physicalRoute: turnPoints };
        }
        await reopened.close();
        reopened = await openApp();
        await expectHost(reopened, 'active');
        await reopened.evaluate(async () => { window.templeOwner = await window.__mythwroughtTest.openTempleDiscovery(); });
        assert.deepEqual(await reopened.evaluate(() => window.templeOwner.read()), expectedCold);
        await walkToAltar(reopened);
        const left = await choose(reopened, 'Leave The Wandering Light', 'Left The Wandering Light', expectedDevotion);
        assert.equal(left.core.active, null);
        assert.equal(left.core.records[0].joins, 1);
        assert.equal(left.view.revision, templeDevotion ? 11 : 9);
        assert.deepEqual(await reopened.evaluate(request => window.templeOwner.recover(request), newDiscovery.receipt.request),
          { ok: true, replayed: true, receipt: newDiscovery.receipt });
        allegiance = { deniedRevision: denied.view.revision, joinedRevision: joined.view.revision, leftRevision: left.view.revision,
          actionAbortCleared: true, exactColdJoin: true, touchJoinAndLeave: true, discoveryReceiptRetained: true };
      }
      assert.deepEqual(await setup.evaluate(() => window.fixture.extensionReceipts()), expectedCityReceipts);
      discovery = { point, covenant: outcome.covenant, provisionalFixtureMapping: true, revision: claimed.revision,
        awayRefused: true, abortPreservedState: true, canonicalDiscovery: true, exactColdReceipt: true,
        repeatReplayed: true, revertedEditRevokedVisit: true, devotion: record.devotion,
        ...(templeTouch ? { touch: { nearbyOnly: true, retryFeedback: true, discoveryFeedback: true, coldFeedback: true } } : {}) };
    }
    if (scholar) {
      await reopened.close();
      reopened = await openApp();
      await expectHost(reopened, 'active');
      await reopened.evaluate(() => window.__mythwroughtTest.teleportCave(-1975, 9, -1072, { offsetX: .63 }));
      const restored = await reopened.waitForFunction(() => {
        const citizen = window.__mythwroughtTest.hillwoodScholar?.();
        return citizen?.actor?.grounded ? citizen : null;
      }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
      assert.equal(restored.id, scholar.menuSave.id);
      assert.equal(restored.registrationRevision, 1);
      assert.equal(restored.placementRevision, 2);
      assert.equal(restored.restored, true);
      assert.equal(restored.intent, 'study');
      assert.deepEqual(restored.actor.position, scholar.menuSave.actor.position);
      scholar.cold = restored;
      assert.deepEqual(await setup.evaluate(() => window.fixture.extensionReceipts()), expectedCityReceipts);
    }
    let typedCityExtensions;
    if (currentAlphaCity && cityTheater) {
      const stages = [
        [extensionFixture.record, extensionResult, 2],
        [cityService.record, firstCityService, 4],
        [followupFixture.record, additionalExtension, 5],
      ];
      typedCityExtensions = await setup.evaluate(() => window.fixture.cityExtensionOutcomes());
      assert.deepEqual(typedCityExtensions, stages.map(([record, result, revision]) => ({
        revision, outcome: { reference: villagePlacementReceiptReference(identity, result.digest, 'extension', result.extension),
          placements: openVillagePlacementStage(record, identity).stage.plots }
      })));
    }
    assert.deepEqual(await setup.evaluate(ignore => window.fixture.sourceDigest(ignore), hillwoodDoorControl), exactBefore);
    assert.equal((await state()).ordinaryPrimary, 'ordinary-seed sentinel');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: await reopened.locator('meta[name="mythwrought-release"]').getAttribute('content'),
      chromium: browser.version(), seed, generator: identity.generator, site: identity.site, classification: 'city',
      placementSha256: sha256, receipt: placementReceipt.receiptRevision, door: at,
      ...(residence ? { residence } : {}),
      ...(hingedDoor ? { hingedDoor } : {}),
      ...(scholar ? { scholar } : {}),
      ...(street ? { street, coldCobbleWalk: true, earlierReceiptsExact: true } : {}),
      ...(temple ? { temple, coldTempleEntranceWalks: true } : {}),
      ...(theater ? { theater } : {}),
      ...(typedCityExtensions ? { typedCityExtensions, exactPlayhouseRetry: true, changedPoseRefused: true } : {}),
      ...(attendant ? { attendant } : {}),
      ...(guard ? { guard } : {}),
      ...(discovery ? { discovery } : {}),
      ...(allegiance ? { allegiance } : {}),
      ...(devotion ? { devotion: { ...devotion, coldExact: true } } : {}),
      ...(civicQuest ? { civicQuest } : {}),
      ...(institutionMap ? { institutionMap } : {}),
      coldNativeAccess: true, exactWorldAndOrdinarySlotPreserved: true }, null, 2));
  } else {

    const competing = await openApp();
    await expectHost(competing, 'busy');
    assert.equal(await competing.evaluate(() => typeof window.__mythwroughtTest), 'undefined');
    const beforeOldWrite = await state();
    await setup.evaluate(() => window.fixture.saveOldWorld());
    const afterOldWrite = await state();
    assert.notEqual(afterOldWrite.oldPrimary, beforeOldWrite.oldPrimary);
    assert.equal(afterOldWrite.privatePrimary, beforeOldWrite.privatePrimary);
    assert.equal(afterOldWrite.ordinaryPrimary, 'ordinary-seed sentinel');

    const cell = [440, 256, 441];
    assert.equal(await first.evaluate(cell => window.__mythwroughtTest.editBiomeCell(...cell, 3), cell), true);
    await first.locator('#menu').click();
    await first.locator('#advancedMenu > summary').click();
    await first.locator('#save').click();
    const saved = await state();
    assert.ok(JSON.parse(saved.privatePrimary).edits.some(edit => JSON.stringify(edit) === JSON.stringify([...cell, 3])));
    await first.locator('#importFile').setInputFiles({ name: 'foreign.json', mimeType: 'application/json',
      buffer: Buffer.from('{"schema":1,"seed":180,"edits":[]}') });
    await first.waitForFunction(() => document.querySelector('#status').textContent.includes('bound to one world'));
    assert.deepEqual(await state(), saved);
    await first.close();
    await competing.reload({ waitUntil: 'domcontentloaded' });
    await expectHost(competing, 'active');
    assert.equal(await competing.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 3);
    assert.deepEqual(await state(), saved);

    const destinationRoute = app + '&civ-seed=' + destinationSeed;
    const destinationTab = await openApp(destinationRoute);
    await expectHost(destinationTab, 'active');
    await competing.locator('#menu').click();
    await competing.locator('#seedInput').fill(String(destinationSeed));
    const digest = await setup.evaluate(() => window.fixture.sourceDigest());
    await competing.locator('#switchWorld').click();
    await competing.waitForFunction(() => document.querySelector('#seedMessage').textContent.includes('busy'));
    assert.equal(await competing.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), seed);
    assert.deepEqual(await setup.evaluate(() => window.fixture.sourceDigest()), digest);

    await destinationTab.close();
    await Promise.all([competing.waitForURL(destinationRoute), competing.locator('#switchWorld').click()]);
    await expectHost(competing, 'active');
    assert.equal(await competing.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), destinationSeed);
    assert.equal(await competing.evaluate(() => window.__mythwroughtTest.block(450, 256, 450)), 3);
    await competing.locator('#menu').click();
    await competing.locator('#advancedMenu > summary').click();
    await competing.locator('#save').click();
    assert.equal(await competing.evaluate(() => document.querySelector('#saveHealth').textContent
      .startsWith('Verified biome-generation profile')), true);
    assert.deepEqual(await setup.evaluate(() => window.fixture.sourceDigest()), digest);
    assert.deepEqual(await state(), saved);
    const restoredSource = await openApp();
    await expectHost(restoredSource, 'active');
    assert.equal(await restoredSource.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), seed);
    assert.equal(await restoredSource.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 3);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: (await competing.locator('meta[name="mythwrought-release"]').getAttribute('content')),
      chromium: browser.version(), seed, recordSha256: sha256, interruptedWorldRepairedBeforeMount: true,
      originalReceiptRequired: true, oldTabAndOrdinarySaveIsolated: true, competingGameTabRefused: true,
      importRefused: true, leasedGameSaveReopened: true, destinationSeed,
      busyDestinationRefused: true, destinationOpenedAndSaved: true, sourceSlotReleasedAndExact: true }, null, 2));
  }
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
