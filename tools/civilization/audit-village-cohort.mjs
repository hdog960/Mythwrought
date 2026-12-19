import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation as reserve, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_DEEP_STAIR_GENERATOR, WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR,
  WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { connectVillageService, openTownService } from './town-service-survey.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const args = process.argv.slice(2);
const priorIndex = args.findIndex(flag => flag.startsWith('--after-larkhollow='));
const priorPath = priorIndex < 0 ? null : args.splice(priorIndex, 1)[0].slice('--after-larkhollow='.length);

const exportPath = args.at(-1)?.startsWith('--stage=') ? args.pop().slice('--stage='.length) : null;
const profiles = new Map([
  ['--current-profile', WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR],
  ['--deep-profile', WORLD_ASCENSION_DEEP_STAIR_GENERATOR],
  ['--temperate-v45', WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR],
  ['--temperate-temple-v45', WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR],
  ['--temperate-theater-v45', WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR],
]);
const theater = args.at(-1) === '--temperate-theater-v45';
const temple = theater || args.at(-1) === '--temperate-temple-v45';
const temperate = temple || args.at(-1) === '--temperate-v45';
const generator = profiles.has(args.at(-1)) ? profiles.get(args.pop()) : WORLD_ASCENSION_PEAKS_GENERATOR;
const [sourceRoot, mode, uniRoot, ...extra] = args;
const usesUni = ['--gi2', '--durable', '--finalize', '--startup'].includes(mode);
assert.ok(sourceRoot && !extra.length && [undefined, '--replay', '--road', '--stage', '--gi2', '--durable', '--partial', '--cohort-preflight', '--finalize', '--startup'].includes(mode) &&
  (usesUni ? uniRoot : uniRoot === undefined) && (exportPath === null || (mode === '--road' && exportPath)) &&
  (!temple || mode === '--road') && (priorIndex < 0 || priorPath && temperate && exportPath && mode === '--road'),
  'Pass the detached Builder checkout and optional --replay, --road, --stage, --gi2, --durable, --partial, --cohort-preflight, --finalize or --startup. GI2, durable, finalize and startup modes also need a detached UNI checkout. Append --current-profile for v39, --deep-profile for v40, or --temperate-v45. With --road, --temperate-temple-v45 adds the shrine and --temperate-theater-v45 adds both services. Add --stage=PATH to export a browser fixture. With --temperate-v45 and --road, --after-larkhollow=PATH uses the exact combined Forest and Duneflute save.');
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
const pins = temperate ? [
  ['r1:house:temperate:small:009', 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d'],
  ['r1:house:temperate:small:016', 'f92764ab8b901e96edb7f0f5835e2566e8fa87118edab4213685e8762e982ac7'],
] : [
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
let priorSave, priorSha256, world;
if (priorPath) {
  const { placement } = JSON.parse(await readFile(priorPath, 'utf8'));
  priorSha256 = '4a0dc660953f8e41eed32ef1023e0f902701994674a0443b65c42ce9387dc45b';
  assert.equal(sha(placement), priorSha256);
  ({ world, priorSave } = await inspectSavedVillageStage(placement, (world, image) => ({ world, priorSave: image })));
} else {
  world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
}
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const observed = [];
let witness, qualification, stageHashes;
function contains({ min, max }, x, z) {
  return x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
}
function record(result) {
  const { attempts, refusals, candidate } = result;
  if (!candidate) return { attempts, refusals };
  const { foundation, ...plan } = candidate.plan;
  return { attempts, refusals, plan, approaches: candidate.approaches, foundationColumns: foundation.length };
}

const villageRegions = temperate ? [[4, -2]] :
  Array.from({ length: 81 }, (_, index) => [index % 9 - 4, Math.floor(index / 9) - 4]);
for (const [rx, rz] of villageRegions) {
  if (witness) break;
  const site = discoverSettlementSite(world, rx, rz);
  if (site?.classification !== 'village' || site.biome !== (temperate ? 'temperate' : 'desert')) continue;
  // Both first-placement orders retain their exact Builder orientation and
  // setback rules and the site shortlist's existing bounded search.
  for (const [first, second] of temperate ? [contracts] : [contracts, contracts.toReversed()]) {
    const a = surveyHearthVillagePlot(world, site, first, planBuildingPlacement,
      temperate ? { radius: 4, centers: [[3442, 7, -1043]] } : undefined);
    if (!a.candidate) {
      observed.push({ site: site.id, first: first.canonicalId, attempts: a.attempts, refusals: a.refusals });
      continue;
    }
    const reserved = reserve(a.candidate);
    const search = temperate ? { isReserved: reserved, radius: 4, centers: [[3401, 7, -1044]] } :
      { isReserved: reserved, radius: 48 };
    const b = surveyHearthVillagePlot(world, site, second, planBuildingPlacement, search);
    observed.push({ site: site.id, first: first.canonicalId, attempts: [a.attempts, b.attempts],
      refusals: [a.refusals, b.refusals] });
    if (!b.candidate) continue;
    const { plan, approaches } = b.candidate;
    if (temperate) {
      assert.deepEqual(a.candidate.plan.origin, [3427, 7, -1057]);
      assert.deepEqual(plan.origin, [3385, 7, -1061]);
    }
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
        const reserved = (x, z) => reservations.some(check => check(x, z));
        let service, extendService;
        if (temple) {
          const road = connection.route;
          const roadCells = new Set(road.map(([x, , z]) => [x, z].join(',')));
          const id = 'r2:temple:temperate:small:03';
          const version = '8ed1cf1ba89fe17bfbdbb3d881bebc6df0e2b13f78c50b3df3d8504bade3edf1';
          const source = await openTownService({ builder: sourceRoot, inherited: catalog, createPlacementContract },
            id, version, 'village');
          service = connectVillageService({ terrain: world, site, source, road,
            centers: [[3438, 8, -1103]], radius: 4, planBuildingPlacement, reserveApproaches: true,
            isReserved: (x, z) => reserved(x, z) || roadCells.has([x, z].join(',')),
          });
          assert.ok(service.candidate, JSON.stringify(service.refusals));
          assert.deepEqual(service.candidate.plan.origin, [3418, 8, -1116]);
          assert.equal(service.candidate.plan.turns, 2);
          if (theater) {
            const playhouse = await openTownService({ builder: sourceRoot, inherited: catalog, createPlacementContract },
              'r2:theater:temperate:small:02', '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b', 'village');
            extendService = (terrain, shrine) => {
              const shrinePlot = reserve(shrine.candidate);
              const shrineRoad = new Set(shrine.connections.flatMap(({ route }) => route.map(([x, , z]) => [x, z].join(','))));
              const result = connectVillageService({ terrain, site, source: playhouse, road,
                centers: [[3396, 11, -1137]], radius: 4, planBuildingPlacement, reserveApproaches: true,
                isReserved: (x, z) => reserved(x, z) || shrinePlot(x, z) ||
                  roadCells.has([x, z].join(',')) || shrineRoad.has([x, z].join(',')),
              });
              assert.ok(result.candidate, JSON.stringify(result.refusals));
              assert.deepEqual(result.candidate.plan.origin, [3378, 11, -1154]);
              assert.equal(result.candidate.plan.turns, 2);
              return result;
            };
          }
        }
        qualification = await replayVillageRoad({ world, plots, site, route: connection.route, reserved, service,
          extendService, priorSave, doorCrossing: theater || priorSave ? hearthsDoorCrossing : undefined,
          capture: exportPath ? records => Object.assign(stage, records) : undefined });
        if (temperate && exportPath) stageHashes = {
          placement: sha(stage.placement), road: sha(JSON.stringify(stage.road)),
          ...(priorSave ? { paved: sha(stage.paved), placementBytes: Buffer.byteLength(stage.placement),
            pavedBytes: Buffer.byteLength(stage.paved), placementFormat: JSON.parse(stage.placement).version,
            pavedFormat: JSON.parse(stage.paved).version } : {}),
          ...(temple ? { service: sha(stage.service.record), ...(priorSave ? {
            serviceBytes: Buffer.byteLength(stage.service.record), serviceFormat: JSON.parse(stage.service.record).version,
          } : {}) } : {}),
          ...(theater ? { secondService: sha(stage.secondService.record), ...(priorSave ? {
            secondServiceBytes: Buffer.byteLength(stage.secondService.record),
            secondServiceFormat: JSON.parse(stage.secondService.record).version,
          } : {}) } : {}),
        };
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
  ...(stageHashes ? { stageHashes } : {}), ...(priorSha256 ? { priorSha256 } : {}),
  productionAdmitted: false, worldSaveChanged: false }, null, 2));
