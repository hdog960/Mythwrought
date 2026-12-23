import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const imageSha = image => sha(JSON.stringify(image));
const describe = (bytes, sequence) => ({ bytes, sha256: sha(bytes), sequence, formatVersion: JSON.parse(bytes).version });

/** Optional one-shot artifact writer for developer audits, never a player save or receipt. */
export function createTownRoadDiagnosticCapture(output) {
  if (output === undefined) return undefined;
  assert.ok(typeof output === 'string' && output.length);
  let captured = false;
  return async ({ scope, placement, paving, reopened, storage, services, provenance }) => {
    if (captured) return false;
    assert.ok(settlementClassForSite(scope.site) === 'town' && consecutiveVillageRoadStages(placement,paving,scope),
      'Not a consecutive native Town stage pair in the exact scope');
    const { stage: mounted } = openVillagePlacementStage(paving,scope);
    const { source, world } = reopened;
    assert.ok(source === 'primary' && world.seed === scope.seed &&
      world.base.generationProfile.generator === scope.generator, 'Wrong cold world');
    assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{ includePack3:Object.hasOwn(mounted.staged,'pack3'),
      includeConstructionFence:Object.hasOwn(mounted.staged,'constructionFence') }),mounted.staged,'Stale cold owner bytes');
    assert.equal(JSON.stringify(world.save()),mounted.staged.base[0],'Stale cold terrain');
    assert.ok(mounted.road.length && mounted.road.every(({at,state}) =>
      world.get(...at) === state.id && world.getPack2State(...at)?.rotation === state.rotation),'Stale cold road');
    const { ok, beds, minimumResidents, missing } = services;
    assert.ok(typeof ok === 'boolean' && Number.isSafeInteger(beds) && Number.isSafeInteger(minimumResidents) &&
      Array.isArray(missing) && missing.every(reason => typeof reason === 'string'),'Missing observed stock service result');
    const { stage: initial } = openVillagePlacementStage(placement,scope);
    const diagnostic = { kind:'candidate-only-native-road-diagnostic', version:1, scope,
      placement:{ ...describe(placement,1), beforeSha256:imageSha(initial.before), afterSha256:imageSha(initial.staged) },
      paving:{ ...describe(paving,2), beforeSha256:imageSha(mounted.before), afterSha256:imageSha(mounted.staged),
        roadCells:mounted.road.length },
      observedServices:{ok,beds,minimumResidents,missing} };
    if (provenance) {
      assert.equal(ok,true,'Successful mounted stock services are required for provenance capture');
      assert.ok(boundCaptures.has(provenance) && provenance.pristineBeforeSha256 === imageSha(initial.before) &&
        provenance.placementSha256 === diagnostic.placement.sha256 && provenance.pavingSha256 === diagnostic.paving.sha256,
      'Unbound or stale native capture provenance');
      diagnostic.provenance = provenance;
    }
    await writeFile(output,JSON.stringify(diagnostic)+'\n',{flag:'wx'});
    captured = true;
    return true;
  };
}

const digest = /^[a-f0-9]{64}$/;
const openedContexts = new WeakSet(), boundCaptures = new WeakSet();
async function boundedInput(path, maximum) {
  assert.ok((await stat(path)).size <= maximum, 'Pending capture input exceeds byte bound');
  const bytes = await readFile(path);
  assert.ok(bytes.length <= maximum, 'Pending capture input exceeds byte bound');
  return bytes;
}

/** Authenticate pending-only context after the actual stock loader accepted these effective bytes.
 * Untrusted report metadata alone cannot distinguish a test overlay from an approved offer. */
