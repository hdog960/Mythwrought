import {issueExactSourceLocalPrestige} from './source-local-prestige-guard-DOT.mjs';
import {sourceLocalProfile} from './combined-source-local-registry.mjs';
import {resolveOriginalManual14Construction} from './manual14-expanded-world.mjs';
import {hillsideDeferredRoad} from './settlement-hillside.mjs';
import {exactWispglassNativeFinalLimit,bindNativeUpperReview} from './reviewed-settlement-upper-allowance.mjs';
import { reviewedHillFootingStamp } from './reviewed-hill-footing.mjs';
import { settlementEarthworksDigest } from './settlement-earthworks.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from './placement-stage.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { SettlementLayoutRefusal, describeSettlementLayoutRefusal } from './settlement-fit.mjs';
import { prepareHillsideReceiver, readHillsideTerrainPlan } from './settlement-hillside.mjs';
import { openPrestigePavedRoute } from './prestige-paved-route.mjs';
import { prepareSettlementMaterializer } from './settlement-materializer.mjs';

export const prestigeProposalKind = 'mythwrought.settlement-prestige.v1';
const digest = /^[a-f0-9]{64}$/;
const bytes = data => JSON.stringify(data);
const refused = state => ({ ok: false, state });
const sha = text => settlementEarthworksDigest(text);

/** The caller supplies the authenticated, detached before-image and its complete
 * owner reservation reader. Model output carries proposals only. Neither
 * terrain nor road rows from a proposal are ever used directly for writes.
 */
