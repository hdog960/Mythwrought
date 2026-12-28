import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { registerHooks } from 'node:module';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { allowsNewAlphaBuilding, frozenAlphaBuildingDisposition, requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { readReusableHearthEvidence } from './hearth-qualification-evidence.mjs';
import { reuseFrozenBuilderCohorts } from './frozen-builder-cohorts.mjs';
import { loadedOutsidePhase, modeHarness, runtimeIdentity } from './prefab-intrinsic-reuse.mjs';

const [builder, output, mode, ...options] = process.argv.slice(2);
assert.ok(builder && output && ['--inventory', '--residential', '--derived-residential', '--hearth-services',
  '--selected-hearth-services', '--selected-houses', '--reconcile'].includes(mode),
  'Pass the frozen Builder checkout, a new report path and a supported qualification mode.');
const began = performance.now();
const initialCpu = process.cpuUsage();
// Started before any dynamic import can run, so a module this mode leaves out of its closure cannot load unseen.
const root = new URL('../../', import.meta.url).href;
const modules = new Set();
const hook = registerHooks({ load(url, context, next) {
  if (url.startsWith(root)) modules.add(url);
  return next(url, context);
} });
// Provenance for prefab-intrinsic-reuse.mjs: the entry and its static imports load before the module hook above starts.
const provenance = mode !== '--inventory' && mode !== '--reconcile' ?
  { harness: await modeHarness(fileURLToPath(root), mode), runtime: runtimeIdentity() } : {};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function publishReport(filename, report) {
  const staged = filename + '.' + process.pid + '.writing';
  await writeFile(staged, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  try {
    try { await link(staged, filename); }
    catch (error) {
      // Some Windows volumes do not support hardlinks. Preserve exclusive creation;
      // a partial failed copy can never authenticate against the final owner digest.
      if(!['EPERM','ENOTSUP','EOPNOTSUPP','ENOSYS','EXDEV'].includes(error.code))throw error;
      await copyFile(staged,filename,fsConstants.COPYFILE_EXCL);
      assert.equal(sha(await readFile(filename)),sha(await readFile(staged)),'published report copy differs');
    }
  }
  finally { await rm(staged, { force: true }); }
}
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const fixturePath = 'docs/building-pool/unified/qualification/fixture-placement-candidates.json';
const fixtureBytes = await readFile(resolve(builder, fixturePath));
const { rows: fixtures } = JSON.parse(fixtureBytes);
const originals = inherited.query();
const originalFixtures = new Map(fixtures.map(row => [row.canonicalId, row]));
assert.equal(originalFixtures.size, fixtures.length);
assert.equal(originals.length, 3030);
const alternateApprovals = mode === '--reconcile' && options.find(option => option.startsWith('--approvals='));
const approvalsPath = alternateApprovals ? alternateApprovals.slice('--approvals='.length) :
  new URL('../../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url);
const approvalBytes = await readFile(approvalsPath);
const packet = JSON.parse(gunzipSync(approvalBytes));
assert.equal(packet.builderHead, builderHead);
const admitted = new Map(packet.admissions.map(row => [row.canonicalId, row.sourceVersion]));
const producerGroups = new Map();
const familyGroups = new Map();
const members = [];
for (const entry of originals) {
  const { canonicalId, sourceVersion, category, biome, size, dimensions, predecessorBuilder } = entry;
  const source = sources.get(canonicalId), fixture = originalFixtures.get(canonicalId);
  assert.deepEqual([source.version, source.dimensions], [sourceVersion, dimensions]);
  if (fixture) assert.deepEqual([fixture.sourceVersion, fixture.placement.dimensions], [sourceVersion, dimensions]);
  // Census bytes stay frozen. A different admitted revision is valid only for a
  // retired Alpha source and its exact current replacement in the stock scope.
  const superseded = admitted.has(canonicalId) && admitted.get(canonicalId) !== sourceVersion;
  if (superseded) {
    assert.equal(frozenAlphaBuildingDisposition(canonicalId, sourceVersion), 'alpha');
    assert.equal(allowsNewAlphaBuilding(entry), false);
    requireNewAlphaBuilding({ canonicalId, sourceVersion: admitted.get(canonicalId) });
  }
  const producer = [source.sourcePath, source.sourceBlob, source.sourceExport ?? null];
  const producerKey = JSON.stringify(producer);
  const familyKey = JSON.stringify([category, biome, size]);
  const state = superseded ? 'superseded' : admitted.has(canonicalId) ? 'already-admitted' : fixture ? 'original-placement-evidence' : 'needs-intrinsic-contract';
  const item = { canonicalId, sourceVersion, category, biome, size, dimensions, predecessorBuilder, producer,
    ...(superseded && { admittedSourceVersion: admitted.get(canonicalId) }),
    sourceSelection: source.sourceSelection, state, ...(fixture ? { originalFixture: fixture.testedSite.evidence } : {}) };
  members.push(item);
  producerGroups.set(producerKey, (producerGroups.get(producerKey) ?? 0) + 1);
  const family = familyGroups.get(familyKey) ?? { category, biome, size, versions: 0, originalPlacementEvidence: 0, admitted: 0 };
  family.versions++;
  family.originalPlacementEvidence += Number(Boolean(fixture));
  family.admitted += Number(admitted.has(canonicalId));
  familyGroups.set(familyKey, family);
}
const report = { ...provenance, builderHead, builderTree, originalFixtureBlob: git('rev-parse', builderHead + ':' + fixturePath),
  originalFixtureSha256: sha(fixtureBytes), originalVersions: members.length,
  originalBuildingTypes: new Set(members.map(row => row.category)).size, producerGroups: producerGroups.size,
  compatibleMetadataGroups: familyGroups.size, originalPlacementEvidence: fixtures.length, admitted: admitted.size,
  alphaScope: { versions: alphaBuildingScope.counts.alphaVersions, betaDeferred: alphaBuildingScope.counts.betaDeferredVersions,
    generalApprovals: packet.admissions.filter(allowsNewAlphaBuilding).length } };
if (mode === '--reconcile') {
  const candidateOption = options.find(option => option.startsWith('--ready-service-packet='));
  const [architecturePath, ...runtimeReports] = options.filter(option => option !== alternateApprovals && option !== candidateOption);
  assert.ok(architecturePath);
  const { alphaQualificationQueue, reconcileBuilderHandoff } = await import('./builder-handoff-reconciliation.mjs');
  const ledger = await reconcileBuilderHandoff({ builder, builderHead, builderTree, sources, members,
    approvals: packet.admissions,
    architecturePath, fixtures, runtimeReports,
    candidateDirectory: candidateOption?.slice('--ready-service-packet='.length) });
  const alphaQueue = alphaQualificationQueue(ledger.reconciliation);
  Object.assign(report, ledger, { alphaQueue, approvalsSha256: sha(approvalBytes) });
} else if (mode === '--inventory') {
  assert.equal(options.length, 0);
  Object.assign(report, { geometryReads: 0, milliseconds: Math.round(performance.now() - began),
    groups: [...familyGroups.values()], members });
} else {
  const reuse = options.filter(option => option.startsWith('--reuse=')).map(option => option.slice('--reuse='.length));
  const reuseDirectories = options.filter(option => option.startsWith('--reuse-dir=')).map(option => option.slice('--reuse-dir='.length));
  const transfers = options.find(option => option.startsWith('--transfers='))?.slice('--transfers='.length);
  const sourceList = options.find(option => option.startsWith('--sources='))?.slice('--sources='.length);
  const biome = options.find(option => option.startsWith('--biome='))?.slice('--biome='.length);
  const category = options.find(option => option.startsWith('--category='))?.slice('--category='.length);
  const cohort = options.includes('--cohort'), pending = options.includes('--pending');
  const allowCompactPack1 = options.includes('--compact-pack1');
  const probeQuarterTurn = options.includes('--probe-quarter-turn');
  const residentialTurns = options.includes('--residential-turns');
  const selection = new Set(sourceList?.split(','));
  const ranges = options.filter(option => !['--reuse=', '--reuse-dir=', '--transfers=', '--sources=', '--biome=', '--category=']
    .some(prefix => option.startsWith(prefix)) && !['--compact-pack1', '--cohort', '--pending', '--probe-quarter-turn', '--residential-turns'].includes(option));
  const [start = '0', limit = cohort ? '120' : '24'] = ranges;
  const selected = mode === '--selected-hearth-services' || mode === '--selected-houses';
  assert.ok(options.length === ranges.length + reuse.length + reuseDirectories.length + Number(Boolean(transfers)) +
    Number(Boolean(sourceList)) + Number(probeQuarterTurn) + Number(residentialTurns) + Number(allowCompactPack1) + Number(cohort) + Number(pending) + Number(Boolean(biome)) +
    Number(Boolean(category)) && ranges.length <= 2 && [...reuse, ...reuseDirectories].every(Boolean) &&
    (!biome || members.some(row => row.biome === biome)) && (!category || members.some(row => row.category === category)) &&
    Boolean(sourceList) === selected &&
    /^\d+$/.test(start) && /^\d+$/.test(limit) && Number(limit) > 0 && Number(limit) <= (cohort ? 480 : 30));
  const {approvedSaffronRiverbendSuccessor}=await import('./pending-approved-saffron-riverbend-successor.mjs');
  const candidates = mode === '--derived-residential' ? members.filter(row => row.category === 'house' && !originalFixtures.has(row.canonicalId)) :
    selected ? members.filter(row => selection.has(row.canonicalId) && row.canonicalId.startsWith('r1:') &&
      (row.category === 'house') === (mode === '--selected-houses')).map(row => {
        const repair=approvedSaffronRiverbendSuccessor(row.canonicalId);
        if(repair?.name==='saffron'){assert(mode==='--selected-hearth-services'&&pending&&row.sourceVersion===repair.predecessor&&!transfers&&!reuse.length&&!reuseDirectories.length,'Exact repaired granary needs fresh intrinsic qualification');return {...row,sourceVersion:repair.sourceVersion};}
        return originalFixtures.get(row.canonicalId) ?? row;
      }) :
    fixtures.filter(({ canonicalId }) => {
      const entry = inherited.get(canonicalId);
      return mode === '--hearth-services' ? canonicalId.startsWith('r1:') && entry.category !== 'house' : entry.category === 'house';
    });
  if (sourceList) {
    assert.equal(candidates.length, selection.size);
    candidates.forEach(requireNewAlphaBuilding);
  }
  const planned = candidates.filter(row => {
    const original = inherited.get(row.canonicalId);
    return allowsNewAlphaBuilding(row) && (!pending || !admitted.has(row.canonicalId)) &&
      (!biome || original.biome === biome) && (!category || original.category === category);
  }).slice(Number(start), Number(start) + Number(limit));
  assert.ok(planned.length > 0);
  const freshResidentialTurns=mode === '--selected-houses' && pending && planned.length === 1 &&
    !planned[0].testedSite && !planned[0].placement && !cohort && !allowCompactPack1 && !probeQuarterTurn &&
    !transfers && !reuse.length && !reuseDirectories.length;
  if (residentialTurns) assert.ok(freshResidentialTurns,'Residential turns require one fresh pending original');
  if (probeQuarterTurn) assert.ok(mode === '--selected-hearth-services' && pending && planned.length === 1 &&
    selection.size === 1 && inherited.get(planned[0].canonicalId).category === 'greenhouse' &&
    !planned[0].testedSite && !planned[0].placement && !cohort && !allowCompactPack1 &&
    !transfers && !reuse.length && !reuseDirectories.length,
    'Quarter-turn advisory needs one pending greenhouse without retained placement or reuse.');
  try {
    const { qualifyHearthBatch } = await import('./qualify-residential-building-family.mjs');
    const capture = async () => {
      const names = [...modules].sort();
      const files = await Promise.all(names.map(async name => [name.slice(root.length), sha(await readFile(new URL(name)))]));
      assert.deepEqual(loadedOutsidePhase(files, provenance.harness.excluded), [], 'A module outside this mode loaded');
      return { files, digest: sha(JSON.stringify(files)) };
    };
    let dependencies = await capture();
    const options = { paths: reuse, directories: reuseDirectories, builderHead, builderTree,
      originalFixtureSha256: report.originalFixtureSha256, dependencies, allowCompactPack1 };
    const reusable = await readReusableHearthEvidence(options);
    const geometryDirectory = output + '.geometry';
    const partsDirectory = output + '.batches';
    const producer = reuseFrozenBuilderCohorts({ builder, builderHead, git, inherited, sources, candidates: planned });
    if (cohort) await mkdir(partsDirectory);
    const parts = [], batchSize = cohort ? 24 : planned.length;
    for (let start = 0; start < planned.length; start += batchSize) {
      const part = await qualifyHearthBatch({ builder, builderHead, inherited: producer.catalog, sources, git, batch: planned.slice(start, start + batchSize),
        geometryDirectory, transfers, previous: reusable.previous, allowCompactPack1, probeQuarterTurn });
      if (freshResidentialTurns && part.results[0].state === 'native-compatible') {
        const parent=part.results[0];
        const variants=[];
        for (const residentialTurn of [1,2,3]) {
          const variant=await qualifyHearthBatch({builder,builderHead,inherited:producer.catalog,sources,git,batch:planned,
            residentialTurn});
          const [row]=variant.results;
          if (row.state === 'native-compatible') {
            assert.deepEqual(row.fixtureOverrides,parent.fixtureOverrides);
            assert.deepEqual({...row.placement,orientations:[0]},parent.placement);
          }
          variants.push(row);
          part.geometryReads+=variant.geometryReads;
          part.milliseconds+=variant.milliseconds;
        }
        parent.residentialTurns=variants;
      }
      dependencies = modules.size === dependencies.files.length ? dependencies : await capture();
      parts.push(part);
      if (cohort) {
        const filename = 'batch-' + String(parts.length).padStart(3, '0') + '.json';
        const partReport = { ...report, ...part, dependencies, scopeMode: mode, allowCompactPack1,
          geometryDirectory: '../' + basename(geometryDirectory) };
        await publishReport(resolve(partsDirectory, filename), partReport);
        console.log(JSON.stringify({ batch: parts.length, inspected: part.inspected, passed: part.passed,
          geometryReads: part.geometryReads, reusedNative: part.reusedNative, milliseconds: part.milliseconds }));
      }
    }
    if (cohort) {
      const results = parts.flatMap(part => part.results);
      for (const count of ['inspected', 'geometryReads', 'reusedNative', 'transferReads', 'passed'])
        report[count] = parts.reduce((total, part) => total + part[count], 0);
      const groupedFailures = Object.groupBy(results.filter(row => row.state === 'exception'), row => row.failedCheck);
      const failures = Object.fromEntries(Object.entries(groupedFailures).map(([check, rows]) => [check, rows.map(row => row.canonicalId)]));
      Object.assign(report, { results, batches: parts.length, evidenceScope: parts[0].evidenceScope,
        failures, milliseconds: Math.round(performance.now() - began) });
    } else Object.assign(report, parts[0]);
    Object.assign(report, { dependencies, scopeMode: mode, evidenceReuse: reusable.reuse, producerReuse: producer.stats(),
      ...(allowCompactPack1 && { allowCompactPack1: true }) });
  } finally { hook.deregister(); }
}
const consumed = process.cpuUsage(initialCpu);
report.cpuMilliseconds = Math.round((consumed.user + consumed.system) / 1000);
await publishReport(output, report);
console.log(JSON.stringify({ mode, originalVersions: report.originalVersions, originalBuildingTypes: report.originalBuildingTypes,
  geometryReads: report.geometryReads, reusedNative: report.reusedNative, transferReads: report.transferReads, passed: report.passed,
  inheritedEvidence: report.inheritedEvidence, pendingActions: report.pendingActions,
  ...(report.alphaQueue && { alphaPendingActions: Object.fromEntries(Object.entries(report.alphaQueue.pending)
    .map(([action, rows]) => [action, rows.length])), alphaCurrentServiceRefusals: report.alphaQueue.currentServiceRefusals.length }),
  milliseconds: report.milliseconds }));
