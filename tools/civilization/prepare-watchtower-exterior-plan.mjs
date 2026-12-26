// Prepare the exact exterior owner-union camera plan before any installed browser is launched.
// Source/placement seals and every renderer owner remain mandatory; this never grants admission.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {planSourceRelativeViews,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function validateExteriorPlan(plan,plot,source,rows){
  assert.deepEqual(plan.owners,sourceOwnerKeys(rows));assert.equal(plan.uncovered.length,0);assert(plan.views.length>0&&plan.views.length<=6);const [x,,z]=plot.origin,{width,depth}=source.envelope;for(const v of plan.views){const [a,,b]=v.seat;assert(a<x||a>=x+width||b<z||b>=z+depth,'Exterior camera inside original occupied envelope');}
  const included=new Set(plan.views.flatMap(v=>v.countable));assert(plan.owners.every(k=>included.has(k)),'Exterior plan misses a renderer owner');return plan;
}
// The actual mobile game scene is narrower than the full viewport. This profile is
// measured from the installed witness (596x459), not an assumption of viewport aspect.
// More distant views are an explicit first-pass only for footprints spanning >2 owner
// columns: preserve the exact close proof whenever wide framing cannot cover all owners.
export function exteriorSearchProfiles(source,plot){
  const {width,depth}=source.envelope,span=Math.max(width,depth),wide=span>32;
  assert(Number.isFinite(width)&&Number.isFinite(depth)&&width>0&&depth>0,'Invalid source dimensions');
  const close={strategy:'stock-owner-union',aspect:932/520,distances:[4,8,12,18,26],band:[-10,22],coverageMode:'complete-union'};
  if(!wide)return [close];
  const base=plot.origin[1],distances=[.18,.33,.44,.55].map(x=>Math.max(4,Math.round(span*x)));
  return [{strategy:'wide-source-first',aspect:596/459,distances:[...new Set(distances)],bearings:16,band:[-3,20],coverageMode:'complete-union',requireSourceSight:true,seatFilter:seat=>seat[1]>=base-1},close];
}
export function selectExteriorPlan(world,plot,source,rows,search=planSourceRelativeViews){
  const profiles=exteriorSearchProfiles(source,plot);
  for(const {strategy,...options} of profiles){
    const plan=search(world,rows,options);
    // A wide result is a framing preference, never an evidence or coverage waiver.
    // Refuse malformed/outside-envelope plans. An incomplete wide plan may instead
    // fall back to the unchanged trusted stock search; no cells or owners are dropped.
    if(strategy==='wide-source-first'&&plan.uncovered?.length)continue;
    return {...validateExteriorPlan(plan,plot,source,rows),framingStrategy:strategy};
  }
  throw Error('No complete source owner union');
}
export async function prepareWatchtowerExteriorPlan(sourceBytes,pairBytes,{sourceVersion,pairSha256}){
  assert.equal(sha(sourceBytes),sourceVersion);assert.equal(sha(pairBytes),pairSha256);const source=JSON.parse(sourceBytes),pair=JSON.parse(pairBytes),scope=villagePlacementStageScope(pair.paving);assert(source.type==='watchtower');assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const {stage}=openVillagePlacementStage(pair.paving,scope);assert.equal(stage.plots.length,1);const plot=stage.plots[0];assert.equal(plot.canonicalId,source.id);assert.equal(plot.sourceVersion,sourceVersion);assert.equal(plot.turns,0);const [x,y,z]=plot.origin,rows=source.modules.flatMap(m=>m.cells.map(([a,b,c])=>({at:[x+a,y+b,z+c]})));const plan=await inspectSavedVillageStage(pair.paving,w=>selectExteriorPlan(w,plot,source,rows),{allowCompactPack1:true});return {...validateExteriorPlan(plan,plot,source,rows),sourceVersion,pairSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [source,pair,sv,pin,out]=process.argv.slice(2);assert(out,'SOURCE PAIR SOURCE_SHA256 PAIR_SHA256 OUTPUT');const start=performance.now(),plan=await prepareWatchtowerExteriorPlan(readFileSync(source),readFileSync(pair),{sourceVersion:sv,pairSha256:pin});writeFileSync(out,JSON.stringify(plan,null,2),{flag:'wx'});console.log(JSON.stringify({elapsedMs:Math.round(performance.now()-start),owners:plan.owners.length,views:plan.views.length,uncovered:plan.uncovered}));}
