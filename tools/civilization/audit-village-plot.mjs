import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR, WORLD_ASCENSION_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';

const builderCommit = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const canonicalId = 'r1:house:desert:small:015';
const sourceVersion = '691d7d7e1fe302524fa500d5f71c9a0a4f19af5bdeef15dfd86a7575ff1a8c78';
const [sourceRoot, ...args] = process.argv.slice(2);
const generatedDungeon = args.includes('--generated-dungeon');
const modes = args.filter(arg => arg !== '--generated-dungeon');
const [mode] = modes;
assert.ok(sourceRoot, 'Pass the detached Builder source checkout');
assert.ok(new Set(args).size === args.length && modes.length <= 1 &&
  [undefined, '--replay', '--preflight', '--save-failure', '--recovery'].includes(mode));
const git = (...args) => execFileSync('git', args, { cwd: sourceRoot, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), builderCommit);
assert.equal(git('rev-parse', 'HEAD^{tree}'), builderTree);
assert.equal(git('status', '--porcelain'), '');
const source = path => import(pathToFileURL(resolve(sourceRoot, path)).href);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { openUnifiedBuildingCatalog } = await source('src/building-pool/unified/catalog.mjs');
const { createPlacementContract, planBuildingPlacement } = await source('src/building-pool/unified/placement.mjs');
const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url, 'utf8')) });
const { entry, blueprint, fixture } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
assert.equal(entry.canonicalId, canonicalId);
assert.equal(sha256(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await catalog.inspectPlacementSource(canonicalId, '0'.repeat(64)), null);
assert.equal(fixture.qualification, 'provisional');
const { evidence, evidenceSha256, snapshotSha256 } = fixture.testedSite;
const receipt = await readFile(resolve(sourceRoot, 'docs/building-pool/unified', evidence));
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
const requested = { settlement: 'village', version: sourceVersion };
assert.equal(await catalog.loadBlueprint(canonicalId, requested), null);
assert.equal(catalog.planPlacement(canonicalId, requested, {}), null);

const seed = generatedDungeon ? 27051 : 180;
const generator = generatedDungeon ? WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR : WORLD_ASCENSION_GENERATOR;
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const sitesTried = [];
let witness = null;
let protection = null;
let qualification = null;
for (let rz = -4; rz <= 4 && !witness; rz++) for (let rx = -4; rx <= 4 && !witness; rx++) {
  const site = discoverSettlementSite(world, rx, rz);
  if (site?.classification !== 'village' || site.biome !== 'desert') continue;
  const { candidate, ...summary } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement);
  sitesTried.push({ site: site.id, ...summary });
  if (candidate) {
    assert.deepEqual(surveyHearthVillagePlot(world, site, contract, planBuildingPlacement).candidate, candidate);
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
    const retry = surveyHearthVillagePlot(edited, site, contract, planBuildingPlacement);
    assert.ok(['clearance', 'plot-surface'].some(reason => (retry.refusals[reason] ?? 0) > (summary.refusals[reason] ?? 0)));
    assert.notDeepEqual(retry.candidate?.plan.origin, plan.origin);
    assert.deepEqual(edited.save(), editedSave);
    protection = { playerBlock: at, originalPlotRefused: true, editPreserved: true };
    if (['--replay', '--save-failure', '--recovery'].includes(mode)) {
      const { buildHearthsDoorSuccessor, hearthsDoorCrossing } =
        await source('src/building-pool/builder-b-hearths/session08-door-successors.mjs');
      const overlay = buildHearthsDoorSuccessor(blueprint);
      const { auditVillageRecovery, auditVillageWriteFailures, replayVillagePlot } = await import('./village-plot-replay.mjs');
      if (mode === '--replay') {
        qualification = await replayVillagePlot({ world, overlay, plan,
          approach: approaches[0], doorCrossing: hearthsDoorCrossing });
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
  }
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
const provenance = { builderCommit, builderTree, canonicalId, sourceVersion,
  fixture: { evidence, evidenceSha256, snapshotSha256 } };
const report = mode ? {
  ...provenance, seed, generator, site: witness?.site.id, origin: witness?.origin,
  ...(generatedDungeon ? { sitesTried, witness, protection } : {}),
  [mode === '--save-failure' ? 'writeFailures' : mode.slice(2)]: qualification,
} : {
  ...provenance,
  seed, generator, sitesTried, witness, protection,
};
console.log(JSON.stringify({
  ...report,
  productionAdmitted: false, worldSaveChanged: false,
}, null, 2));
assert.ok(witness, 'No provisional plot passed the inherited placement contract');
