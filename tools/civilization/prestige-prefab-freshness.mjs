// Read-only. A rebuild instruction is never an assertion verifier or a replacement receipt.
import {selectNativeTurnProof} from './prestige-pose.mjs';
import {createHash} from 'node:crypto';
import {relative, resolve, sep} from 'node:path';
import {realpath} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {assessIntrinsicReuse, builderIdentity, qualifierEntry} from './prefab-intrinsic-reuse.mjs';

const digest = /^[0-9a-f]{64}$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = x => sha(JSON.stringify(x));
export const localDependency = p => typeof p === 'string' && /^[a-zA-Z0-9_./@+-]+$/.test(p) &&
  p.split('/').every(s => s && s !== '.' && s !== '..');
// Keep both the recorded closure and any newly discovered harness imports in this checkout.
export function dependencyReader(root, read) {
  const base = realpath(root);
  return async file => {
    const path = relative(root,file).split(sep).join('/');
    if (!localDependency(path) || await realpath(file) !== resolve(await base,path))
      throw Error('Foreign prefab dependency');
    return read(file);
  };
}
const validRows = rows => Array.isArray(rows) && rows.length && rows.every(r => Array.isArray(r) &&
  r.length === 2 && localDependency(r[0]) && digest.test(r[1])) && new Set(rows.map(([p]) => p)).size === rows.length;

