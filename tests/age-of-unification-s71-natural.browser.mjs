import {VoxelWorld,BLOCK,meshChunk,chunkCoord,collides} from '../src/voxel.mjs';
import {createNaturalShrineReview,surfaceCandidateGeometry} from '../src/age-of-integration/natural-shrine-review.mjs';
import {loadExploration,mapStorageKey} from '../src/exploration-map.mjs';
import {createOrientedPhysicalStatues} from '../src/age-of-integration/oriented-physical-statues.mjs';
import {createCanonicalAncientsRoutes} from '../src/age-of-integration/canonical-ancients-routes.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
import {effectiveShrines} from '../src/age-of-ancients/complete-catalog.mjs';
import {worldGeometry} from '../src/age-of-ancients/released-shape-geometry.mjs';
import {raycastShapes} from '../src/voxel-shape-interactions.mjs';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));},ok=a=>eq(!!a,true);
 const scope={worldId:'s71-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},worldKey='seed179-fixture',actorId='actor',ps={worldKey,actorId},codec=createContinuityCodec();
 const base=new VoxelWorld(179),placements=new Map();let terrain,terrainRevision,review;
 let world,view,obs,rev=0,committedRevision=0,allow=true,removal=false,writer=true,architecture=0;
 const key=mapStorageKey(base.seed);if(localStorage.getItem(key)!==null)throw Error('Fixture map not empty');
 const raw=JSON.stringify({version:1,seed:179,cellSize:4,cells:[]});localStorage.setItem(key,raw);
 let permit=true,history=true,attempts=0,eligible=0,refused=0,sourceReads=0;
 const saved=JSON.stringify(base.save()),requests=[];
 const options=qs=>({world:base,worldKey,scope,storage:localStorage,requests:qs,isCurrent:()=>writer,verifyExploration:f=>history===true?f.raw===raw:history,verifyProtectedClearance:()=>permit});
 try{
 for(const [i,slug] of ['warrior','scholar'].entries()){
  let found=null;
  // Bounded review grid, not an approved spawn rate or occurrence policy.
  for(let k=0;k<32768&&!found;k++){
   const q={slug,x:512+(k%256)*32,z:512+Math.floor(k/256)*32+i*8192,turn:i+1};attempts++;
   if(!surfaceCandidateGeometry(base.seed,q))continue;eligible++;
   const candidate=createNaturalShrineReview(options([q]));
   if(!candidate.ok){refused++;continue;}found=q;sourceReads+=candidate.stats().sourceReads;candidate.close();
  }
  if(!found)throw Error('no source site '+slug+' '+JSON.stringify({attempts,eligible,refused}));requests.push(found);
 }
 const first=surfaceCandidateGeometry(base.seed,requests[0]),p=first.cell;
 permit={};eq(createNaturalShrineReview(options(requests)).reason,'protected-clearance');permit=true;
 history={};eq(createNaturalShrineReview(options(requests)).reason,'exploration-authority');history=true;
 eq(createNaturalShrineReview(options([requests[0],requests[0]])).reason,'site-overlap');
 const map=loadExploration(localStorage,179);ok(map.admitCell(Math.floor(p[0]/4),Math.floor(p[2]/4)));ok(map.flush());
 // Acknowledge the actual visited history only for this denial probe.
 const seen=localStorage.getItem(key);const explored=createNaturalShrineReview({...options(requests),verifyExploration:f=>f.raw===seen});eq(explored.reason,'explored-region');localStorage.setItem(key,raw);
 ok(base.set(...p,BLOCK.STONE));eq(createNaturalShrineReview(options(requests)).reason,'edited-region');ok(base.set(...p,BLOCK.AIR));eq(JSON.stringify(base.save()),saved);
 review=createNaturalShrineReview(options(requests));if(!review.ok)throw Error('review '+review.reason);terrain=review.terrain;terrainRevision=review.terrainRevision;
 const rows=review.placements.map(r=>{placements.set(r.identity,r);const plan=effectiveShrines.find(p=>p.slug===knownLifecycle.parseIdentity(r.identity).slug);return {...r,plan,asset:statueAssets.entries.find(a=>a.statueId===plan.statueId)};}),ids=rows.map(r=>r.identity);
 const secondReview=createNaturalShrineReview(options(requests));eq(secondReview.ok,true);eq(secondReview.placements,review.placements);eq(secondReview.stats(),review.stats());secondReview.close();
 let authoredCells=0;
 for(const row of rows)for(const [x,y,z,id] of row.plan.cells){let a=x,b=z;for(let i=0;i<row.turn;i++)[a,b]=[-b-1,a];const pos=[row.origin[0]+a,row.origin[1]+y,row.origin[2]+b];eq(base.get(...pos),BLOCK.AIR);eq(terrain.get(...pos),id);authoredCells++;}
 eq(authoredCells,review.stats().cells);eq(JSON.stringify(base.save()),saved);
 const codecState=codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps);
 const ports=()=>{const owner=createCanonicalAncientsRoutes({scope,worldKey,actorId,readObservation:()=>obs,verifyObservation:w=>review.isCurrent()&&placements.has(w.identity),verifyDelivery:()=>false,verifyRemoval:()=>false});
 return {base:{scope,initialState:JSON.stringify({ancientsEncoded:codecState,inventory:{stock:{clay:3}},health:19}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:owner.validate},lease:()=>writer,verifyAllWriters:()=>writer,routes:owner.routes,health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};};
 world=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await world.transactions.initialize()).ok,true);
 // Candidate review is not discovery or natural admission into a saved world.
 // No artificial discover transactions for unvisited sites.
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});ok(gl);gl.viewport(0,0,192,192);gl.clearColor(.02,.04,.06,1);
 view=createOrientedPhysicalStatues({world,terrain,terrainRevision,worldKey,actorId,gl,isCurrent:review.isCurrent,readPlacement:review.readPlacement,verifyPlacement:()=>review.isCurrent(),verifyCommittedRevision:f=>f.revision===0});
 eq(await view.refresh(ids),true);const mounted=view.stats();eq(mounted.instances,2);eq(mounted.cpu.pinned,0);ok(mounted.cpu.highWater<=524288);ok(mounted.highWater<=524288);
 let pixels=0,vertices=0;
 for(const row of rows){
  const count=meshChunk(terrain,chunkCoord(row.cell[0]),chunkCoord(row.cell[2]));ok(count instanceof Float32Array&&count.length>0);vertices+=count.length/9;
  const eye=[row.cell[0]+.5,row.cell[1]+2.8,row.cell[2]+.5],camera={eye,forward:[0,-1,0],right:[1,0,0],up:[0,0,-1],aspect:1};
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);eq(view.render(camera).draws,2);gl.finish();eq(gl.getError(),gl.NO_ERROR);
  const px=new Uint8Array(192*192*4);gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,px);let visible=0;for(let i=0;i<px.length;i+=4)if(px[i]!==5||px[i+1]!==10||px[i+2]!==15)visible++;ok(visible>10);pixels+=visible;
  const ray=view.target(eye,[0,-1,0]);eq(ray.hit?.identity,row.identity);eq(view.body(row.cell[0]+.5,row.cell[1]+.01,row.cell[2]+.5).statue,true);
 }
 eq(JSON.stringify(base.save()),saved);eq(localStorage.getItem(key),raw);eq((await world.transactions.snapshot()).revision,0);
 permit=false;eq(view.target([p[0]+.5,p[1]+2,p[2]+.5],[0,-1,0]).ok,false);eq(view.stats().bytes,0);eq(view.stats().closed,true);permit=true;
 return {assertions:n,reviewGridAttempts:attempts,flatCandidates:eligible,sourceRefusals:refused,actualNaturalSites:rows.length,siteRequests:requests,origins:rows.map(r=>r.origin),sourceReads:review.stats().sourceReads,authoredOverlayCells:authoredCells,actualTerrainVertices:vertices,simultaneousInstances:2,visiblePixels:pixels,cpuHighWater:mounted.cpu.highWater,gpuHighWater:mounted.highWater,exploredDenied:true,editedDenied:true,protectedDenied:true,byteIdenticalSave:true,revision:0,disposedGpuBytes:view.stats().bytes};
 }finally{view?.close();review?.close();await world?.close();localStorage.removeItem(key);}
}
