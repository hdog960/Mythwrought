// Read-only prediction for the two retained A sites. A target, seat or receipt
// from the new joint world must never be used to fill either historical view.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope}
  from '../../src/civilization/placement-stage.mjs';
import {sourceOwnerKeys,stockCamera} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {checkForgePlan} from './forest-pair-forge.mjs';
import {assertFreshMaterialComposition,materialBalancedShellPlan,recheckMaterialShellFraming}
  from './material-strict-broad-candidate-DOT.mjs';
import {digest} from './prestige-owner-claims.mjs';
import {verifyBroadForgeDispatch} from './require-broad-forge-preflight.mjs';
import {forestRows} from './shop-cohort-native.mjs';
import {validateShopWarmExteriorPlan,validateShopWarmExteriorSeats} from './shop-warm-exterior-plan.mjs';
import {projectSourceEnvelopeBounds,requireFullSourceEnvelope} from './source-composition-screen.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';

// Raw native report and pair SHA-256s, followed by the original compressed
// service asset pin and the installed manifest from the same closed profile.
export const visualManifest='2b5a85f0caabfac8a79e70394f3c21e010dc84084115d2aefaa0ed4211fdbf9b';
const retained=[
  ['382a1e7c311752dfd4d62e734c658bd6c62370d13f39f371fb5fac5df2ef549e',
   'fd4c8ceecd523282011a905164a830a5c6c57f952e585ba64ae2839d21e4f4d6',
   '1c1455873cf791955334312f42f2bab7afc679829106a4513df8593e9220c095',
   '9380630791ec9fd95418637208cf9641db54763a939a7135345918824c49dad5'],
  ['2a7bc50f0dbe56c5924fd7ffb4ad2b80ea777ee2a34fa1d0a17165bbcb84f44a',
   'ae8a007f98b5c95ba121e230fce4569619985b86e9c2881352a184a4e64a06e0',
   'bb68f7d48d21ea1767f411668136d63b52d1964ea1a36f53454618c5c66772a3',
   '35b170fb60d8b8d0f5eac6a7e1ea0b818d29a02794ff6ba2162357b9a7561ca6'],
];
const aspect=596/459,same=assert.deepStrictEqual;

// Also usable against each actual captured camera. Never inherit a predicted
// envelope when checking an installed frame.
export function forestAEnvelope(rows,camera){
  assert.equal(camera.aspect,aspect,'Changed Forest A aspect');
  const compositionEnvelope=projectSourceEnvelopeBounds(rows,camera);
  requireFullSourceEnvelope({compositionEnvelope});
  return compositionEnvelope;
}

