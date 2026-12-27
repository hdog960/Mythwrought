import { bankLanternSupport } from '../../src/civilization/bank-lantern-support.mjs';
import { BLOCK } from '../../src/voxel.mjs';
// node tools/civilization/reviewed-ledger-job.mjs SITE_DIRECTORY
// Reopen one exact private placement and verify the associated installed service.
// This produces a pool receipt only. It cannot add an entry to the catalog.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { privateCivilizationActor as actorId } from '../../src/age-of-integration/private-inventory-ports.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { inspectLedgerClerk, ledgerService, ledgerSource } from '../../src/civilization/ordinary-ledger-clerk.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { checkKnownColdCustody } from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { replaySchoolPublicApproach } from './school-public-approach-course.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const pin = /^[a-f0-9]{64}$/;
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

function checkOwners(run, paved, plot, fixtures, placedPin, pavedPin) {
  const banks = Object.fromEntries(Object.entries(paved.staged).map(([owner, slots]) => {
    if (owner !== 'base') return [owner, hash(slots)];
    const saved = JSON.parse(slots[0]);
    saved.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    return [owner, hash(saved)];
  }));
  const owners = {
    receipt: { placementSha256: placedPin, pavedStageSha256: pavedPin, plots: [plot] },
    road: paved.road.map(() => 71), banks,
    fixtures: fixtures.map(({ at, pack5, variant, orientation, numericId }) => pack5 ?
      { at, asset: pack5, variant, orientation } : { at, numericId, orientation }),
  };
  for (const observed of [run.before, run.saved, run.cold]) assert.deepEqual(observed, owners);
}

function checkJournal(run, ledger, arrival, destination) {
  const { site, seed, generator } = run.scope;
  const record = JSON.parse(ledger), state = JSON.parse(record.state);
  const generation = 'civ-study:' + arrival.id, worldId = 'world:' + seed;
  const questId = 'discovery:quest:' + run.service.destination + site.slice('civ:surface-v1'.length).replaceAll(':', '-');
  const completionClaim = questId + ':complete';
  assert.deepEqual([record.version, record.revision, JSON.parse(record.scope), record.receipts.length, record.receipts],
    [1, 3, [worldId, generator, generation], 3, run.journalReceipts]);
  assert.deepEqual([run.started, run.council, run.journalSha256, run.coldJournalSha256], [1, 2, sha(ledger), sha(ledger)]);
  assert.equal(state.placement, run.placementSha256);
  assert.deepEqual(state.run, {
    version: 1, questId, definitionVersion: 1, scope: { worldId, profileId: generator, generation, actorId },
    attempt: 1, status: 'completed', stage: 0, counts: { [questId.replace('quest:', 'objective:')]: 1 },
    lastRevision: 2, seen: [destination.id], completionClaim,
  });
  const checks = [
    ['adventure:quest:accept', questId, state.classroom, arrival],
    ['adventure:civic:register', destination.id, state.observation, destination],
    ['adventure:quest:complete', completionClaim, state.review, arrival],
  ];
  checks.forEach(([source, attemptId, visit, landmark], i) => {
    const { request, claim, outcome, revision } = record.receipts[i];
    // The mounted quest reads a collision edit epoch, independent of the receipt counter.
    const { sourceRevision } = visit;
    assert(Number.isSafeInteger(sourceRevision) && sourceRevision >= (i ? checks[i - 1][2].sourceRevision : 0));
    assert.deepEqual(visit, { ...landmark, sourceRevision });
    assert.deepEqual([revision, claim, request.actorId, request.source, request.attemptId, request.expectedRevision,
      request.sourceRevision, JSON.parse(request.evidence), JSON.parse(outcome)],
    [i + 1, attemptId, actorId, source, attemptId, i, String(sourceRevision), visit, { lesson: questId, visit, source }]);
  });
}