export async function openPendingTownCaptureContext({ manifestPath, manifestSha256, pins, effectiveApprovalBytes, expectedBuilderTree }) {
  const manifestBytes = await boundedInput(manifestPath, 4096);
  assert.ok(digest.test(manifestSha256) && sha(manifestBytes) === manifestSha256, 'Pending capture manifest pin mismatch');
  const {schema,scope,canonicalId,baselineApprovalSha256,pendingDecisionSha256,effectiveApprovalSha256,effectiveIndexSha256}
    = JSON.parse(manifestBytes);
  assert.ok(schema === 'mythwrought.pending-town-native-capture.v1' &&
    [baselineApprovalSha256,pendingDecisionSha256,effectiveApprovalSha256,effectiveIndexSha256].every(h=>digest.test(h)),
  'Invalid pending capture manifest');
  assert.equal(scope?.site?.split(':').slice(2,3)[0], String(scope?.seed));
  assert.equal(settlementClassForSite(scope.site), 'town');
  assert.ok(effectiveApprovalBytes.length === pins.expectedApprovalBytes &&
    sha(effectiveApprovalBytes) === effectiveApprovalSha256 && pins.expectedApprovalSha256 === effectiveApprovalSha256 &&
    pins.expectedIndexSha256 === effectiveIndexSha256, 'Effective loader pin mismatch');
  const dir=dirname(manifestPath);
  const priorBytes=gunzipSync(await boundedInput(resolve(dir,'baseline-approvals.json.gz'),2_000_000),{maxOutputLength:4_000_000});
  const decisionBytes=await boundedInput(resolve(dir,'decision.json'),64_000);
  assert.equal(sha(priorBytes),baselineApprovalSha256,'Historical baseline pin mismatch');
  assert.equal(sha(decisionBytes),pendingDecisionSha256,'Pending decision pin mismatch');
  const before=JSON.parse(priorBytes),effective=JSON.parse(effectiveApprovalBytes), decision=JSON.parse(decisionBytes);
  const {admissions}=effective, previous=before.admissions;
  assert.ok(before.schema === 'mythwrought.production-building-approvals.v1' && effective.schema === before.schema &&
    before.builderHead === pins.expectedBuilderHead && effective.builderHead === before.builderHead &&
    effective.indexSha256 === effectiveIndexSha256 && digest.test(before.indexSha256) &&
    Array.isArray(previous) && Array.isArray(admissions) && admissions.length === previous.length+1 &&
    new Set(admissions.map(a=>a.canonicalId)).size === admissions.length,'Invalid historical versus effective approval packets');
  assert.deepEqual(admissions.slice(0,-1),previous,'Effective catalog replaced a previous approval row');
  const added=admissions.at(-1), item=decision.entries?.[0], contractSha256=sha(JSON.stringify(added.placement??null));
  assert.ok(decision.schema === 'mythwrought.original-service-production.v1' && decision.status === 'pending-canonical-review' &&
    decision.builderHead === before.builderHead && /^[0-9a-f]{40}$/.test(expectedBuilderTree??'') && decision.builderTree===expectedBuilderTree &&
    decision.priorProductionVersions === previous.length && decision.candidateVersions === 1 && decision.entries.length === 1 &&
    added.canonicalId === canonicalId && item?.canonicalId === canonicalId && item.sourceVersion === added.sourceVersion &&
    item.biome === 'desert' && JSON.stringify(item.classes) === '["town"]' && JSON.stringify(added.settlements) === '["town"]' &&
    digest.test(item.sourceVersion??"") && item.placementContractSha256 === contractSha256 &&
    item.originalVisual === added.receipts?.visual && added.receipts?.approval === 'sha256:'+pendingDecisionSha256+'#'+canonicalId,
  'Pending decision does not bind one exact added source');
  const result=Object.freeze({manifestSha256,scope:Object.freeze(scope),builderHead:before.builderHead,builderTree:decision.builderTree,
    baseline:Object.freeze({approvalSha256:baselineApprovalSha256,indexSha256:before.indexSha256,versions:previous.length}),
    effective:Object.freeze({approvalSha256:effectiveApprovalSha256,indexSha256:effectiveIndexSha256,versions:admissions.length}),
    target:Object.freeze({canonicalId,sourceVersion:added.sourceVersion,placementContractSha256:contractSha256}),pendingDecisionSha256});
  openedContexts.add(result);
  return result;
}

/** This is a capture assertion, not admission, install, or reviewer evidence authority. */
export function bindPendingTownCapture(context,{scope,stage,surveyed,pristineBefore,selection,placement,paving}) {
  assert.ok(openedContexts.has(context) && selection.production && selection.fresh && selection.primary && !selection.regional,
    'Pending provenance requires a fresh stock ordinary survey');
  assert.deepEqual(scope,context.scope,'Fresh stock scope differs from pinned scope');
  assert.ok(consecutiveVillageRoadStages(placement,paving,scope),'Nonconsecutive native capture records');
  assert.deepEqual(stage,openVillagePlacementStage(placement,scope).stage,'Detached native capture stage');
  assert.deepEqual(stage.before,pristineBefore,'Native stage is not the exact pristine before image');
  assert.ok(JSON.parse(pristineBefore.base[0]).edits.length===0 &&
    ['pack2','manual14','pack5','pack3','constructionFence'].every(k=>!pristineBefore[k]||pristineBefore[k].every(v=>v===null)),
    'Non-pristine before owner image');
  const identity=({canonicalId,sourceVersion,origin,turns})=>({canonicalId,sourceVersion,origin,turns});
  assert.deepEqual(surveyed.map(({entry,candidate:{plan}})=>identity({...plan,canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion})),
    stage.plots.map(identity),'Exact stock survey roster differs from native placement');
  const selected=stage.plots.filter(p=>p.canonicalId===context.target.canonicalId && p.sourceVersion===context.target.sourceVersion);
  if(selected.length!==1)return null;
  const p=Object.freeze({...context,mode:'ordinary-native-selected',target:Object.freeze({...context.target,origin:Object.freeze([...selected[0].origin]),
    turns:selected[0].turns}),pristineBeforeSha256:imageSha(pristineBefore),placementSha256:sha(placement),pavingSha256:sha(paving)});
  boundCaptures.add(p);
  return p;
}