export async function planForestA({nativeBytes,pairBytes,sourceBytes,manifestBytes},visualBytes){
  const sourceVersion=digest(sourceBytes),i=forestRows.findIndex(r=>r.sourceVersion===sourceVersion);
  assert(i>=0,'Expected exact registered Forest A source');
  const forge=i===0,row=forestRows[i],asset='./assets/civilization/ordinary-desert-production/services/'+sourceVersion+'.json.gz';
  const nativeReportSha256=digest(nativeBytes),pairSha256=digest(pairBytes),manifest=JSON.parse(manifestBytes);
  assert.match(manifest.assets['./'],/^[a-f0-9]{64}$/);
  same([nativeReportSha256,pairSha256,manifest.assets[asset],digest(manifestBytes)],retained[i],'Different Forest A native, pair or source archive');
  if(visualBytes!==undefined){
    assert.equal(digest(visualBytes),visualManifest,'Different visual build');
    assert.equal(JSON.parse(visualBytes).assets[asset],retained[i][2],'Different compressed source');
    manifestBytes=visualBytes;
  }
  const blueprint=JSON.parse(sourceBytes),native=JSON.parse(nativeBytes),pair=JSON.parse(pairBytes);
  assert.equal(blueprint.id,row.producerId??row.canonicalId);
  const scope=villagePlacementStageScope(pair.placement);
  assert(scope&&consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const {plots}=openVillagePlacementStage(pair.paving,scope).stage,[plot]=plots;
  same([plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,row.canonicalId,sourceVersion,0]);
  const [result]=native.results,a=result.accepted,approach=a.publicApproachCourse;
  const expected=[digest(pair.placement),digest(pair.paving)];
  same([native.site.id,native.seed,native.generator,native.site.classification,native.site.biome,native.saveUnchanged,
    native.productionQualified,native.results.length,result.canonicalId,result.sourceVersion,result.state,a.origin,a.turns,
    a.stageSha256,a.pavedStageSha256,approach.scope,approach.plot,approach.contractSha256],
    [scope.site,scope.seed,scope.generator,'village',row.biome,true,false,1,row.canonicalId,sourceVersion,'native-placement',
      plot.origin,0,...expected,scope,plot,row.placementContractSha256??row.placementSha256]);
  assert(approach.winner.forward.ok&&approach.winner.reverse.ok);
  const identity={scope,plot,sourceVersion,sourcePayloadSha256:sourceVersion,pairSha256,nativeReportSha256,manifestSha256:digest(manifestBytes)};
  const local=forge?originalModuleStaticPlacements(blueprint,sourceVersion):blueprint.voxels.map(({x,y,z})=>({at:[x,y,z]}));
  const rows=local.map(({at})=>({at:at.map((n,i)=>n+plot.origin[i])})),owners=sourceOwnerKeys(rows);
  return inspectSavedVillageStage(pair.paving,world=>{
    const cached=forge?null:readFileSync(new URL('./forest-a-butcher-strict-plan-1167.json',import.meta.url));
    if(cached)assert.equal(digest(cached),'4cd6401cab06e256f79f7630aef8aaf432916831d470617600cf61018ef65c51','Exact preflight plan bytes changed');
    const balanced=forge?materialBalancedShellPlan(world,rows,{plot,aspect}):JSON.parse(cached);
    assertFreshMaterialComposition(balanced);
    const views=balanced.views.filter(v=>!v.kind&&!v.ineligible.length&&v.countable.length===owners.length&&v.visible.length===owners.length);
    assert.equal(views.length,2,'Two strict complementary whole-source Forest A poses required');
    const [view]=views;
    for(const view of views){same([...view.visible].sort(),owners);same([...view.countable].sort(),owners);same(view.compositionEnvelope,forestAEnvelope(rows,stockCamera(view.seat,view.target,aspect).camera));}
    same([...view.visible].sort(),owners);
    same([...view.countable].sort(),owners);
    same(view.compositionEnvelope,forestAEnvelope(rows,stockCamera(view.seat,view.target,aspect).camera));
    const schema=forge?'mythwrought.forge-warm-exterior-plan.v1':'mythwrought.shop-warm-exterior-plan.v1';
    const plan={schema,...identity,aspect,coverageMode:'strict',owners,views,uncovered:[]};
    recheckMaterialShellFraming(world,rows,{...plan,compositionPolicy:balanced.compositionPolicy,
      complementaryShellFraming:views.map(view=>({label:view.label,sight:view.sight}))});
    const checked=forge?checkForgePlan(plan,identity,rows,row.extents):validateShopWarmExteriorPlan(plan,{...identity,blueprint});
    validateShopWarmExteriorSeats(world,checked);
    if(!forge)return checked;
    const broad={installed:false,ready:true,scope,plot,expected,manifestSha256:identity.manifestSha256,regions:owners.length,
      alternatives:{owners},balanced,cameraCohorts:[[view]]};
    const preflightBytes=Buffer.from(JSON.stringify(broad)),preflightSha256=digest(preflightBytes);
    const dispatch=verifyBroadForgeDispatch({preflightBytes,expectedPreflightSha256:preflightSha256,
      expectedManifestSha256:identity.manifestSha256,nativeBytes,pairBytes,manifestBytes,sourceBytes});
    same([dispatch.ownerKeys,dispatch.compositionEnvelope],[owners,view.compositionEnvelope]);
    return {...checked,broad,preflightSha256};
  },{allowCompactPack1:true});
}
