import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deepPairedRecess} from '../../src/civilization/deep-paired-recess.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));

/** Deterministic authored adjacent floor path, not a native walk claim. */
export function deepPassiveInteriorPath(source){
 const aperture=deepPairedRecess(source);
 assert(aperture,'No stock deep paired aperture');
 const [x,y,z]=aperture.at,start=[x,y,z+1],walkable=new Set(source.walkable.map(p=>p.join()));
 const openings=source.portals.filter(p=>p.from!=='outside');
 assert(openings.length&&walkable.has(start.join())&&openings.every(p=>p.passable&&walkable.has(p.at.join())));
 const path=[start],pending=new Set(openings.map(p=>p.at.join()));
 while(pending.size){
  const queue=[path.at(-1)],prev=new Map([[queue[0].join(),null]]);
  let found;
  for(const point of queue){
   if(pending.has(point.join())){found=point;break;}
   for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
    const next=[point[0]+dx,y,point[2]+dz],key=next.join();
    if(walkable.has(key)&&!prev.has(key)){queue.push(next);prev.set(key,point);}
   }
  }
  assert(found,'No grounded authored route covers the remaining internal portals');
  const leg=[];
  for(let p=found;prev.get(p.join());p=prev.get(p.join()))leg.unshift(p);
  for(const p of leg)pending.delete(p.join());
  pending.delete(found.join());path.push(...leg);
 }
 assert(path.length>1&&path.length<=walkable.size*openings.length);
 return {path,openings};
}

/** Reopens only the exact sealed pair already matched by the installed cold report. */
export async function observeDeepPassiveInterior({source,pairBytes,reportBytes}){
 const pair=JSON.parse(pairBytes),report=JSON.parse(reportBytes),{scope,paving,placement}=pair,plan=JSON.parse(pair.planBytes);
 assert.deepEqual([report.pairPin,report.expected,report.scope],[sha(pairBytes),[sha(placement),sha(paving)],scope]);
 assert(report.ok&&report.originClosed==='ECONNREFUSED'&&report.settingsSave==='World edits verified and saved');
 assert.deepEqual(report.saved,report.cold);
 assert.deepEqual(plan.original,{canonicalId:source.id,sourceVersion:hash(source)});assert.equal(plan.pose.turns,0);
 const staged=openVillagePlacementStage(paving,scope).stage.staged;
 const banks=Object.fromEntries(Object.entries(staged).map(([k,v])=>[k,hash(v)]));
 assert.deepEqual(report.cold.banks,banks);
 const {path,openings}=deepPassiveInteriorPath(source),at=p=>p.map((v,i)=>v+plan.pose.origin[i]);
 const cells=path.map(at).map(([x,feet,z])=>({x,feet,z}));
 const {forward,reverse}=await inspectSavedVillageStage(paving,world=>({
   forward:traverseRetainedDescent(world,cells),reverse:traverseRetainedDescent(world,cells.toReversed())
 }));
 assert(forward.ok&&reverse.ok,'Stock grounded interior walk failed at '+JSON.stringify({forward,reverse}));
 return {kind:'mythwrought.supplemental-stock-native-interior.v1',sourceVersion:plan.original.sourceVersion,scope,pose:plan.pose,
  pairSha256:report.pairPin,browserSha256:sha(reportBytes),stages:report.expected,banks,openings:openings.map(p=>({...p,worldAt:at(p.at)})),
  cells,forward,reverse,ok:true,authority:'read-only-no-browser'};
}
