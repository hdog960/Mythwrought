import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';

const args = process.argv.slice(2);
const exportPath = args.at(-1)?.startsWith('--stage=') ? args.pop().slice('--stage='.length) : null;
const currentProfile = args.at(-1) === '--current-profile';
if (currentProfile) args.pop();
const [sourceRoot, mode, uniRoot, ...extra] = args;
const usesUni = ['--gi2', '--durable', '--finalize', '--startup'].includes(mode);
assert.ok(sourceRoot && !extra.length && [undefined, '--replay', '--road', '--stage', '--gi2', '--durable', '--partial', '--cohort-preflight', '--finalize', '--startup'].includes(mode) &&
  (usesUni ? uniRoot : uniRoot === undefined) && (exportPath === null || (mode === '--road' && exportPath)),
  'Pass the detached Builder checkout and optional --replay, --road, --stage, --gi2, --durable, --partial, --cohort-preflight, --finalize or --startup. GI2, durable, finalize and startup modes also need a detached UNI checkout. Append --current-profile to use v39 and --stage=PATH after --road to export a browser fixture.');
const sourceHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const git = (...args) => execFileSync('git', args, { cwd: sourceRoot, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
let reviewReceipt;
if (usesUni) {
  const { openVillageGi2ReceiptAudit } = await import('./village-gi2-receipt.mjs');
  reviewReceipt = await openVillageGi2ReceiptAudit(uniRoot);
}
const source = path => import(pathToFileURL(resolve(sourceRoot, path)));
const { openUnifiedBuildingCatalog } = await source('src/building-pool/unified/catalog.mjs');
const { createPlacementContract, planBuildingPlacement } = await source('src/building-pool/unified/placement.mjs');
const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url, 'utf8')) });
const pins = [
  ['r1:house:desert:small:015', '691d7d7e1fe302524fa500d5f71c9a0a4f19af5bdeef15dfd86a7575ff1a8c78'],
  ['r1:house:desert:small:016', '79e083fd2342bf54a9c97452cbe8b031ac0e837e9d75b2662b1ddae211e7aef9'],
];
const sha = raw => createHash('sha256').update(raw).digest('hex');
const sources = await Promise.all(pins.map(async ([id, version]) => {
  const { blueprint, fixture } = await catalog.inspectPlacementSource(id, version);
  assert.equal(sha(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await catalog.loadBlueprint(id, { settlement: 'village', version }), null);
  const { evidence, evidenceSha256, snapshotSha256 } = fixture.testedSite;
  const bytes = await readFile(resolve(sourceRoot, 'docs/building-pool/unified', evidence));
  assert.equal(sha(bytes), evidenceSha256);
  const row = JSON.parse(bytes).rows.find(row => row.canonicalId === id);
  assert.equal(row.replay.snapshotSha256, snapshotSha256);
  return { blueprint, contract: createPlacementContract(fixture.placement) };
}));
const contracts = sources.map(source => source.contract);

const seed = 180;
const generator = currentProfile ? WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR : WORLD_ASCENSION_PEAKS_GENERATOR;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const observed = [];
let witness, qualification;
function contains({ min, max }, x, z) {
  return x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
}
function reserve({ plan, approaches }) {
  const route = new Set(approaches.flat().map(([x, , z]) => x + ',' + z));
  return (x, z) => contains(plan.bounds, x, z) || route.has(x + ',' + z);
}
function record(result) {
  const { attempts, refusals, candidate } = result;
  if (!candidate) return { attempts, refusals };
  const { foundation, ...plan } = candidate.plan;
  return { attempts, refusals, plan, approaches: candidate.approaches, foundationColumns: foundation.length };
}

for (let rz = -4; rz <= 4 && !witness; rz++) for (let rx = -4; rx <= 4 && !witness; rx++) {
  const site = discoverSettlementSite(world, rx, rz);
  if (site?.classification !== 'village' || site.biome !== 'desert') continue;
  // Both first-placement orders retain their exact Builder orientation and
  // setback rules and the site shortlist's existing bounded search.
  for (const [first, second] of [contracts, contracts.toReversed()]) {
    const a = surveyHearthVillagePlot(world, site, first, planBuildingPlacement);
    if (!a.candidate) {
      observed.push({ site: site.id, first: first.canonicalId, attempts: a.attempts, refusals: a.refusals });
      continue;
    }
    const reserved = reserve(a.candidate);
    const search = { isReserved: reserved, radius: 48 };
    const b = surveyHearthVillagePlot(world, site, second, planBuildingPlacement, search);
    observed.push({ site: site.id, first: first.canonicalId, attempts: [a.attempts, b.attempts],
      refusals: [a.refusals, b.refusals] });
    if (!b.candidate) continue;
    const { plan, approaches } = b.candidate;
    for (let x = plan.bounds.min[0]; x < plan.bounds.max[0]; x++) {
      for (let z = plan.bounds.min[2]; z < plan.bounds.max[2]; z++) assert.equal(reserved(x, z), false);
    }
    for (const [x, , z] of approaches.flat()) assert.equal(reserved(x, z), false);
    assert.deepEqual(surveyHearthVillagePlot(world, site, second, planBuildingPlacement, search), b);
    const blockedByB = reserve(b.candidate);
    const connection = findVillageConnection(world, site, a.candidate.approaches[0].at(-1), b.candidate.approaches[0].at(-1),
      (x, z) => reserved(x, z) || blockedByB(x, z));
    assert.ok(connection?.forward.ok && connection.reverse.ok, 'Native approach connection failed');
    assert.equal(connection.forward.reached, connection.route.length);
    assert.equal(connection.reverse.reached, connection.route.length);
    witness = { site, buildings: [record(a), record(b)], connection };
    if (mode) {
      const { buildHearthsDoorSuccessor, hearthsDoorCrossing } =
        await source('src/building-pool/builder-b-hearths/session08-door-successors.mjs');
      const { replayVillageCohort, replayVillageRoad, auditVillageCohortStage } = await import('./village-plot-replay.mjs');
      const candidates = [a.candidate, b.candidate];
      const plots = candidates.map(({ plan, approaches }) => {
        const { blueprint } = sources.find(source => source.contract.canonicalId === plan.canonicalId);
        return { plan, approach: approaches[0], overlay: buildHearthsDoorSuccessor(blueprint) };
      });
      const cohort = ['--cohort-preflight', '--finalize'].includes(mode) ? { site, planBuildingPlacement,
        plots: candidates.map(candidate => ({ contract: contracts.find(row => row.canonicalId === candidate.plan.canonicalId), candidate })) } : undefined;
      if (mode === '--replay') {
        qualification = await replayVillageCohort({ world, plots, connection: connection.route, doorCrossing: hearthsDoorCrossing });
      } else if (mode === '--road') {
        const reservations = candidates.map(reserve);
        const stage = {};
        qualification = await replayVillageRoad({ world, plots, site, route: connection.route,
          reserved: (x, z) => reservations.some(check => check(x, z)),
          capture: exportPath ? records => Object.assign(stage, records) : undefined });
        if (exportPath) await writeFile(exportPath, JSON.stringify(stage) + '\n', { flag: 'wx' });
      } else {
        qualification = await auditVillageCohortStage({ world, plots, site: site.id, reviewReceipt,
          durably: mode === '--durable', resumePartial: mode === '--partial', cohort,
          finalize: mode === '--finalize', startup: mode === '--startup' });
      }
    }
    break;
  }
}
assert.ok(witness, 'No two distinct houses passed the bounded site search');
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
console.log(JSON.stringify({ sourceHead, seed, generator: world.base.generationProfile.generator,
  contracts: pins, ...(mode ? { site: witness.site.id, [mode.slice(2)]: qualification } : { observed, witness }),
  productionAdmitted: false, worldSaveChanged: false }, null, 2));