function checkService(run, work, workday, ledger) {
  const { route, records, council, fixtures, customerRoute = route } = work;
  const { site, seed } = run.scope, workerId = site + ':' + run.category + ':clerk';
  const service = ledgerService(run.category);
  const arrival = { id: settlementLandmarkId(site, service.arrival), label: service.arrivalLabel, point: records };
  const destination = { id: settlementLandmarkId(site, service.destination), label: service.destinationLabel, point: council };
  assert.deepEqual([run.workerId, run.route, run.records, run.fixtures, run.service], [workerId, route, records, fixtures, service]);
  function grounded(pose, [x, feet, z]) {
    assert(pose.seed === seed && pose.onGround && !pose.creative && Math.floor(pose.x) === x &&
      Math.floor(pose.z) === z && Math.abs(pose.feet - feet) <= .025, 'Visitor missed the service point');
  }
  function attended({ clerk, visit, pose }, landmark, shift) {
    const { actor } = clerk;
    assert.deepEqual([clerk.id, clerk.registrationRevision, clerk.placementRevision, clerk.intent, actor.grounded],
      [workerId, 1, 1, service.intents.rest[shift], true]);
    assert(['active', 'idle'].includes(actor.state) && distance(shift ? route[0] : route.at(-1), actor.position) <= .18);
    assert.deepEqual([visit.id, visit.label, visit.point], [landmark.id, landmark.label, landmark.point]);
    grounded(pose, landmark.point);
  }
  for (const visit of [run.recordsVisit, run.returnVisit, run.coldClerk]) attended(visit, arrival, 1);
  attended(run.councilVisit, destination, 0);
  assert.equal(run.coldClerk.clerk.restored, true);
  assert(!run.shortWalk.blocked && run.shortWalk.completed.length);
  const last = run.shortWalk.completed.at(-1);
  assert.deepEqual(last.point, customerRoute.at(-1));
  grounded(last.reached, council);

  const { payload, checksum } = JSON.parse(workday), movement = JSON.parse(payload);
  assert.equal(saveFingerprint(payload), checksum);
  assert.deepEqual([movement.version, movement.id, movement.placement, movement.movement, run.workdaySha256, run.coldWorkdaySha256],
    [1, workerId, run.placementSha256, run.movement, sha(workday), sha(workday)]);
  assert(routePosition(run.movement, route[0], [route.slice(1), route.slice(0, -1).reverse()]));
  checkJournal(run, ledger, arrival, destination);
}

async function checkInstallation(read, run, manifest, audit, historical = null) {
  const { assets } = JSON.parse(manifest);
  assert.deepEqual([run.manifestSha256, run.version, run.coldAuditSha256], [sha(manifest), JSON.parse(manifest).version, sha(audit)]);
  for (const path of ['./', './sw-m5.js', './src/main.mjs', './src/civilization/ordinary-ledger-clerk.mjs',
    './assets/civilization/ordinary-desert-production/services/' + run.sourceVersion + '.json.gz']) assert.match(assets[path], pin);
  assert.match(run.runnerSha256, pin);
  assert.equal(sha(await read('actual-installed-runner.mjs')), run.runnerSha256);
  // Compare the actual installed assets with this receiver, including its
  // source gates. The private stage has a different catalog and worker list.
  for (const key of ['src/main.mjs', ...['bank-source', 'original-bank', 'ordinary-ledger-clerk',
    'ordinary-desert-village', 'original-institution', 'trade-materializer', 'settlement-materializer',
    'village-plot'].map(name => 'src/civilization/' + name + '.mjs')]) {
    const bytes = await readFile(new URL('../../' + key, import.meta.url));
    if(historical)assert.match(assets['./'+key],pin);else assert.equal(assets['./' + key], sha(bytes), 'Receiver drift in ' + key);
  }
  assert.deepEqual([run.settingsSave, run.originClosed, run.network.map(row => row.blocked), run.graphics],
    ['World edits verified and saved', 'ECONNREFUSED', [true, true], { glError: 0, contextLost: false }]);
  checkKnownColdCustody(run.custody, JSON.parse(audit));
  const views = [['front', run.exterior], ['interior', run.interior], ['cold-clerk', run.clerkView]];
  if (run.coldExterior) views.push(['cold-front', run.coldExterior]);
  const expectedImages = [...views.map(([name]) => name), 'journal', 'settings-save'];
  assert.deepEqual(Object.keys(run.screenshots).sort(), expectedImages.toSorted());
  for (const name of expectedImages) {
    const image = await read(name + '.png');
    assert.equal(sha(image), run.screenshots[name], 'Changed screenshot ' + name);
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert(image.readUInt32BE(16) > 0 && image.readUInt32BE(20) > 0);
  }
  for (const [name, view] of views) {
    assert.equal(view.sha256, run.screenshots[name]);
    const { consecutive, required, faults, pose } = view.witness;
    assert(consecutive >= 4 && required.length && !faults.length && pose.onGround && !pose.creative);
  }
}