export async function preparePrestigeSettlement({ world, storage, site, catalog, proposal,
  reservedAt, buildHearthsDoorSuccessor, expectedPlanBytes, pavedRoutePermit, verifyPavedRoutePermit, sharedYardEdge, reviewedHillFooting, composedHillJointRoad, nativeUpperReview, inspectPriorRenderFailure, exactSourceLocalPrestige }) {
  const scope = { site: site?.id, seed: world?.seed, generator: world?.base.generationProfile?.generator };
  if (typeof scope.site !== 'string' || typeof scope.generator !== 'string' || !Number.isSafeInteger(scope.seed) ||
      proposal?.kind !== prestigeProposalKind || !digest.test(proposal.beforeSha256 ?? '') ||
      !digest.test(proposal.original?.sourceVersion ?? '') || typeof reservedAt !== 'function' ||
      typeof buildHearthsDoorSuccessor !== 'function' || !storage || !catalog ||
      proposal.scope?.site !== scope.site || proposal.scope.seed !== scope.seed ||
      proposal.scope.generator !== scope.generator ||
      (proposal.earthworks !== undefined && (!Array.isArray(proposal.earthworks?.cuts) ||
        !Array.isArray(proposal.earthworks?.foundation)))) return refused('invalid-prestige-proposal');
  proposal = structuredClone(proposal);

  const readBefore = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true });
  const before = bytes(readBefore());
  if (await sha(before) !== proposal.beforeSha256) return refused('wrong-prestige-before-image');

  const { canonicalId, sourceVersion } = proposal.original;
  const entry = catalog.get(canonicalId);
  if (entry?.sourceVersion !== sourceVersion || !entry.placement ||
      !entry.settlements.includes(site.classification)) return refused('exact-placement-contract-required');
  const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: site.classification, version: sourceVersion });
  if (!blueprint || await sha(bytes(blueprint)) !== (entry.authenticatedPayloadSha256??sourceVersion)) return refused('wrong-prestige-source');

  if (proposal.approachFill !== undefined && pavedRoutePermit === undefined)
    return refused('unverified-paved-route-permit');
  let pavedRoute;
  if (pavedRoutePermit !== undefined) {
    pavedRoute = await openPrestigePavedRoute({ permit: pavedRoutePermit, verifyPermit: verifyPavedRoutePermit,
      scope, beforeSha256: proposal.beforeSha256, original: proposal.original, pose: proposal.pose,
      approach: proposal.approach, road: proposal.road, approachFill: proposal.approachFill });
    if (!pavedRoute) return refused('unverified-paved-route-permit');
    if (bytes(readBefore()) !== before) return refused('stale-prestige-before-image');
  }

  const prepared = prepareHillsideReceiver({ world, site, catalog, blueprint, canonicalId, pose: proposal.pose,
    ...((proposal.temperateTreeAt !== undefined || proposal.temperateTreeContacts !== undefined) && {
      temperateTreeAt: proposal.temperateTreeAt, temperateTreeContacts: proposal.temperateTreeContacts, treeBefore: before }),
    ...(proposal.forestTreeContacts !== undefined && {forestTreeContacts:proposal.forestTreeContacts,treeBefore:before}),
    ...(proposal.mountainTreeContacts!==undefined&&{mountainTreeContacts:proposal.mountainTreeContacts,treeBefore:before}),
    ...(proposal.snowTreeContacts!==undefined&&{snowTreeContacts:proposal.snowTreeContacts,treeBefore:before}),
    ...(proposal.caveBearingColumns!==undefined&&{caveBearingColumns:proposal.caveBearingColumns,caveBefore:before}),
    approach: proposal.approach, deferredRoad: proposal.road, reservedAt, prestige: true, pavedRoute, approachFill: proposal.approachFill,
    ...(reviewedHillFooting !== undefined && { reviewedHillFooting, hillFootingStorage: storage }),
    ...(composedHillJointRoad!==undefined&&{composedHillJointRoad,raisedBeforeSha256:proposal.beforeSha256}),
    ...(sharedYardEdge !== undefined && { sharedYardEdge }) });
  if (!prepared.ok) return { ...prepared, state: prepared.reason };

  const { candidate } = prepared;
  if (proposal.entrance !== undefined && bytes(proposal.entrance) !== bytes(candidate.plan.entrances[0]))
    return refused('different-prestige-entrance');
  const terrain = readHillsideTerrainPlan(candidate);
  const proposed = proposal.earthworks;
  if (proposed !== undefined && (bytes(proposed.cuts) !== bytes(terrain.cuts) ||
      bytes(proposed.foundation) !== bytes(terrain.foundation))) return refused('different-prestige-earthworks');

  const planBytes = bytes({ kind: prestigeProposalKind, scope, beforeSha256: proposal.beforeSha256,
    original: { canonicalId, sourceVersion }, pose: { origin: candidate.plan.origin, turns: candidate.plan.turns },
    approaches: candidate.approaches, volumeSha256: await sha(bytes(terrain.volume)),
    volumeCells: terrain.volume.length, cuts: terrain.cuts, foundation: terrain.foundation,
    ...(terrain.temperateTree && { temperateTree: terrain.temperateTree }),
    ...(terrain.forestTrees && {forestTrees:terrain.forestTrees}),
    ...(terrain.mountainTrees&&{mountainTrees:terrain.mountainTrees}),
    ...(terrain.snowTrees&&{snowTrees:terrain.snowTrees}),
    ...(terrain.caveBearing&&{caveBearing:terrain.caveBearing}),
    ...(terrain.cutCaveFills&&{cutCaveFills:terrain.cutCaveFills}),
    ...(terrain.caveFoundation&&{caveFoundation:terrain.caveFoundation}),
    road: proposal.road ?? null,
    ...(reviewedHillFooting !== undefined && { reviewedHillFootingStamp: reviewedHillFootingStamp(reviewedHillFooting) }),
    ...(prepared.sharedYardEdge && { sharedYardEdge: prepared.sharedYardEdge }),
    ...(proposal.approachFill !== undefined && { approachFill: candidate.approachFill }),
    ...(terrain.derivedApproachFill && { derivedApproachFill: terrain.derivedApproachFill }),
    ...(terrain.recessLanding && { recessLanding: terrain.recessLanding }) });
  if (expectedPlanBytes !== undefined && expectedPlanBytes !== planBytes)
    return refused('different-prestige-replay');
  const planSha256 = await sha(planBytes);
  const isCurrent = () => bytes(readBefore()) === before;
  if (!isCurrent()) return refused('stale-prestige-before-image');
  const nativeUpper = nativeUpperReview===undefined ? null :
    await bindNativeUpperReview(nativeUpperReview,{scope,original:{canonicalId,sourceVersion},
      pose:{origin:candidate.plan.origin,turns:candidate.plan.turns},beforeSha256:proposal.beforeSha256,
      contract:entry.placement,blueprint,planBytes,planSha256,isCurrent});
  if(nativeUpperReview!==undefined&&!nativeUpper)return refused('different-native-upper-review');
  if(!nativeUpperReview&&typeof inspectPriorRenderFailure==='function'&&isCurrent()){
    const known=await inspectPriorRenderFailure({scope,original:{canonicalId,sourceVersion},
      pose:{origin:candidate.plan.origin,turns:candidate.plan.turns},beforeSha256:proposal.beforeSha256,planSha256});
    if(!isCurrent())return refused('stale-prestige-before-image');
    if(known===true)return {...refused('prestige-stock-refusal'),reason:'Exact previously measured render refusal; identical sealed plan not replayed',historicalRenderRefusal:true};
  }
  try {
    const materializer = await prepareSettlementMaterializer({ world, catalog, buildHearthsDoorSuccessor,
      survey: { site, plots: [{ candidate }], isCurrent,nativeUpperGroup:nativeUpper?.group?nativeUpper:undefined, ownedFinalLimit(key){ return nativeUpper ? nativeUpper.tokenFor(key) : exactWispglassNativeFinalLimit({scope,plan:{...proposal.original,...proposal.pose},beforeSha256:proposal.beforeSha256,planSha256},key); } } });
    let result;
    if(exactSourceLocalPrestige!==undefined){
      if(nativeUpperReview||reviewedHillFooting||composedHillJointRoad||pavedRoutePermit||typeof exactSourceLocalPrestige.capture!=='function')return refused('unsupported-exact-source-local-prestige-mode');
      const token=issueExactSourceLocalPrestige({scope,site,subject:{canonicalId,sourceVersion},contractSha256:await sha(bytes(entry.placement)),profile:sourceLocalProfile(candidate.plan),plan:candidate.plan,proposal,terrain,road:hillsideDeferredRoad(candidate),beforeSha256:proposal.beforeSha256,planSha256,mode:exactSourceLocalPrestige},candidate);
      await exactSourceLocalPrestige.capture({authority:false,scope,original:{canonicalId,sourceVersion},proposal,planBytes,planSha256,terrain,candidate:{plan:candidate.plan,approaches:candidate.approaches},deferredRoad:{route:token.roadRoute,cells:token.roadCells},profile:{recipe:token.recipe,rows:token.rows},sourceAndBeforeAuthenticated:true});
      if(!isCurrent())return refused('stale-source-local-prestige-after-capture');
      result=await materializer.stageExactSourceLocalPrestigeForWorld(storage,{token,resolveManual14Source:s=>resolveOriginalManual14Construction(catalog,s)});
    }else result=materializer.stage(storage);
    if (!result.ok) return result;
    const placement = openVillagePlacementStage(result.record, scope).stage;
    const expectedBefore=exactSourceLocalPrestige===undefined?before:bytes(readVillagePlacementSave(storage,scope.seed,{includePack3:true,includeConstructionFence:true}));
    if(exactSourceLocalPrestige!==undefined&&(!placement?.before?.constructionFence||bytes(Object.fromEntries(Object.entries(placement.before).filter(([k])=>k!=='constructionFence')))!==before))return refused('different-exact-source-local-prestige-six-bank-before');
    if (!placement || bytes(placement.before) !== expectedBefore || !isCurrent() ||
        result.paving && !consecutiveVillageRoadStages(result.record, result.paving, scope))
      return refused('different-prestige-stage-chain');
    return Object.freeze({ ok: true, planBytes, planSha256, placement: result.record,
      ...(result.paving && { paving: result.paving }),
      ...(nativeUpper?.evidence() && {nativeUpperMeasurement:nativeUpper.evidence()}) });
  } catch (error) {
    if (!(error instanceof SettlementLayoutRefusal)) throw error;
    const measured=error.renderBudget;
    const renderFailure=measured&&isCurrent()&&nativeUpperReview===undefined&&error.sectionKey&&
      Number.isSafeInteger(measured.bytes)&&Number.isSafeInteger(measured.cap)&&measured.bytes>measured.cap?
      {scope,original:{canonicalId,sourceVersion},pose:{origin:candidate.plan.origin,turns:candidate.plan.turns},
        beforeSha256:proposal.beforeSha256,planSha256,sectionKey:error.sectionKey,...measured}:undefined;
    return { ...refused('prestige-stock-refusal'), ...describeSettlementLayoutRefusal(error), ...(renderFailure&&{renderFailure}), ...(nativeUpper?.evidence()&&{nativeUpperMeasurement:nativeUpper.evidence()}) };
  }
}
