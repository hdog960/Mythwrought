import {VoxelWorld,BLOCK,meshChunk,chunkCoord,collides} from '../src/voxel.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {createPoweredPhysicalStatues} from '../src/age-of-integration/powered-physical-statues.mjs';
import {composeCanonicalAncientsEnergyPorts} from '../src/age-of-integration/canonical-ancients-energy.mjs';
import {describeGenerator} from '../src/resonance/generation24/index.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
import {effectiveShrines} from '../src/age-of-ancients/complete-catalog.mjs';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));},ok=a=>eq(!!a,true);
 const scope={worldId:'s72-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},worldKey='seed179-fixture',actorId='actor',ps={worldKey,actorId},codec=createContinuityCodec();
 const terrain=new VoxelWorld(179),terrainRevision=createMobSourceRevision(terrain),placements=new Map();
 let world,view,obs,rev=0,committedRevision=0,allow=true,removal=false,physical=true,policy=true,topology=true,writer=true,architecture=0;
 const originals=[['warrior',[40,13,40]],['warrior',[72,13,40]]];
 for(const [slug,origin] of originals){
  const plan=effectiveShrines.find(x=>x.slug===slug),identity=knownLifecycle.create(worldKey,slug,origin).identity,cell=plan.statue.map((v,i)=>v+origin[i]);
  // Explicit disposable authored architecture fixture via actual original VoxelWorld setters.
  // Not natural generation evidence and no production terrain mutation.
  for(const [x,y,z,id] of plan.cells){ok(terrain.set(x+origin[0],y+origin[1],z+origin[2],id));architecture++;}
  ok(terrain.set(...cell,BLOCK.AIR));ok(terrain.set(cell[0],cell[1]+1,cell[2],BLOCK.AIR));
  placements.set(identity,{identity,origin,cell,turn:0});
 }
 const ids=[...placements.keys()],a=placements.get(ids[0]),b=placements.get(ids[1]),asset=statueAssets.entries.find(x=>x.statueId==='ancients:statue:warrior');
 const codecState=codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps);
 const anchor=[a.origin[0]-5,a.origin[1]+1,a.origin[2]],wire=[anchor[0]+1,anchor[1],anchor[2]],deviceCell=[anchor[0]+2,anchor[1],anchor[2]];
 // Controlled topology witnesses are actual terrain markers, not production
 // device registration or an approved machine tier.
 for(const p of [anchor,wire,deviceCell])ok(terrain.set(...p,BLOCK.STONE));
 const saved=JSON.stringify(terrain.save()),descriptor=describeGenerator({id:'heat',model:'heat',seed:1,anchor}),fuelItemId='artifice:material:dry-twig';
 const initial={ancientsEncoded:codecState,inventory:{revision:0,stock:{[fuelItemId]:2},capacity:{[fuelItemId]:5}},resonanceGenerators:{heat:{descriptor,fuelItemId,nextTick:0}},resonanceCircuits:{circuit:{generator:'heat',nextTick:0,topologyRevision:'r1',devices:[{id:'shrine-device',demand:5,priority:0},{id:'remote',demand:3,priority:1}],stores:[]}},health:19};
 const readWindow=(q,raw)=>{const s=JSON.parse(raw),tick=s.resonanceGenerators.heat.nextTick;return {...scope,actorId,attemptId:q.attemptId,instanceKey:descriptor.instanceKey,startTick:tick,inventoryRevision:s.inventory.revision,fuelItemId,fuelUnitsPerItem:1,placementApproved:true,acquisitionApproved:true,mappingApproved:true,fuelBudget:s.inventory.stock[fuelItemId],observations:[{verified:true,observedTick:tick,inputs:{heatPresent:true,fuelUnits:2}}]};};
 const readTopology=(q,raw)=>{const r=JSON.parse(raw).resonanceCircuits.circuit;return {...scope,actorId,attemptId:q.attemptId,circuitId:'circuit',tick:r.nextTick,topologyRevision:r.topologyRevision,channels:[{id:'wire',x:wire[0],y:wire[1],z:wire[2],loaded:true}],endpoints:[{id:'heat',x:anchor[0],y:anchor[1],z:anchor[2],loaded:true},{id:'shrine-device',x:deviceCell[0],y:deviceCell[1],z:deviceCell[2],loaded:true},{id:'remote',x:anchor[0]+20,y:anchor[1],z:anchor[2],loaded:true}],devices:r.devices,stores:r.stores};};
 const markerProof=()=>[anchor,wire,deviceCell].every(p=>terrain.get(...p)===BLOCK.STONE);
 const physicalProof=f=>physical===true&&markerProof()&&f.identity===a.identity&&f.device.id==='shrine-device';
 const policyProof=f=>policy===true&&f.grant.delivered===5;
 const ports=()=>composeCanonicalAncientsEnergyPorts({ports:{base:{scope,initialState:JSON.stringify(initial),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:r=>!!JSON.parse(r).inventory},lease:()=>writer,verifyAllWriters:()=>writer,routes:[],health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}},network:{scope,actorId,circuitId:'circuit',descriptor,fuelItemId,readWindow,verifyWindow:()=>markerProof(),readTopology,verifyTopology:()=>topology===true&&markerProof()},ancients:{scope,actorId,worldKey,readObservation:()=>obs,verifyObservation:w=>allow===true&&placements.has(w.identity),verifyDelivery:()=>physical===true,verifyRemoval:()=>removal===true},verifyPhysicalDelivery:physicalProof,verifyCreatorPolicy:policyProof});
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=320;document.body.append(canvas);const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});ok(gl);gl.viewport(0,0,480,320);gl.enable(gl.DEPTH_TEST);gl.clearColor(.02,.04,.06,1);
 // Original meshChunk vertex bytes, same depth projection as main. Separate
 // simple terrain color shader in fixture, not the production material shader.
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0)in vec3 p;layout(location=1)in vec3 rgb;uniform vec3 eye;uniform float aspect;out vec3 c;void main(){vec3 d=p-eye;float z=-d.z;gl_Position=vec4(-d.x/(aspect*.726542528),d.y/.726542528,1.0015*z-.1501,z);c=rgb;}'),fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 c;out vec4 color;void main(){color=vec4(c,1.);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);ok(gl.getProgramParameter(program,gl.LINK_STATUS));gl.deleteShader(vs);gl.deleteShader(fs);
 const terrainMeshes=new Map();let vertices=0;
 for(const row of [a,b]){const cx=chunkCoord(row.cell[0]),cz=chunkCoord(row.cell[2]),data=meshChunk(terrain,cx,cz);ok(data instanceof Float32Array&&data.length%9===0);vertices+=data.length/9;const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(const [loc,offset] of [[0,0],[1,12]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}terrainMeshes.set(row.identity,{vao,buf,count:data.length/9});}gl.bindVertexArray(null);
 const makeView=()=>createPhysicalAncientStatues({world,terrain,terrainRevision,worldKey,actorId,gl,isCurrent:()=>writer,readPlacement:(id,snap)=>({...placements.get(id),scope:snap.scope,revision:snap.revision,terrainRevision:terrainRevision()}),verifyPlacement:()=>allow,verifyCommittedRevision:f=>f.revision===committedRevision,verifyPoweredDelivery:f=>physicalProof(f)&&policyProof(f)&&topology===true});
 function frame(row,draw=true){const eye=[row.cell[0]+.5,row.cell[1]+.65,row.cell[2]+2.5],camera={eye,forward:[0,0,-1],right:[-1,0,0],up:[0,1,0],aspect:480/320};gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform3fv(gl.getUniformLocation(program,'eye'),eye);gl.uniform1f(gl.getUniformLocation(program,'aspect'),camera.aspect);const m=terrainMeshes.get(row.identity);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count);const stats=draw?view.render(camera):null;eq(gl.getParameter(gl.CURRENT_PROGRAM)===program,true);gl.finish();eq(gl.getError(),gl.NO_ERROR);const pixels=new Uint8Array(480*320*4);gl.readPixels(0,0,480,320,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return {stats,pixels};}
 const diff=(x,y)=>{let count=0;for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2])count++;return count;};
 const snap=async()=>{const s=await world.transactions.snapshot();eq(s.ok,true);eq(s.revision,rev);return s;};
 async function action(kind,id,r,expected=true,extra={}){const attemptId='attempt-'+kind+'-'+rev,sourceRevision='terrain:'+terrainRevision();obs={...scope,...ps,kind,identity:id,attemptId,sourceRevision,shrineRevision:r,physicalVisit:true,naturalObservation:true,...extra};const q={actorId,source:'ancients:'+kind,attemptId,sourceRevision,expectedRevision:rev,evidence:JSON.stringify(obs)};const result=await world.transactions.commit(q);eq(result.ok,expected);if(expected){rev++;committedRevision=rev;}return {q,result};}
 const network=async tick=>{const q={actorId,source:'resonance:network:circuit',attemptId:'network-'+tick,sourceRevision:String(tick),expectedRevision:rev,evidence:''};const r=await world.transactions.commit(q);if(!r.ok)throw Error('network '+JSON.stringify(r));rev++;committedRevision=rev;const out=JSON.parse(r.receipt.outcome);return {q,r,out,delivery:{deliveryAuthorized:true,receiptRevision:r.receipt.revision,circuitId:'circuit',deviceId:'shrine-device',tick,topologyRevision:'r1'}};};
 const state=async()=>JSON.parse(JSON.parse((await snap()).raw).state);
 try{
 world=await open();eq((await world.transactions.initialize()).ok,true);await action('discover',a.identity,0);await action('discover',b.identity,0);view=makeView();eq(await view.refresh(ids),true);
 const dormantA=frame(a),dormantB=frame(b);eq(dormantA.stats.powered,0);eq(dormantB.stats.powered,0);
 const first=await network(0);eq(first.out.generated,7);eq(first.out.fuelConsumed,1);eq(first.out.grants,[{id:'shrine-device',delivered:5},{id:'remote',delivered:0}]);eq(first.out.deliveryAuthorized,false);
 eq(view.render({}).draws,0);eq(await view.refresh(ids),true);eq(diff(frame(a).pixels,dormantA.pixels),0);
 const extras={connected:true,powered:true,delivery:first.delivery},before=(await snap()).raw;
 physical=false;await action('connection',a.identity,1,false,extras);eq((await snap()).raw,before);physical=true;
 policy=false;await action('connection',a.identity,1,false,extras);eq((await snap()).raw,before);policy=true;
 const activated=await action('connection',a.identity,1,true,extras);eq(await view.refresh(ids),true);
 const awakeA=frame(a),awakeB=frame(b),lit=diff(awakeA.pixels,dormantA.pixels);ok(lit>0);eq(awakeA.stats.powered,1);eq(diff(awakeB.pixels,dormantB.pixels),0);
 physical={};eq(diff(frame(a).pixels,dormantA.pixels),0);physical=true;eq(diff(frame(a).pixels,awakeA.pixels),0);
 topology=false;eq(diff(frame(a).pixels,dormantA.pixels),0);topology=true;
 const committed=(await snap()).raw;view.close();await world.close();world=await open();view=makeView();eq((await snap()).raw,committed);eq((await world.transactions.recover(activated.q)).receipt,activated.result.receipt);eq(await view.refresh(ids),true);eq(diff(frame(a).pixels,awakeA.pixels),0);
 const second=await network(1);eq(second.out.generated,7);eq((await state()).inventory.stock[fuelItemId],0);
 eq(await view.refresh(ids),true);eq(frame(a).stats.powered,0);eq(diff(frame(a).pixels,dormantA.pixels),0);
 // Stale lifecycle power never lights a statue. Original lifecycle requires
 // explicit connection transition before a new current grant can light it.
 await action('connection',a.identity,2,true,{connected:false,powered:false});await action('connection',a.identity,3,false,extras);
 await action('connection',a.identity,3,true,{connected:true,powered:true,delivery:second.delivery});eq(await view.refresh(ids),true);eq(diff(frame(a).pixels,awakeA.pixels),0);
 const third=await network(2);eq(third.out.generated,0);eq(third.out.grants[0].delivered,0);eq(await view.refresh(ids),true);eq(diff(frame(a).pixels,dormantA.pixels),0);eq(frame(a).stats.powered,0);
 const final=await state();eq(final.health,19);eq(codec.decode(final.ancientsEncoded,ps).blessings.slots,[null,null]);eq(JSON.stringify(terrain.save()),saved);
 const stats=view.stats();ok(stats.highWater<=524288);ok(stats.cpu.highWater<=524288);view.close();eq(view.stats().bytes,0);
 return {assertions:n,actualWebGL2:true,litPixelDifference:lit,neighborPixelDifference:0,actualNetworkTicks:3,actualFuelDebits:2,actualFullGrants:2,staleGrantDormant:true,allocationOnlyDormant:true,actualRestart:true,physicalPolicyDenial:true,revision:rev,gpuHighWater:stats.highWater,cpuHighWater:stats.cpu.highWater,gpuBytesAfterClose:0};
 }finally{view?.close();await world?.close();for(const m of terrainMeshes.values()){gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.buf);}gl.deleteProgram(program);}
}
