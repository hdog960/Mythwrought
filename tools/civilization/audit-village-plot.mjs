import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR, WORLD_ASCENSION_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthTownPlacement, prepareHearthVillagePlacement, surveyHearthTownPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { rankFoundationCenters } from './foundation-survey-centers.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [sourceRoot, ...args] = process.argv.slice(2);
const generatedDungeon = args.includes('--generated-dungeon');
const siteFlag = args.find(arg => arg.startsWith('--v55-site='));
const seedFlag = args.find(arg => arg.startsWith('--v55-seed='));
const buildingFlag = args.find(arg => arg.startsWith('--building='));
const stageFlag = args.find(arg => arg.startsWith('--stage='));
const region = siteFlag?.slice('--v55-site='.length).split(',');
const v55Seed = region?.[0] ?? seedFlag?.slice('--v55-seed='.length);
const currentAlpha = typeof v55Seed === 'string';
const validCoordinate = value => /^-?\d+$/.test(value) && Number.isSafeInteger(Number(value));
const canonicalId = buildingFlag?.slice('--building='.length) ?? 'r1:house:desert:small:015';
const stagePath = stageFlag?.slice('--stage='.length);
const rankPlots = args.includes('--rank-native-plots');
const town = args.includes('--town');
const settlement = town ? 'town' : 'village';
const surveyPlot = town ? surveyHearthTownPlot : surveyHearthVillagePlot;
const preparePlot = town ? prepareHearthTownPlacement : prepareHearthVillagePlacement;
const modes = args.filter(arg => !['--generated-dungeon', '--rank-native-plots', '--town', siteFlag, seedFlag, buildingFlag, stageFlag].includes(arg));
const [mode] = modes;
assert.ok(sourceRoot, 'Pass the detached Builder source checkout');
assert.ok(new Set(args).size === args.length && modes.length <= 1 &&
  [undefined, '--replay', '--preflight', '--save-failure', '--recovery'].includes(mode) &&
  (!currentAlpha || !generatedDungeon && !(seedFlag && siteFlag) && validCoordinate(v55Seed)) &&
  (!region || region.length === 3 && region.every(validCoordinate)) &&
  (!buildingFlag || currentAlpha && /^r1:(?:house|stable|inn):[a-z-]+:(small|medium|large):\d+$/.test(canonicalId)) &&
  (!rankPlots || currentAlpha) && (!town || currentAlpha && mode !== '--preflight') &&
  (!stageFlag || stagePath && mode === '--replay'),
  'Use --v55-site=SEED,RX,RZ or --v55-seed=SEED with --building=ID to check an original provisional house, stable or inn. Use --town for a town site or --stage=PATH with --replay.');
