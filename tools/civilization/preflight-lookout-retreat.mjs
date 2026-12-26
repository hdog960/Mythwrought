// Early, stock native-only lookout retreat gate. Never claims functional job readiness.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {planLookoutRetreat} from './lookout-retreat.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function preflightLookoutRetreat(sourceBytes,pairBytes,nativeBytes,{sourceVersion,pairSha256,nativeSha256}){
 assert.equal(sha(sourceBytes),sourceVersion);assert.equal(sha(pairBytes),pairSha256);assert.equal(sha(nativeBytes),nativeSha256);
 const source=JSON.parse(sourceBytes),pair=JSON.parse(pairBytes),native=JSON.parse(nativeBytes),r=native.results.find(x=>x.canonicalId===source.id&&x.sourceVersion===sourceVersion);
 assert.equal(r?.state,'native-placement');const a=r.accepted,scope=villagePlacementStageScope(pair.paving);
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));assert.equal(sha(pair.placement),a.stageSha256);assert.equal(sha(pair.paving),a.pavedStageSha256);
 const plot=openVillagePlacementStage(pair.paving,scope).stage.plots.find(x=>x.canonicalId===source.id&&x.sourceVersion===sourceVersion);
 assert(plot);assert.deepEqual(plot.origin,a.origin);assert.equal(plot.turns,a.turns);
 const player=a.interiors.watchtowerLookout.playerCourse.map(({x,feet,z})=>[x+.5,feet,z+.5]);
 const start=performance.now();try{const plan=await inspectSavedVillageStage(pair.paving,w=>planLookoutRetreat(w,source,plot,player),{allowCompactPack1:true});return {pass:true,sourceVersion,pairSha256,nativeSha256,scope,plan,elapsedMs:performance.now()-start,authority:false};}
 catch(e){if(e.message==='No stable upper stair witness for the mounted route')return {pass:false,sourceVersion,pairSha256,nativeSha256,scope,reason:e.message,elapsedMs:performance.now()-start,authority:false};throw e;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [s,p,n,sv,ps,ns,out]=process.argv.slice(2);assert(out);const r=await preflightLookoutRetreat(readFileSync(s),readFileSync(p),readFileSync(n),{sourceVersion:sv,pairSha256:ps,nativeSha256:ns});writeFileSync(out,JSON.stringify(r,null,2),{flag:'wx'});console.log(JSON.stringify({pass:r.pass,elapsedMs:r.elapsedMs,reason:r.reason}));if(!r.pass)process.exitCode=2;}
