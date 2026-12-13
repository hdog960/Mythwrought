import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {walkResidentRoute} from './resident-route-traversal.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
const tick=performance.now();
const [fixture,output]=process.argv.slice(2);
assert.ok(fixture&&output,'Pass the original lumberyard draft and a fresh circulation report path');
const bytes=readFileSync(fixture);
const report=JSON.parse(fixture.endsWith('.gz')?gunzipSync(bytes):bytes);
const {scope,origin}=report.found;
const {fullRoute,extensionRecord,extensionSha256}=report.compound;
const actualSha=createHash('sha256').update(extensionRecord).digest('hex');
if(actualSha!==extensionSha256)throw Error('Unexpected compound bytes');
const {stage}=openVillagePlacementStage(extensionRecord,scope);
const storage=storageForVillageImage(scope.seed,stage.staged);
const {world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));
if(source!=='primary')throw Error('Wrong save source');
mountSettlementConstruction(world,storage,{allowCompactPack1:true});
const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true});
const {species}=ELDERWOOD_WORKERS.find(worker=>worker.id==='aw:seed-trader');
const roadWalker={...species,movement:{...species.movement,stepHeight:1.01}};
const [ox,oy,oz]=origin;
const step=(worldRoute)=>traverseRetainedDescent(world, worldRoute.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5})));
const label=([x,,z])=>[x,z].join(',');
const stance=(x,z)=>[oy+2,oy+1.5,oy+2.5,oy+3,oy+1].map(y=>[x,y,z]).find(p=>query.grounded(p,species.body)&&step([p]).ok);
const exact=(x,z)=>stance(ox+x+.5,oz+z+.5);
const runs=[];
for(const [name,startAt,targetAt] of [['shade',[12,10],[8,11]],['freight',[12,21],[18,18]]]){
  const source=exact(...startAt),target=exact(...targetAt);
  if(!source||!target){runs.push({name,source,target,reason:'AUTHORED_NODE_UNSUPPORTED'});continue;}
  const entryIndex=fullRoute.findIndex(p=>label(p)===label(source));
  if(entryIndex<0)throw Error('Missing native route origin '+name);
  const queue=[[source]], seen=new Set([label(source)]), refused={};
  let segment;
  while(queue.length&&!segment) {
    const path=queue.shift(),from=path.at(-1);
    if(label(from)===label(target)){segment=path;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=from[0]+dx,z=from[2]+dz,key=[x,z].join(',');
      if(seen.has(key)||x<ox+1||x>=ox+25||z<oz+1||z>oz+21.5)continue;
      if(Math.abs(x-target[0])+Math.abs(z-target[2])>16)continue;
      const to=stance(x,z);
      if(!to){refused.stance=(refused.stance??0)+1;continue;}
      if(!step([from,to]).ok||!step([to,from]).ok){refused.edge=(refused.edge??0)+1;continue;}
      seen.add(key);queue.push([...path,to]);
    }
  }
  if(!segment){runs.push({name,source,target,reason:'NO_LOCAL_BIDIRECTIONAL_PATH',visited:seen.size,refused});continue;}
  const route=[...fullRoute.slice(0,entryIndex+1),...segment.slice(1)];
  const citizen=(running,s=species)=>[walkResidentRoute(query,running,scope.seed,s),walkResidentRoute(query,running.toReversed(),scope.seed,s)];
  runs.push({name,source,target,segment,pavedStart:route[0],waypoints:route.length,visited:seen.size,refused,
    segmentPlayer:[step(segment),step(segment.toReversed())],segmentCitizen:citizen(segment),
    fullPlayer:[step(route),step(route.toReversed())],fullCitizen:citizen(route),fullRoadCitizen:citizen(route,roadWalker)
  });
}
assert.deepEqual(runs.map(({name})=>name),['shade','freight']);
for(const job of runs){
  assert.ok(job.fullPlayer?.every(result=>result.ok)&&job.segmentCitizen?.every(result=>result.ok));
  assert.ok(job.fullCitizen.every(result=>!result.ok)&&job.fullRoadCitizen.every(result=>result.ok));
}
const evidence={source,scope,origin,extensionSha256:actualSha,
  actorProfile:{id:species.id,body:species.body,stepHeight:species.movement.stepHeight,streetCheckStepHeight:roadWalker.movement.stepHeight},
  runs,elapsedMs:Math.round(performance.now()-tick)};
writeFileSync(output,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({source,scope,runs:runs.map(({name,waypoints})=>({name,waypoints})),elapsedMs:evidence.elapsedMs}));