const source = path => import(pathToFileURL(resolve(sourceRoot, path)).href);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead: builderCommit, builderTree, inherited: catalog, readSourceBlob },
  { createPlacementContract, planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(sourceRoot), source('src/building-pool/unified/placement.mjs'),
]);
const sourceVersion = catalog.get(canonicalId)?.sourceVersion;
assert.ok(sourceVersion, canonicalId);
const { entry, blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(entry.canonicalId, canonicalId);
assert.equal(sha256(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await catalog.inspectPlacementSource(canonicalId, '0'.repeat(64)), null);
assert.equal(fixture.qualification, 'provisional');
const { evidence, evidenceSha256, snapshotSha256 } = fixture.testedSite;
const receipt = readSourceBlob('docs/building-pool/unified/' + evidence);
assert.equal(sha256(receipt), evidenceSha256);
const receiptRow = JSON.parse(receipt).rows.find(row => row.canonicalId === canonicalId);
assert.equal(receiptRow.version, sourceVersion);
assert.equal(receiptRow.replay.snapshotSha256, snapshotSha256);
const contract = createPlacementContract(fixture.placement);
assert.equal(contract.canonicalId, canonicalId);
assert.equal(contract.sourceVersion, sourceVersion);
assert.deepEqual(contract.dimensions, entry.dimensions);
assert.equal(contract.foundations.length, receiptRow.contactColumns);
assert.deepEqual(contract.foundations, blueprint.placements.filter(cell => cell.role === 'foundation')
  .map(({ at: [x, , z] }) => [x, z]));
assert.deepEqual(contract.entrances.map(portal => portal.at), blueprint.portals
  .filter(portal => portal.from === 'outside').map(portal => portal.at));
const requested = { settlement, version: sourceVersion };
assert.equal(await catalog.loadBlueprint(canonicalId, requested), null);
assert.equal(catalog.planPlacement(canonicalId, requested, {}), null);

const serviceReplay = entry.category !== 'house' && mode === '--replay';
const serviceSource = serviceReplay && await source('src/building-pool/builder-b-hearths/session08-door-successors.mjs');
const serviceProbe = serviceReplay && (await import('./village-plot-replay.mjs')).probeNaturalHearthEntrance;
const serviceOverlay = serviceReplay && (blueprint.placements.some(cell => cell.role === 'door') ?
  serviceSource.buildHearthsDoorSuccessor(blueprint) : { original: blueprint, staticPlacements: blueprint.placements, doors: [] });
const serviceApproachRefusals = {};

const seed = currentAlpha ? Number(v55Seed) : generatedDungeon ? 27051 : 180;
const generator = currentAlpha ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR :
  generatedDungeon ? WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR : WORLD_ASCENSION_GENERATOR;
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const sitesTried = [];
let witness = null;
let protection = null;
let qualification = null, stage;
const regions = region ? [region.slice(1).map(Number)] : Array.from({ length: 81 }, (_, index) => [index % 9 - 4, Math.floor(index / 9) - 4]);
for (const [rx, rz] of regions) {
  const site = (currentAlpha ? discoverProceduralSettlementSite : discoverSettlementSite)(world, rx, rz);
  if (site?.classification !== settlement || site.biome !== entry.biome) continue;
  const centers = rankPlots ? rankFoundationCenters(world, site, contract) : undefined;
  const options = serviceReplay ? { ...(centers ? { centers, radius: 16, stride: 2 } : {}),
    supportApproach: true, detourApproach: true,
    acceptPlacement: candidate => serviceProbe(world, serviceOverlay, candidate, serviceSource.hearthsDoorCrossing, reason => {
      const type = reason.startsWith('Native approach blocked') ? 'blocked' : 'unwalkable';
      serviceApproachRefusals[type] = (serviceApproachRefusals[type] ?? 0) + 1;
    }) } : centers ? { centers, radius: 16, stride: 2 } : undefined;
  const { candidate, ...summary } = surveyPlot(world, site, contract, planBuildingPlacement, options);
  sitesTried.push({ site: site.id, ...summary, ...(centers ? { centers } : {}) });
  if (candidate) {
    const replayOptions = serviceReplay ? { ...options, acceptPlacement: plot =>
      serviceProbe(world, serviceOverlay, plot, serviceSource.hearthsDoorCrossing) } : options;
    assert.deepEqual(surveyPlot(world, site, contract, planBuildingPlacement, replayOptions).candidate, candidate);
    const { plan, approaches } = candidate;
    assert.equal(plan.canonicalId, canonicalId);
    assert.equal(plan.sourceVersion, sourceVersion);
    assert.ok(approaches.every(path => path.length === 5));
    const { foundation, ...plot } = plan;
    witness = { site, ...plot, foundationColumns: foundation.length, approaches };

    const edited = new Pack2LiveWorld(new FourRegionWorld(seed, base.generationProfile));
    const at = [plan.origin[0], plan.bounds.max[1] - 1, plan.origin[2]];
    assert.equal(edited.get(...at), BLOCK.AIR);
    assert.equal(edited.set(...at, BLOCK.STONE), true);
    const editedSave = edited.save();
    if (serviceReplay) {
      const retry = preparePlot(() => edited, site, contract, planBuildingPlacement, candidate, options);
      assert.ok(!retry.ok && ['clearance', 'plot-surface'].includes(retry.reason), JSON.stringify(retry));
    } else {
      const retry = surveyPlot(edited, site, contract, planBuildingPlacement, options);
      assert.ok(['clearance', 'plot-surface'].some(reason => (retry.refusals[reason] ?? 0) > (summary.refusals[reason] ?? 0)));
      assert.notDeepEqual(retry.candidate?.plan.origin, plan.origin);
    }
    assert.deepEqual(edited.save(), editedSave);
    protection = { playerBlock: at, originalPlotRefused: true, editPreserved: true };
    if (['--replay', '--save-failure', '--recovery'].includes(mode)) {
      const { buildHearthsDoorSuccessor, hearthsDoorCrossing } = serviceSource ||
        await source('src/building-pool/builder-b-hearths/session08-door-successors.mjs');
      const overlay = serviceOverlay || buildHearthsDoorSuccessor(blueprint);
      const { auditVillageRecovery, auditVillageWriteFailures, replayVillagePlot } = await import('./village-plot-replay.mjs');
      if (mode === '--replay') {
        const placementPreflight = currentAlpha ? preparePlot(() => world, site,
          contract, planBuildingPlacement, candidate, serviceReplay ? options : undefined) : undefined;
        qualification = await replayVillagePlot({ world, overlay, plan,
          approach: approaches[0], approachFill: candidate.approachFill, doorCrossing: hearthsDoorCrossing, site, placementPreflight,
          ...(stagePath ? { capture: record => { stage = record; } } : {}) });
      } else if (mode === '--save-failure') {
        qualification = await auditVillageWriteFailures({ world, overlay, plan });
      } else {
        qualification = await auditVillageRecovery({ world, overlay, plan });
      }
    } else if (mode === '--preflight') {
      const { auditVillagePreflight } = await import('./village-plot-preflight.mjs');
      qualification = auditVillagePreflight({ world, edited, site, contract, planner: planBuildingPlacement,
        candidate, protectedAt: at });
    }
    break;
  }
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
const provenance = { builderCommit, builderTree, canonicalId, sourceVersion,
  fixture: { evidence, evidenceSha256, snapshotSha256 } };
const report = mode ? {
  ...provenance, seed, generator, site: witness?.site.id, origin: witness?.origin,
  ...(generatedDungeon || currentAlpha ? { sitesTried, witness, protection } : {}),
  ...(stage ? { stageSha256: sha256(stage) } : {}),
  [mode === '--save-failure' ? 'writeFailures' : mode.slice(2)]: qualification,
} : {
  ...provenance,
  seed, generator, sitesTried, witness, protection,
};
console.log(JSON.stringify({
  ...report,
  ...(Object.keys(serviceApproachRefusals).length ? { [entry.category + 'ApproachRefusals']: serviceApproachRefusals } : {}),
  ...(town ? { settlement } : {}), productionAdmitted: false, worldSaveChanged: false,
}, null, 2));
assert.ok(witness, 'No provisional plot passed the inherited placement contract');
if (stagePath) await writeFile(stagePath, stage, { flag: 'wx' });