// The host has checked the manifest's payload, artifact pin, gate content and subject.
// Never take a Builder identity, version or replacement command from the physical report.
export async function preflightPrefab({root, candidate, contract, authored, current, physical, builder,
  approvalsSha256, binding, boundPayloadSha256, blockers, read}) {
  const {canonicalId, sourceVersion, role} = candidate;
  const recorded = authored.closure ?? authored.closures ?? authored.currentDependencies;
  let firstDependency = null;
  const stop = (reason, nextAction) => ({state:'refused', reason, firstDependency, nextAction});
  const restore = reason => stop(reason, 'Restore the pinned payload, contract and evidence for ' +
    canonicalId + '@' + sourceVersion + ' before site review.');
  if (!validRows(recorded) || hash(recorded) !== authored.subject?.prefabDependenciesSha256 ||
      !current || hash(current.map(([p]) => p)) !== hash(recorded.map(([p]) => p))) return restore('invalid-recorded-closure');
  const changed = recorded.findIndex(([,h],i) => h !== current[i][1]);
  if (changed !== -1) firstDependency = {path:recorded[changed][0],expected:recorded[changed][1],actual:current[changed][1]};
  const pin = authored.archivedPhysicalSha256 ?? authored.pins?.['native.json'];
  if (!digest.test(pin) || !physical || sha(physical) !== pin)
    return stop('missing-or-altered-physical', 'Supply the original physical report under --builder-evidence at its pinned SHA-256.');
  if (blockers.length) return restore(blockers[0].reason);
  if (approvalsSha256 !== pins.expectedApprovalSha256)
    return stop('foreign-approval-baseline', 'Restore the pinned production approvals and catalog.');
  const absent = current.find(([,h]) => h === null);
  if (absent) return stop('missing-dependency', 'Restore the stock checkout file ' + absent[0] + ' before reassessing.');
  if (typeof builder !== 'string' || !builder) return stop('missing-builder', 'Set BUILDER to the clean frozen checkout at ' + pins.expectedBuilderHead + '.');
  let report;
  try { report = JSON.parse(physical[0] === 0x1f ? gunzipSync(physical) : physical); }
  catch { return restore('malformed-physical'); }
  if (!validRows(report?.dependencies?.files) || !validRows(report?.harness?.files)) return restore('invalid-physical-closure');
  const rows = new Map(recorded);
  for (const [p,h] of [...report.dependencies.files, ...report.harness.files])
    if (rows.get(p) !== h) return restore('physical-closure-mismatch');
  const mode = canonicalId.startsWith('r1:house:') ? '--selected-houses' : '--selected-hearth-services';
  const source = authored.source;
  const turns = authored.currentRun?.turns ?? (contract?.orientations?.length===1 ? contract.orientations[0] : report.results?.[0]?.turns);
  const mixed=role==='residence'&&contract?.orientations?.length>1;
  const exactContract=mixed?{...contract,orientations:[turns]}:contract;
  if(mixed&&!contract.orientations.every(turn=>selectNativeTurnProof(report,{canonicalId,sourceVersion,contract:{...contract,orientations:[turn]},turns:turn})))return restore('uncertified-residential-turn');
  const native = selectNativeTurnProof(report,{canonicalId,sourceVersion,contract:exactContract,turns});
  // A report must never opt itself into compact mounting. A separately pinned
  // run description can request it for a non-passive original.
  const run = authored.currentRun;
  const allowCompactPack1 = role !== 'passive-public-access' && run?.allowCompactPack1 === true &&
    run.reportSha256 === pin && run.mode === mode && run.turns === turns;
  const snapshot = authored.rendererScope?.nativeSnapshot ?? run?.nativeSnapshot;
  if (!Array.isArray(report.results) || report.results.length !== 1 || report.inspected !== 1 || report.passed !== 1 ||
      native?.canonicalId !== canonicalId || native.sourceVersion !== sourceVersion ||
      native.state !== 'native-compatible' || !digest.test(native.nativeSnapshot) ||
      !Number.isSafeInteger(native.nativeAccess?.walkableCellsChecked) || native.nativeAccess.walkableCellsChecked < 1 ||
      hash(native.placement ?? null) !== hash(exactContract) || turns === undefined || report.scopeMode !== mode ||
      ![true,false,undefined].includes(report.allowCompactPack1) ||
      (snapshot !== undefined && native.nativeSnapshot !== snapshot) ||
      (run?.reportSha256 !== undefined && run.reportSha256 !== pin))
    return restore('foreign-or-failed-physical');
  const record = source?.record;
  if (record !== undefined && (record?.canonicalId !== canonicalId || record.version !== sourceVersion ||
      record.sourcePath !== source.path || record.sourceBlob !== source.blob)) return restore('foreign-frozen-record');
  const checkout = resolve(root,builder);
  let identity, exact, exactPayloadSha256;
  try {
    identity = await builderIdentity(checkout);
    if (binding) { exact = binding; exactPayloadSha256=boundPayloadSha256??sourceVersion; }
    else {
      const {bindPendingWriterSources} = await import('./prestige-qualification-flow.mjs');
      const verified = await bindPendingWriterSources({root,builder:checkout,entries:[{canonicalId,sourceVersion,placement:contract}]});
      exact = verified.bound[0]; exactPayloadSha256=verified.payloadPins[0];
    }
  } catch {
    return stop('unverified-builder-source', 'Reopen the clean pinned Builder and verify the original and contract with --bind-pending.');
  }
  if (!identity.clean || identity.head !== pins.expectedBuilderHead || identity.head !== source?.commit ||
      identity.tree !== source.tree || exact.canonicalId !== canonicalId || exact.sourceVersion !== sourceVersion ||
      source.payloadSha256 !== exactPayloadSha256 || source.blob !== exact.source.blob || source.path !== exact.source.path ||
      native.producer?.blob !== source.blob || native.producer.path !== source.path ||
      hash(exact.placement) !== hash(contract) || authored.subject.role !== role)
    return restore('foreign-builder-source');
  let unreadable;
  const checkedRead = async file => {
    try { return await read(file); }
    catch (error) { unreadable ??= relative(root,file).split(sep).join('/'); throw error; }
  };
  const check = await assessIntrinsicReuse({root, builder:identity, approvedBuilderHead:pins.expectedBuilderHead,
    reportBytes:physical, reportSha256:pin, read:checkedRead, request:{canonicalId,sourceVersion,mode,turns,
      allowCompactPack1,placementContractSha256:hash(exactContract)}});
  // The assessor uses "fresh" for BOTH drift and invalid proof. Only actual drift is repairable here.
  if (unreadable) {
    firstDependency ??= {path:unreadable,expected:rows.get(unreadable) ?? null,actual:null};
    return stop('missing-dependency', 'Restore the stock checkout file ' + unreadable + ' before reassessing.');
  }
  const unsafe = check.reasons.find(r => !['dependency-drift','harness-drift'].includes(r.reason));
  if (unsafe) return stop(unsafe.reason, 'Restore the pinned ' + unsafe.check + ' inputs and repeat the prefab preflight.');
  if (!firstDependency && check.decision === 'reuse') return {state:'reuse', physicalSha256:pin};
  if (!firstDependency) {
    const path = check.reasons[0]?.detail?.[0];
    if (!localDependency(path)) return restore('unresolved-dependency');
    const bytes = await read(resolve(root,path)).catch(() => null);
    firstDependency = {path,expected:rows.get(path) ?? null,actual:bytes ? sha(bytes) : null};
    if (!bytes) return stop('missing-dependency', 'Restore the stock checkout file ' + path + ' before reassessing.');
  }
  const output = resolve(root,'..','prefab-' + sourceVersion + '-' + hash(firstDependency).slice(0,12) + '.json');
  return {state:'rebuild-required', reason:'stale-prefab-dependencies', firstDependency,
    nextAction:'Run the selected stock qualifier from the game root with a new output path. Reassemble the unsigned prefab from its new proof before site review.',
    argv:['node',qualifierEntry,checkout,output,mode,'--pending','--sources='+canonicalId,
      ...(allowCompactPack1 ? ['--compact-pack1'] : []),'0','1']};
}
