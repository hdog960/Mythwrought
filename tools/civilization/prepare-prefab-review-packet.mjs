import {compiledInstitutionPayloadSha256} from '../../src/civilization/ordinary-theater-hill.mjs';
import { dependencyReader, localDependency, preflightPrefab } from './prestige-prefab-freshness.mjs';
import { qualifierEntry } from './prefab-intrinsic-reuse.mjs';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingDisposition } from '../../src/civilization/alpha-building-scope.mjs';
import { openProductionQualificationReceipt } from './production-qualification-receipts.mjs';
import { inspectOwnerPrefabCheckout } from '../devkit/catalog-handoff.mjs';

// The seven prefab gates of mythwrought.production-qualification-receipt.v1 (production-qualification-receipts.mjs).
export const prefabChecks = Object.freeze(['structure', 'collision', 'entrance', 'foundationContract', 'renderBudget', 'visual', 'authoredRole']);
const digest = /^[0-9a-f]{64}$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const positive = value => Number.isSafeInteger(value) && value > 0;
const digests = (list, count = 1) => Array.isArray(list) && list.length >= count && list.every(value => digest.test(value ?? ''));
const claims = (artifact, check) => Array.isArray(artifact.isoClaims) && artifact.isoClaims.includes(check);

/** Each gate needs content in the authored artifact, never the subject alone. Two authored forms exist: the explicit
 * per-check claim form (Pearvesper witness) and the recorded measurement form (Saffroncup evidence). */
const gateContent = {
  structure: a => (claims(a, 'structure') && positive(a.materials?.native) && digest.test(a.source?.payloadSha256 ?? '')) ||
    (digest.test(a.native ?? '') && positive(a.structuralCells)),
  collision: a => (claims(a, 'collision') && positive(a.contacts)) || positive(a.contactColumns),
  entrance: a => (claims(a, 'entrance') && positive(a.doors)) || digests(a.groundedRoleWitness, 2),
  foundationContract: a => (claims(a, 'foundationContract') && positive(a.contacts)) ||
    (positive(a.contactColumns) && positive(a.structuralCells)),
  renderBudget: a => (claims(a, 'renderBudget') && positive(a.materials?.native) && digest.test(a.archivedPhysicalSha256 ?? '') &&
    ((typeof a.rendererScope === 'string' && a.rendererScope.length > 0) || (typeof a.rendererScope === 'object' && a.rendererScope !== null))) ||
    digests(a.sectionBudgetEvidence),
  visual: a => (claims(a, 'visual') && digest.test(a.exportedVisuals?.sha256 ?? '') && positive(a.exportedVisuals?.views)) ||
    (digest.test(a.builderVisuals ?? '') && digest.test(a.installedPaintAndSilhouette ?? '')),
  authoredRole: a => (claims(a, 'authoredRole') && typeof a.reservedWitness === 'object' && a.reservedWitness !== null) ||
    digests(a.groundedRoleWitness, 2),
};
const previewOnly = a => a.preview === true || a.status === 'preview' || a.exportedVisuals?.preview === true ||
  a.builderVisualsStatus === 'preview';

function sourceIdentity(a) {
  const head = a.source?.commit ?? a.builderHead, tree = a.source?.tree ?? a.builderTree, blob = a.source?.blob ?? a.sourceBlob;
  return /^[0-9a-f]{40}$/.test(head ?? '') && /^[0-9a-f]{40}$/.test(tree ?? '') && /^[0-9a-f]{40}$/.test(blob ?? '')
    ? { head, tree, blob } : null;
}
// Deeper Builder digests the artifact cites. They are re-resolved only from an explicitly supplied local directory.
const builderDigests = a => [a.native, a.builderVisuals, a.installedPaintAndSilhouette, a.exportedVisuals?.sha256,
  a.archivedPhysicalSha256].filter(value => digest.test(value ?? ''));

