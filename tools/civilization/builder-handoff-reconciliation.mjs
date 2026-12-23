import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { MANUAL14_EXPANDED_MAX_ROWS } from '../../src/builder-assets/manual14-expanded-documents.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { alphaBuildingDisposition, frozenAlphaBuildingDisposition } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { classificationContractSha256 } from './original-building-architecture.mjs';
import { openOriginalServiceProduction, originalServiceReceiptReferences } from './write-original-service-production.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const readJson = async path => {
  const raw = await readFile(path);
  return { raw, digest: sha(raw), data: JSON.parse(path.endsWith('.gz') ? gunzipSync(raw) : raw) };
};
const role = ({ category, biome }) => category + '/' + biome;
const evidenceVersion = row => row.sourceVersion ?? row.version ?? row.replay?.version;
const actionOrder = ['ready-for-admission', 'automated-verification', 'shared-correction', 'individual-remediation'];
const gateProofs = new Set(['placement-binding-verified', 'existing-authored-assembly', 'native-gate-geometry']);
const settlementClasses = ['village', 'town', 'city'];
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function alphaQualificationQueue(rows) {
  const pending = Object.fromEntries(actionOrder.map(action => [action, []]));
  const dependencies = new Map();
  const currentServiceRefusals = [];
  let generalApprovals = 0, betaDeferred = 0;
  const seen = new Set();
  for (const { canonicalId, sourceVersion, action, dependency, runtimeEvidence } of rows) {
    // Frozen Builder inventory can describe a predecessor. Never count it as a new approval.
    const disposition = alphaBuildingDisposition(canonicalId, sourceVersion) ??
      (action === 'production-admitted' ? undefined : frozenAlphaBuildingDisposition(canonicalId, sourceVersion));
    assert.ok(disposition && !seen.has(canonicalId), 'Unknown or duplicate original in scope reconciliation: ' + canonicalId);
    seen.add(canonicalId);
    if (disposition === 'beta') {
      assert.notEqual(action, 'production-admitted', 'An existing general approval is missing from Alpha');
      betaDeferred++;
    } else if (action === 'production-admitted') {
      generalApprovals++;
    } else {
      assert.ok(Object.hasOwn(pending, action), 'Unknown Alpha qualification action: ' + action);
      pending[action].push(canonicalId);
      for (const receipt of runtimeEvidence ?? []) {
        if (receipt.currentDependencies && receipt.serviceRefusal)
          currentServiceRefusals.push({ canonicalId, sourceVersion, report: receipt.report, digest: receipt.digest,
            reason: receipt.serviceRefusal });
      }
      if (action === 'shared-correction') {
        assert.ok(typeof dependency === 'string' && dependency.length, 'Missing shared dependency for ' + canonicalId);
        dependencies.set(dependency, (dependencies.get(dependency) ?? 0) + 1);
      }
    }
  }
  return { generalApprovals, betaDeferred, pending, currentServiceRefusals,
    sharedDependencies: [...dependencies].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en')) };
}

function originalModuleOverlayBound(row) {
  // The original module receiver retains every authored Pack 1 and Pack 4
  // cell. The separately mounted wall and gate assemblies have their own proof.
  if (row.schema !== 'original-modules' || !/^r3[ab]?:/.test(row.canonicalId) || row.category === 'city-wall') return null;
  const cells = row.owners.reduce((total, [owner, count]) => owner === 'pack1' || owner === 'pack4' ? total + count : total, 0);
  if (cells <= MANUAL14_MAX_CELLS) return null;
  return { owner: 'manual14', minimumCells: cells, limit: MANUAL14_MAX_CELLS,
    expandedLimit: MANUAL14_EXPANDED_MAX_ROWS, expandedCountFits: cells <= MANUAL14_EXPANDED_MAX_ROWS };
}

async function readReadyServiceCandidates(directory, { builderHead, builderTree, sources, approvals }) {
  const [{ data, digest }, { catalog, packet }] = await Promise.all([readJson(resolve(directory, 'decision.json')),
    openOriginalServiceProduction(directory, { builderHead, builderTree })]);
  const { schema, priorProductionVersions, newlyAdmitted, entries } = data;
  assert.ok(data.status === undefined && data.candidateVersions === undefined, 'Service candidate still requires canonical review');
  assert.deepEqual([schema, data.builderHead, data.builderTree, priorProductionVersions, newlyAdmitted, packet.admissions.length],
    ['mythwrought.original-service-production.v1', builderHead, builderTree, approvals.length, entries.length, approvals.length + entries.length]);
  assert.deepEqual(packet.admissions.slice(0, approvals.length), approvals);
  const candidateApprovals = new Map(packet.admissions.slice(approvals.length).map(row => [row.canonicalId, row]));
  const catalogSources = new Map(catalog.sources.map(row => [row.canonicalId, row]));
  const candidates = new Map();
  for (const entry of entries) {
    const { canonicalId, sourceVersion, source, classes, placementContractSha256 } = entry;
    const frozen = sources.get(canonicalId);
    const approval = candidateApprovals.get(canonicalId);
    const references = originalServiceReceiptReferences(entry, digest);
    assert.ok(!candidates.has(canonicalId) && frozen && approval && catalogSources.get(canonicalId)?.version === sourceVersion);
    assert.deepEqual([sourceVersion, source.path, source.blob, approval.sourceVersion, approval.settlements],
      [frozen.version, frozen.sourcePath, frozen.sourceBlob, frozen.version, classes]);
    assert.equal(sha(JSON.stringify(approval.placement)), placementContractSha256);
    assert.deepEqual(approval.receipts, references);
    candidates.set(canonicalId, { classes, reference: references.approval });
  }
  return { candidates, digest };
}

export async function reconcileBuilderHandoff({ builder, builderHead, builderTree, sources, members, approvals, architecturePath,
  fixtures, runtimeReports, candidateDirectory }) {
  const began = performance.now();
  const ready = candidateDirectory && await readReadyServiceCandidates(candidateDirectory, { builderHead, builderTree, sources, approvals });
  const [architecture, ...runtime] = await Promise.all([architecturePath, ...runtimeReports].map(readJson));
  const census = architecture.data;
  assert.deepEqual([census.builderHead, census.builderTree, census.classificationContractSha256, census.inspected],
    [builderHead, builderTree, classificationContractSha256, members.length]);
  const rows = new Map(census.rows.map(row => [row.canonicalId, row]));
  assert.equal(rows.size, members.length);
  const placement = new Map(fixtures.map(row => [row.canonicalId, row]));
  const runtimeEvidence = new Map();
  const staleRuntimeSources = [];
  const runtimeInputs = [];
  const dependencyDigests = new Map();
  const inspectDependency = path => {
    assert.match(path, /^[a-zA-Z0-9_-][a-zA-Z0-9_./-]*$/);
    assert.ok(path.split('/').every(part => part && !part.startsWith('.')));
    if (!dependencyDigests.has(path)) dependencyDigests.set(path, readFile(new URL('../../' + path, import.meta.url)).then(sha,
      error => { if (error.code === 'ENOENT') return null; throw error; }));
    return dependencyDigests.get(path);
  };
  for (const [index, { data, digest }] of runtime.entries()) {
    assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
    const dependencies = data.dependencies?.files;
    if (dependencies) assert.equal(sha(JSON.stringify(dependencies)), data.dependencies.digest);
    const changed = dependencies && (await Promise.all(dependencies.map(async ([path, hash]) =>
      await inspectDependency(path) === hash ? null : path))).filter(Boolean);
    const currentDependencies = Boolean(dependencies?.length && !changed.length);
    const file = basename(runtimeReports[index]);
    assert.ok(Array.isArray(data.results), 'Runtime evidence needs versioned results: ' + file);
    const terrain = data.productionQualified === false && data.saveUnchanged === true &&
      Number.isSafeInteger(data.seed) && typeof data.generator === 'string' &&
      new RegExp('^civ:surface-v1:' + data.seed + ':-?\\d+:-?\\d+$').test(data.site?.id) &&
      settlementClasses.includes(data.site.classification) && {
        site: data.site.id, seed: data.seed, generator: data.generator, biome: data.site.biome, classification: data.site.classification,
      };
    runtimeInputs.push({ file, digest, ...(dependencies && { dependencyContract: data.dependencies.digest, changed }),
      ...(terrain && { terrain }) });
    for (const result of data.results) {
      const { canonicalId, sourceVersion, state, failedCheck, reason } = result;
      const original = sources.get(canonicalId);
      if (!original || original.version !== sourceVersion) {
        staleRuntimeSources.push({ file, canonicalId, sourceVersion, current: original?.version });
        continue;
      }
      if (result.producer) assert.deepEqual([result.producer.path, result.producer.blob], [original.sourcePath, original.sourceBlob]);
      const placement = state === 'native-placement' && terrain && result.accepted;
      const terrainRefusal = terrain && state === 'exception';
      if (placement) {
        assert.ok(isDigest(placement.stageSha256) && placement.origin?.length === 3 && placement.origin.every(Number.isSafeInteger) &&
          [0, 1, 2, 3].includes(placement.turns) && placement.mountedEntrances?.length && placement.interiors &&
          (placement.pavedStageSha256 === undefined || isDigest(placement.pavedStageSha256)));
      } else if (state !== 'native-compatible' && state !== 'exception' && !gateProofs.has(state)) continue;
      const verified = state === 'native-compatible' && Boolean(result.nativeSnapshot || data.scope === 'Native building evidence from authenticated batches');
      if (state === 'native-compatible' && !verified) continue;
      const movement = result.workday?.verifiedMovementTicks;
      const workday = verified && Array.isArray(movement) && movement.length === 2 &&
        movement.every(ticks => Number.isSafeInteger(ticks) && ticks > 0);
      const serviceRefusal = result.shelterRefusal ?? result.workdayRefusal ?? result.receptionRefusal;
      const receipt = { state, report: file, digest, currentDependencies,
        ...(failedCheck && { failedCheck }), ...(reason && { reason }), ...((placement || terrainRefusal) && { terrain }),
        ...(verified && typeof serviceRefusal === 'string' && serviceRefusal && { serviceRefusal }),
        ...(terrainRefusal && Number.isSafeInteger(result.attempts) && { attempts: result.attempts }),
        ...(verified && isDigest(result.nativeSnapshot) && { nativeSnapshot: result.nativeSnapshot }),
        ...(workday && { workdayMovementTicks: movement }),
        ...(placement && { placement: { origin: placement.origin, turns: placement.turns, sha256: placement.stageSha256,
          ...(placement.pavedStageSha256 && { roadSha256: placement.pavedStageSha256 }) } }) };
      if (!runtimeEvidence.has(canonicalId)) runtimeEvidence.set(canonicalId, []);
      runtimeEvidence.get(canonicalId).push(receipt);
    }
  }
  const documents = new Map();
  const openEvidence = path => {
    assert.match(path, /^qualification\/[a-zA-Z0-9_./-]+\.json$/);
    assert.ok(!path.split('/').includes('..'));
    if (!documents.has(path)) documents.set(path, readJson(resolve(builder, 'docs/building-pool/unified', path)).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    }));
    return documents.get(path);
  };
  const admitted = new Map(approvals.map(row => [row.canonicalId, row]));
  const sharedRoles = new Map();
  for (const member of members) {
    const prior = admitted.get(member.canonicalId);
    if (!prior) continue;
    const key = role(member), classes = sharedRoles.get(key) ?? new Set();
    for (const classification of prior.settlements.filter(value => isSettlementSizeEligible(value, member.size))) classes.add(classification);
    sharedRoles.set(key, classes);
  }
  const reusable = { geometry: 0, authoredPlacement: 0, originalNativeReplay: 0, originalNavigation: 0, originalVisual: 0,
    pendingWithAdditionalBuilderEvidence: 0, sourceMatchedRuntimeResult: 0, currentRuntimeResult: 0,
    sourceMatchedTerrainPlacement: 0, sourceMatchedTerrainRefusal: 0, sourceMatchedReceivingSnapshot: 0, sourceMatchedWorkday: 0 };
  const totals = Object.fromEntries(actionOrder.map(action => [action, 0]));
  const dependencies = new Map();
  const output = [];
  for (const member of members) {
    const { canonicalId, sourceVersion, category, biome, size } = member;
    const eligibleClasses = settlementClasses.filter(classification => isSettlementSizeEligible(classification, size));
    const censusRow = rows.get(canonicalId), source = sources.get(canonicalId), fixture = placement.get(canonicalId);
    assert.deepEqual([censusRow.sourceVersion, censusRow.category, censusRow.biome, censusRow.size], [sourceVersion, category, biome, size]);
    const inherited = {};
    if (censusRow.state === 'classified') { inherited.geometry = true; reusable.geometry++; }
    if (fixture) {
      const { testedSite: site } = fixture;
      const record = await openEvidence(site.evidence);
      const exact = record?.data.rows.find(row => row.canonicalId === canonicalId && evidenceVersion(row) === sourceVersion);
      assert.deepEqual([fixture.sourceVersion, record?.digest, exact?.replay?.snapshotSha256 ?? exact?.replay?.snapshotDigest],
        [sourceVersion, site.evidenceSha256, site.snapshotSha256]);
      inherited.authoredPlacement = { report: site.evidence, sha256: record.digest, snapshot: site.snapshotSha256 };
      reusable.authoredPlacement++;
    }
    if (source.nativeEvidence) {
      const record = await openEvidence(source.nativeEvidence);
      const candidates = Array.isArray(record?.data.rows) ? record.data.rows : [record?.data];
      const exact = candidates.find(row => row && (row.canonicalId ?? row.id) === canonicalId && evidenceVersion(row) === sourceVersion);
      const replay = exact?.replay;
      if (replay?.snapshotSha256 || replay?.snapshotDigest) {
        inherited.originalNativeReplay = { report: source.nativeEvidence, sha256: record.digest,
          snapshot: replay.snapshotSha256 ?? replay.snapshotDigest };
        reusable.originalNativeReplay++;
        if ((replay.navigation?.reachedPositions ?? replay.reachableFromEntrance ?? 0) > 0 &&
            (replay.blockedOpenPositions ?? 0) === 0) {
          inherited.originalNavigation = true;
          reusable.originalNavigation++;
        }
      }
    }
    if (source.visualEvidence) {
      const record = await openEvidence(source.visualEvidence);
      const { version, sourceBlob, captures } = record?.data ?? {};
      if (version === sourceVersion && sourceBlob === source.sourceBlob && captures?.length && captures.every(capture =>
        capture.gpuError === 0 && capture.foreground > 0 && /^[a-f0-9]{64}$/.test(capture.sha256))) {
        inherited.originalVisual = { report: source.visualEvidence, sha256: record.digest, captures: captures.length };
        reusable.originalVisual++;
      }
    }
    const receipts = runtimeEvidence.get(canonicalId) ?? [];
    const applicableTerrain = receipts.filter(({ terrain }) => terrain?.biome === biome && eligibleClasses.includes(terrain.classification));
    const placedOnTerrain = applicableTerrain.filter(({ state }) => state === 'native-placement');
    if (receipts.length) reusable.sourceMatchedRuntimeResult++;
    if (receipts.some(receipt => receipt.currentDependencies)) reusable.currentRuntimeResult++;
    if (receipts.some(receipt => receipt.nativeSnapshot)) reusable.sourceMatchedReceivingSnapshot++;
    if (receipts.some(receipt => receipt.workdayMovementTicks)) reusable.sourceMatchedWorkday++;
    if (placedOnTerrain.length) reusable.sourceMatchedTerrainPlacement++;
    if (applicableTerrain.some(({ state }) => state === 'exception')) reusable.sourceMatchedTerrainRefusal++;
    let action = 'production-admitted', dependency;
    let constructionBound;
    const candidate = ready?.candidates.get(canonicalId);
    if (!admitted.has(canonicalId)) {
      if (inherited.authoredPlacement || inherited.originalNativeReplay || inherited.originalVisual) reusable.pendingWithAdditionalBuilderEvidence++;
      const evaluated = receipts.filter(receipt => receipt.state === 'native-compatible' || receipt.state === 'exception' && !receipt.terrain);
      const latest = evaluated.findLast(receipt => receipt.currentDependencies) ?? evaluated.at(-1);
      const native = latest?.state === 'native-compatible';
      const failure = latest?.state === 'exception' ? latest : null;
      const message = `${failure?.failedCheck ?? ''} ${failure?.reason ?? ''}`;
      const covered = sharedRoles.get(role(member));
      constructionBound = !native && originalModuleOverlayBound(censusRow);
      if (candidate) {
        assert.ok(inherited.geometry && candidate.classes.length && candidate.classes.every(value => eligibleClasses.includes(value)));
        action = 'ready-for-admission';
        dependency = 'exact installed production catalog check';
      } else if (failure?.failedCheck === 'authored-fixture-source' && failure.currentDependencies) {
        action = 'individual-remediation';
        dependency = 'exact authored fixture state and original structural backing';
      } else if (!inherited.geometry || !native && /zero .*bedroom|authored room.*no .*portal/i.test(message)) {
        action = 'individual-remediation';
        dependency = 'original source or room geometry';
      } else if (!native && /historical jamb|authentic portal approach/i.test(message)) {
        action = 'shared-correction';
        dependency = 'authored doorway compatibility';
      } else if (constructionBound || !native && /overlay placement limit/i.test(message)) {
        action = 'shared-correction';
        dependency = 'canonical construction overlay residency';
      } else if (!native && /budget|vertex|mesh|overlay|section limit/i.test(message)) {
        action = 'shared-correction';
        dependency = 'renderer and construction section compatibility';
      } else if (!native && /unreserved|blocked physical extra cell|variant|backing/i.test(message)) {
        action = 'shared-correction';
        dependency = 'original fixture mounting compatibility';
      } else if (failure?.failedCheck === 'native-placement-contract') {
        action = 'shared-correction';
        dependency = 'original placement contract compatibility';
      } else if (receipts.some(receipt => gateProofs.has(receipt.state))) {
        action = 'shared-correction';
        dependency = 'ordinary terrain and installed grouped wall gates';
      } else if (covered && !eligibleClasses.some(classification => covered.has(classification))) {
        action = 'shared-correction';
        dependency = 'runtime scope for ' + role(member) + ' in ' + eligibleClasses.join(', ');
      } else if (covered) {
        action = 'automated-verification';
        dependency = placedOnTerrain.some(({ terrain }) => covered?.has(terrain.classification)) ?
          'applicable installed evidence after verified terrain replay' :
          native ? 'remaining applicable runtime and installed evidence' : 'version-specific native and applicable installed evidence';
      } else {
        action = 'shared-correction';
        dependency = 'runtime coverage for ' + role(member);
      }
      totals[action]++;
      if (action === 'shared-correction') dependencies.set(dependency, (dependencies.get(dependency) ?? 0) + 1);
    }
    output.push({ canonicalId, sourceVersion, family: censusRow.family, category, biome, size, eligibleClasses, action,
      ...(dependency && { dependency }), ...(constructionBound && { constructionBound }), inherited,
      ...(candidate && { candidate }),
      ...(receipts.length && { runtimeEvidence: receipts }) });
  }
  assert.equal(admitted.size + Object.values(totals).reduce((sum, value) => sum + value, 0), members.length);
  assert.equal(totals['ready-for-admission'], ready?.candidates.size ?? 0);
  const manual14Bounds = output.flatMap(({ constructionBound }) => constructionBound ? [constructionBound] : []);
  const expandedManual14CountFits = manual14Bounds.filter(({ expandedCountFits }) => expandedCountFits).length;
  return { evidenceScope: 'Frozen Builder evidence and source-matched runtime qualification queue',
    architectureSha256: architecture.digest, geometryReads: 0, evidenceDocuments: documents.size, reconciled: output.length,
    milliseconds: Math.round(performance.now() - began), inheritedEvidence: reusable, pendingActions: totals,
    manual14CountScreen: { scope: 'Pending exact original module counts in an empty seed. Receiving and physical qualification remain required.',
      legacyLimit: MANUAL14_MAX_CELLS, expandedLimit: MANUAL14_EXPANDED_MAX_ROWS,
      overLegacyLimit: manual14Bounds.length, fitsExpandedCount: expandedManual14CountFits,
      overExpandedLimit: manual14Bounds.length - expandedManual14CountFits },
    runtimeInputs, staleRuntimeSources, ...(ready && { candidateDecisionSha256: ready.digest }),
    sharedDependencies: [...dependencies].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en')), reconciliation: output };
}
