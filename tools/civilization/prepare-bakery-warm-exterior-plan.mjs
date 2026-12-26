import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {villageBakeryForPlot} from '../../src/civilization/original-village-bakeries.mjs';
import {planSourceRelativeViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {validateBakeryWarmExteriorPlan,validateBakeryWarmExteriorSeats} from './bakery-warm-exterior-plan.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function prepareBakeryWarmExteriorPlan(sourceBytes,pairBytes,nativeBytes,manifestBytes){
 const blueprint=JSON.parse(sourceBytes),pair=JSON.parse(pairBytes),native=JSON.parse(nativeBytes),manifest=JSON.parse(manifestBytes),scope=villagePlacementStageScope(pair.placement);
 assert(manifest.assets['./']&&scope&&consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
 const stage=openVillagePlacementStage(pair.paving,scope).stage,[plot]=stage.plots,row=villageBakeryForPlot(plot);assert(stage.plots.length===1&&row?.occupation==='baker'&&plot.turns===0&&plot.sourceVersion===sha(sourceBytes)&&blueprint.id===plot.canonicalId);
 const accepted=native.results.find(n=>n.canonicalId===plot.canonicalId&&n.sourceVersion===plot.sourceVersion&&n.state==='native-placement')?.accepted;
 assert(native.saveUnchanged&&native.site.id===scope.site&&native.seed===scope.seed&&native.generator===scope.generator&&native.site.biome===row.biome&&native.site.classification==='village');
 assert.deepEqual([accepted?.origin,accepted?.turns,accepted?.stageSha256,accepted?.pavedStageSha256,accepted?.publicApproachCourse?.scope,accepted?.publicApproachCourse?.contractSha256],[plot.origin,plot.turns,sha(pair.placement),sha(pair.paving),scope,row.placementContractSha256]);
 const [x,y,z]=plot.origin,rows=blueprint.voxels.map(q=>({at:[x+q.x,y+q.y,z+q.z]})),span=Math.max(blueprint.extents.x,blueprint.extents.z),aspect=596/459;
 const identity={scope,plot,sourceVersion:plot.sourceVersion,pairSha256:sha(pairBytes),nativeReportSha256:sha(nativeBytes),manifestSha256:sha(manifestBytes)};
 return inspectSavedVillageStage(pair.paving,world=>{
  let chosen;if(span>32){const distances=[.18,.33,.44,.55].map(k=>Math.max(4,Math.round(span*k)));chosen=planSourceRelativeViews(world,rows,{aspect,distances,band:[-5,20],coverageMode:'complete-union',seatFilter:seat=>seat[1]>=y-3});}
  if(!chosen||chosen.uncovered.length)chosen=planSourceRelativeViews(world,rows,{aspect,distances:[4,8,12,18,26],band:[-10,22],coverageMode:'complete-union'});
  const plan={schema:'mythwrought.bakery-warm-exterior-plan.v1',...identity,aspect,...chosen};
  const checked=validateBakeryWarmExteriorPlan(plan,{...identity,blueprint});validateBakeryWarmExteriorSeats(world,checked);return plan;
 },{allowCompactPack1:true});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [s,p,n,m,out]=process.argv.slice(2);assert(out,'SOURCE PAIR NATIVE MANIFEST OUTPUT');const started=performance.now(),plan=await prepareBakeryWarmExteriorPlan(...[s,p,n,m].map(x=>readFileSync(x)));writeFileSync(out,JSON.stringify(plan,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({owners:plan.owners.length,views:plan.views.length,elapsedMs:performance.now()-started,uncovered:plan.uncovered}));}