/** Deterministic unsigned owner-review packet, or exact per-candidate refusals. No approvals, pins or writes. */
export async function preparePrefabReviewPacket({ root, manifest, builderEvidence, pendingBuilder, geometryDirectory, frozenBuilder = pendingBuilder ?? process.env.BUILDER, read = readFile }) {
  if (manifest?.schema !== 'mythwrought.prefab-review-manifest.v1' || !Array.isArray(manifest.candidates))
    throw Error('Expected a mythwrought.prefab-review-manifest.v1 manifest');
  // Compare real current Git-tracked bytes before constructing any proof pins.
  // Injected-reader and recorded-history audits retain their previous semantics.
  if(read===readFile){
    const current=manifest.candidates.filter(row=>row.dependencies!=='recorded'&&Array.isArray(row.closure)&&row.closure.length);
    if(current.length)inspectOwnerPrefabCheckout({root,manifest:{candidates:current}});
  }
  const at = path => isAbsolute(path) ? path : resolve(root, path);
  const tryRead = async path => { try { return await read(at(path)); } catch { return null; } };
  const approvalsBytes = gunzipSync(await read(resolve(root, 'assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
  const admitted = new Set(JSON.parse(approvalsBytes).admissions.map(row => row.canonicalId + '@' + row.sourceVersion));
  let pending;
  if (pendingBuilder !== undefined) {
    const { bindPendingWriterSources } = await import('./prestige-qualification-flow.mjs');
    const entries = await Promise.all(manifest.candidates.map(async candidate => typeof candidate.placement === 'string' ?
      { ...candidate, placement: JSON.parse(await tryRead(candidate.placement) ?? 'null') } : candidate));
    pending = await bindPendingWriterSources({ root, builder: pendingBuilder, entries, geometryDirectory });
    if (sha(approvalsBytes) !== pending.approvalsSha256) throw Error('Pending source catalog baseline changed');
  }
  const seenSubjects = new Map();
  const results = [];
  for (const [index, candidate] of manifest.candidates.entries()) {
    const { canonicalId, sourceVersion, role, placement, closure, payload, artifact, artifactSha256, dependencies = 'current' } = candidate;
    const missing = [];
    const refuse = (check, reason, detail) => missing.push({ check, reason, ...(detail !== undefined && { detail }) });
    const row = { canonicalId, sourceVersion, role };
    if (typeof canonicalId !== 'string' || !digest.test(sourceVersion ?? '') || typeof role !== 'string' || !role) {
      results.push({ ...row, status: 'refused', missing: [{ check: 'identity', reason: 'malformed-candidate' }] });
      continue;
    }
    if (alphaBuildingDisposition(canonicalId, sourceVersion) !== 'alpha') refuse('identity', 'outside-alpha-scope');
    const control = admitted.has(canonicalId + '@' + sourceVersion);
    // Exact original payload for the frozen source version.
    const payloadBytes = payload ? await tryRead(payload) : null;
    if (!payloadBytes) refuse('identity', 'missing-payload', payload ?? null);
    else {
      const parsed = JSON.parse(payload.endsWith('.gz') ? gunzipSync(payloadBytes) : payloadBytes);
      if (parsed.id !== canonicalId || hash(parsed) !== (pending?.payloadPins?.[index]??compiledInstitutionPayloadSha256(canonicalId,sourceVersion)??sourceVersion)) refuse('identity', 'stale-source');
    }
    // Authored artifact pinned by the authorized evidence list.
    const artifactBytes = artifact ? await tryRead(artifact) : null;
    if (!digest.test(artifactSha256 ?? '')) refuse('artifact', 'unpinned-artifact');
    if (!artifactBytes) refuse('artifact', 'missing-artifact', artifact ?? null);
    else if (digest.test(artifactSha256 ?? '') && sha(artifactBytes) !== artifactSha256) refuse('artifact', 'stale-artifact', sha(artifactBytes));
    const authored = artifactBytes ? JSON.parse(artifactBytes) : null;
    // Subject: exact contract, and the dependency closure as it stands in this checkout.
    const binding = pending?.bound[index];
    if (binding && authored) {
      const producer = sourceIdentity(authored);
      if (!producer || producer.head !== pending.builderHead || producer.tree !== pending.builderTree || producer.blob !== binding.source.blob)
        refuse('structure', 'foreign-pending-producer');
    }
    const contract = binding ? binding.placement : typeof placement === 'string' ? JSON.parse(await tryRead(placement) ?? 'null') : placement ?? null;
    if (contract?.canonicalId !== canonicalId || contract?.sourceVersion !== sourceVersion) refuse('foundationContract', 'missing-or-foreign-contract');
    // Existing controls and recorded-only audits never enter pending rebuild dispatch.
    const intrinsic = !control && dependencies !== 'recorded' && canonicalId.startsWith('r1:') &&
      (['passive-public-access','residence'].includes(role) || authored?.archivedPhysicalSha256 !== undefined ||
       authored?.pins?.['native.json'] !== undefined || (Array.isArray(closure) && closure.includes(qualifierEntry)));
    const readDependency = intrinsic ? dependencyReader(root,read) : null;
    let closureRows = null;
    if (dependencies === 'recorded') {
      // Historical verification of authored evidence only; it can never yield a ready candidate.
      closureRows = authored?.closures ?? authored?.closure ?? null;
      const drift = [];
      for (const [path, pinned] of closureRows ?? []) {
        const bytes = await tryRead(path);
        if (!bytes || sha(bytes) !== pinned) drift.push(path);
      }
      if (drift.length) row.currentDependencyDrift = drift; // reported, never hidden; recorded mode is never ready
    } else if (Array.isArray(closure) && closure.length) {
      closureRows = [];
      for (const path of closure) {
        const bytes = !intrinsic ? await tryRead(path) :
          localDependency(path) ? await readDependency(at(path)).catch(() => null) : null;
        if (!bytes) {
          refuse('dependencies', 'missing-dependency', path);
          if (!intrinsic) continue;
        }
        closureRows.push([path, bytes ? sha(bytes) : null]);
      }
    } else refuse('dependencies', 'missing-closure');
    const subject = { canonicalId, sourceVersion, role, placementContractSha256: hash(contract),
      prefabDependenciesSha256: closureRows ? hash(closureRows) : null };
    if (authored) {
      for (const field of Object.keys(subject))
        if (authored.subject?.[field] !== subject[field])
          refuse('subject', field === 'prefabDependenciesSha256' ? 'stale-dependency' : 'stale-subject', field);
      if (!sourceIdentity(authored)) refuse('structure', 'missing-source-identity');
      if (previewOnly(authored)) refuse('visual', 'preview-only');
      for (const check of prefabChecks) if (!gateContent[check](authored)) refuse(check, 'metadata-only');
    }
    // Optional re-resolution of cited Builder digests from an explicitly authorized local directory.
    let builder = 'not-reverified', physical;
    const physicalPin = authored?.archivedPhysicalSha256 ?? authored?.pins?.['native.json'];
    if (authored && builderEvidence) {
      const unresolved = [];
      const digests = new Set(builderDigests(authored));
      if (intrinsic && digest.test(physicalPin ?? '')) digests.add(physicalPin);
      for (const value of digests) {
        const bytes = await tryRead(resolve(builderEvidence, value));
        if (!bytes || sha(bytes) !== value) unresolved.push(value);
        else if (value === physicalPin) physical = bytes;
      }
      builder = unresolved.length ? { unresolved } : 'reverified';
      if (unresolved.length) refuse('builder', 'missing-builder-evidence', unresolved);
    }
    if (intrinsic && authored) {
      const blockers = missing.filter(m => m.reason !== 'stale-dependency' && m.reason !== 'missing-dependency');
      row.freshness = await preflightPrefab({root,candidate,contract,authored,current:closureRows,physical,
        builder:frozenBuilder,approvalsSha256:sha(approvalsBytes),binding,boundPayloadSha256:pending?.payloadPins?.[index],blockers,read:readDependency});
      if (row.freshness.state !== 'reuse') refuse('freshness', row.freshness.reason, row.freshness);
    }
    const subjectKey = hash(subject);
    if (seenSubjects.has(subjectKey)) {
      results.push({ ...row, status: 'duplicate-subject', sameAs: seenSubjects.get(subjectKey) });
      continue;
    }
    seenSubjects.set(subjectKey, canonicalId);
    if (missing.length) {
      results.push({ ...row, status: control ? 'control-refused' : 'refused', subject, missing });
      continue;
    }
    // Unsigned receipt in the exact checker schema; it opens only for this dry check, never as an owner pin.
    const evidence = Object.fromEntries(prefabChecks.map(check => [check, { artifactSha256, assertion: check }]));
    const receiptBytes = Buffer.from(JSON.stringify({ schema: 'mythwrought.production-qualification-receipt.v1', kind: 'prefab', subject, evidence }));
    await openProductionQualificationReceipt({ bytes: receiptBytes, expectedSha256: sha(receiptBytes),
      readArtifact: value => value === artifactSha256 ? artifactBytes : null,
      verifyAssertion: ({ check, receipt, bytes }) => hash(receipt.subject) === subjectKey && sha(bytes) === artifactSha256 &&
        gateContent[check](JSON.parse(bytes)) && !previewOnly(JSON.parse(bytes)) });
    const historical = dependencies === 'recorded';
    results.push({ ...row, status: control ? (historical ? 'control-verified-historical' : 'control-verified') :
      historical ? 'verified-historical' : 'ready-for-owner-review',
      subject, artifactSha256, unsignedReceipt: receiptBytes.toString('utf8'), unsignedReceiptSha256: sha(receiptBytes), builder });
  }
  const count = status => results.filter(result => result.status === status).length;
  return { schema: 'mythwrought.prefab-owner-review-packet.v1', unsigned: true,
    note: 'Unsigned preparation only. The receiving owner reviews and pins each receipt; nothing here is an approval.',
    approvalsSha256: sha(approvalsBytes), examined: manifest.candidates.length,
    counts: { readyForOwnerReview: count('ready-for-owner-review'), controlsVerified: count('control-verified'),
      controlsRefused: count('control-refused'), controlsHistorical: count('control-verified-historical'),
      historical: count('verified-historical'), refused: count('refused'),
      duplicates: count('duplicate-subject') },
    newCandidates: count('ready-for-owner-review'), results };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [manifestPath, ...rest] = process.argv.slice(2);
  const builderFlag = rest.find(arg => arg.startsWith('--builder-evidence='));
  const pendingFlag = rest.find(arg => arg.startsWith('--bind-pending='));
  if (!manifestPath || rest.some(arg => arg !== builderFlag && arg !== pendingFlag) || new Set(rest).size !== rest.length ||
    pendingFlag === '--bind-pending=')
    throw Error('Usage: node tools/civilization/prepare-prefab-review-packet.mjs MANIFEST.json [--builder-evidence=DIR] [--bind-pending=BUILDER]');
  const packet = await preparePrefabReviewPacket({ root: process.cwd(), manifest: JSON.parse(await readFile(manifestPath)),
    pendingBuilder: pendingFlag?.slice('--bind-pending='.length), builderEvidence: builderFlag?.slice('--builder-evidence='.length) });
  process.stdout.write(JSON.stringify(packet, null, 2) + '\n');
}