export async function verifyLedgerJob(directory) {
  return verifyLedgerJobArtifacts(name=>readFile(resolve(directory,name)));
}
// Exact retained role receipt that was independently integrated before the
// receiver evolved. Never accepts an arbitrary historical manifest.
const retainedBankReceipt='89c3d93e13cde9fad1f36f2605b9e080c016d7f755b251637d3fa51f752ed970';
async function openRetainedBank(read,expected){
  if(expected===undefined)return null;
  assert.equal(expected,retainedBankReceipt,'Unreviewed historical ledger receipt');
  const bytes=await read('job-ready-receipt.json');assert.equal(sha(bytes),expected);
  const old=JSON.parse(bytes);assert.deepEqual([old.id,old.version,old.role,old.reportSha256,old.manifestSha256,old.nativePairSha256,old.ordinarySitesVerified,old.verifiedFunctional,old.admitted],['r2:bank:mountain:medium:01','b353c390bd007ccf333d40b8174a2955c8aa8f0978d011fe57bc3ff35116c839','clerk','1a5b13b78881faac27ab85da116ce17b8bc135792b6f3d92cb5ed0c057b1ad5f','6819a14ca95c57ab37dad2135d9adf3cb56a4568a640bd4a9dbcc0e4b10ef431','20f3128910762eda2cec2e7a97c0245f8c438bd484724b5c7494d82f7025389e',1,true,false]);
  const files={'actual-job-report.json':old.reportSha256,'native-pair.json':old.nativePairSha256,'native-report.json':old.nativeReportSha256,'private-manifest.json':old.manifestSha256,'actual-installed-runner.mjs':old.runnerSha256,'ledger.json':old.ledgerSha256,'workday.json':old.workdaySha256,'cold-audit.json':old.coldAuditSha256,'original.json':old.version};
  for(const [name,pin] of Object.entries(old.screenshots))files[name+'.png']=pin;
  for(const [name,pin] of Object.entries(files))assert.equal(sha(await read(name)),pin,'Historical role byte mismatch '+name);
  return old;
}
export async function verifyLedgerJobArtifacts(read,{retainedRoleReceiptSha256}={}) {
  assert.equal(typeof read,'function');
  const historical=await openRetainedBank(read,retainedRoleReceiptSha256);
  const [report, native, pair, original, manifest, workday, ledger, audit] = await Promise.all([
    'actual-job-report.json', 'native-report.json', 'native-pair.json', 'original.json',
    'private-manifest.json', 'workday.json', 'ledger.json', 'cold-audit.json',
  ].map(read));
  const run = JSON.parse(report), survey = JSON.parse(native), blueprint = JSON.parse(original);
  assert.deepEqual([survey.builderHead, survey.builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
  assert.deepEqual([run.schema, run.candidateOnly, run.admitted, run.verified, run.jobReady, run.failure, run.errors],
    ['mythwrought.finance-clerk-installed.v1', true, false, true, true, undefined, []]);
  const { placement, paving } = JSON.parse(pair), scope = villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
  assert(placed.plots.length === 1 && !placed.extension && !paved.extension && paved.road.length > 0);
  const [plot] = placed.plots, source = ledgerSource(plot);
  assert(source, 'Unregistered ledger source');
  requireNewAlphaBuilding(plot);
  const { canonicalId: id, sourceVersion: version, category, biome, settlement, placementSha256: contract } = source;
  const site = describeProceduralSettlement(survey.site), [seed, rx, rz] = scope.site.split(':').slice(2).map(Number);
  const [x, , z] = plot.origin;
  assert(settlementRegionContains(rx, rz, x, z) && settlementBiomeAt(x, z, seed) === biome);
  assert.deepEqual([seed, site.id, site.classification, site.biome, survey.seed, survey.generator, survey.results.length,
    survey.productionQualified, survey.saveUnchanged, blueprint.id, blueprint.category ?? blueprint.type, sha(original)],
  [scope.seed, scope.site, settlement, biome, scope.seed, scope.generator, 1, false, true, id, category, version]);
  const [result] = survey.results, { accepted } = result;
  const placedPin = sha(placement), pavedPin = sha(paving);
  assert.deepEqual([result.state, result.canonicalId, result.sourceVersion, accepted.origin, accepted.turns,
    accepted.stageSha256, accepted.pavedStageSha256, paved.plots],
  ['native-placement', id, version, plot.origin, plot.turns, placedPin, pavedPin, [plot]]);
  assert.deepEqual([run.scope, run.site, run.plot, run.canonicalId, run.sourceVersion, run.category, run.placementContractSha256,
    run.nativeReportSha256, run.pairSha256, run.placementSha256, run.pavingSha256],
  [scope, site, plot, id, version, category, contract, sha(native), sha(pair), placedPin, pavedPin]);
  await checkInstallation(read, run, manifest, audit, historical);

  const proof = accepted.publicApproachCourse, { winner } = proof;
  assert.deepEqual([proof.scope, proof.plot, proof.classification, proof.walkedStage, proof.contractSha256,
    proof.placementSha256, proof.companionPavingSha256, proof.mountedImageSha256],
  [scope, plot, settlement, 'placement', contract, placedPin, pavedPin, hash(placed.staged)]);
  assert(winner.forward.ok && winner.reverse.ok && winner.course.length > 1 &&
    [winner.forward, winner.reverse].every(step => step.reached === winner.course.length));
  await inspectSavedVillageStage(placement, world => replaySchoolPublicApproach(world, winner), { allowCompactPack1: true });
  const work = await inspectSavedVillageStage(paving, world => {
    const job = inspectLedgerClerk(world, blueprint, plot, scope, paved.road.map(({ at }) => at.join(',')));
    assert(job, 'Recorded clerk route, fixtures or street failed to reopen');
    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY });
    const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:root-archivist');
    const outbound = walkResidentRoute(query, job.route, seed, species);
    const returning = walkResidentRoute(query, job.route.toReversed(), seed, species);
    assert(outbound.ok && returning.ok);
    assert.deepEqual(accepted.interiors.clerk, { ...job, outbound, returning });
    return job;
  }, { allowCompactPack1: true });
  if (source.paths) {
    const support = bankLanternSupport(blueprint, plot);
    assert(support);
    const at = support.at.map((n, i) => n + plot.origin[i]);
    const lantern = support.lantern.map((n, i) => n + plot.origin[i]);
    const observation = { at, wood: BLOCK.WOOD, lantern, lamp: 165 };
    assert.deepEqual(run.lanternChecks, [observation, observation, observation]);
    const path = 'src/civilization/bank-lantern-support.mjs';
    assert.equal(JSON.parse(manifest).assets['./' + path], sha(await readFile(new URL('../../' + path, import.meta.url))));
  }
  checkOwners(run, paved, plot, work.fixtures, placedPin, pavedPin);
  checkService(run, work, workday, ledger);
  return {
    schema: 'mythwrought.ledger-clerk-job-ready.v1', id, version, ordinarySitesVerified: 1,
    admitted: false, verifiedFunctional: true, cataloged: false, role: 'clerk', workerId: run.workerId,
    service: run.service.name, scope, settlement: site, origin: plot.origin, turns: plot.turns,
    routeStops: work.route.length, fixtures: work.fixtures, settingsSave: run.settingsSave, originClosed: run.originClosed,
    reportSha256: sha(report), nativePairSha256: sha(pair), nativeReportSha256: sha(native), manifestSha256: sha(manifest),
    runnerSha256: run.runnerSha256, placementContractSha256: contract, placementSha256: placedPin, pavingSha256: pavedPin,
    ledgerSha256: sha(ledger), workdaySha256: sha(workday), coldAuditSha256: sha(audit), screenshots: run.screenshots,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 3, 'Pass SITE_DIRECTORY');
  console.log(JSON.stringify(await verifyLedgerJob(process.argv[2]), null, 2));
}
