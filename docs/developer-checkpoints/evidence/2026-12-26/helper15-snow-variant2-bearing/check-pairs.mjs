// Offline readback only. Use original signed stage text and exact Builder sources.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,authenticatePinnedBlueprint} from './tools/civilization/pinned-builder-sources.mjs';
import {originalModulePlacement} from './tools/civilization/original-module-placement.mjs';
import {inspectSavedVillageStage} from './tools/civilization/village-plot-replay.mjs';
import {inspectPlacedWatchtowerLookout} from './src/civilization/original-watchtower-lookout.mjs';
import {resolveOriginalManual14Construction} from './src/civilization/manual14-expanded-world.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope} from './src/civilization/placement-stage.mjs';
import {BLOCK} from './src/voxel.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const root=process.argv[2], f=await openPinnedBuilderSources(process.env.BUILDER);
const {createPlacementContract}=await import(pathToFileURL(resolve(process.env.BUILDER,'src/building-pool/unified/placement.mjs')));
for(const [size,moon,bearing] of [['small',947,50],['medium',1883,71]]){
 const start=performance.now();
 const path=resolve(root,size,'report.json'),r=JSON.parse(readFileSync(path));
 const [{canonicalId:id,sourceVersion:version,state,accepted:a}]=r.results;
 assert.equal(id,'r3:watchtower:snow:'+size+':2');
 assert.deepEqual([r.saveUnchanged,r.productionQualified,state,r.builderHead,r.builderTree],[true,false,'native-placement',f.builderHead,f.builderTree]);
 const raw=readFileSync(path+'.'+id.replaceAll(':','-')+'.module.json'),pair=JSON.parse(raw);
 const scope=villagePlacementStageScope(pair.placement);
 assert.equal(scope.site,r.site.id);
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
 const b=await f.inherited.inspectBlueprint(id,version);
 assert.equal(authenticatePinnedBlueprint(b,f.sources.get(id)),version);
 const placement=createPlacementContract(originalModulePlacement(b,version,'snow'));
 const catalog={get:key=>key===id?{canonicalId:id,sourceVersion:version,placement,settlements:['town']}:null,
  loadBlueprint:(key,p)=>key===id&&p.version===version&&p.settlement==='town'?b:null};
 const tiles=b.modules.flatMap(m=>m.cells.filter(c=>c[3]==='pack5:081'));
 assert.equal(tiles.length,moon);
 const [ox,oy,oz]=a.origin,at=([x,y,z])=>[x+ox,y+oy,z+oz];
 const w=a.publicApproachCourse.winner;
 assert(w.forward.ok&&w.reverse.ok);
 assert.deepEqual(a.mountedEntrances,placement.entrances.map(e=>({...e,at:at(e.at)})));
 const checks=[];
 for(const [kind,pin] of [['placement',a.stageSha256],['paving',a.pavedStageSha256]]){
  const record=pair[kind]; assert.equal(hash(record),pin);
  const {stage}=openVillagePlacementStage(record,scope),[plot]=stage.plots;
  assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[id,version,a.origin,0]);
  checks.push(await inspectSavedVillageStage(record,world=>{
   const l=world.pack5Layer;
   assert.equal(l.snapshot().entries.length,tiles.length);
   for(const c of tiles)assert.deepEqual(l.cell(at(c)),{anchor:at(c),symbolicId:c[3],rotation:0,variant:'moonwoven-glaze-sandstone-backed'});
   let supported=0;
   for(const [x,z] of placement.foundations){
     assert.equal(world.get(ox+x,oy,oz+z),BLOCK.STONE);
     if(world.get(ox+x,oy-1,oz+z)!==BLOCK.AIR)supported++;
   }
   assert.equal(supported,placement.foundations.length);
   const walls=b.modules.flatMap(m=>m.cells.filter(c=>c[3]==='pack1:002'&&l.towerBearing(at(c))));
   assert.equal(walls.length,bearing*(size==='small'?9:14));
   const {course}=inspectPlacedWatchtowerLookout(world,b,plot);
   assert.deepEqual(course,a.interiors.watchtowerLookout.course);
   return {kind,pin,stoneContacts:supported,moonwoven:tiles.length,wallCells:walls.length,workerCourse:course.length};
  },{allowCompactPack1:true,resolveManual14Source:s=>resolveOriginalManual14Construction(catalog,s)}));
 }
 console.log(JSON.stringify({id,version,scope,origin:a.origin,opening:a.mountedEntrances,pair:hash(raw),
   positions:a.interiors.courses[0].positions,approach:[w.forward,w.reverse],road:a.institutionRoad.course.length,checks,
   elapsedMs:Math.round(performance.now()-start)}));
}
