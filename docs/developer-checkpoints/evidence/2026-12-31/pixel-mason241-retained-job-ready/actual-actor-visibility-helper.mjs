import assert from 'node:assert/strict';import{raycast}from'../../src/voxel.mjs';
const eq=assert.deepEqual,vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
export function projectMaterialActorEnvelope(camera,position,body){
 assert(vec(position)&&body?.radius===.29&&body?.height===1.68,'Exact stock workplace biped body required');
 // Stock mesh max .27/.19, shader adds up to .10 x and .12 z, rotate
 // to conservative .49 horizontal envelope; .032 animated vertical margin.
 assert(camera&&['eye','forward','right','up'].every(k=>vec(camera[k]))&&Number.isFinite(camera.aspect)&&camera.aspect>0&&Number.isFinite(camera.tan)&&camera.tan>0);
 const points=[];for(const dx of[-.49,.49])for(const dz of[-.49,.49])for(const dy of[-.02,1.72]){const p=[position[0]+dx,position[1]+dy,position[2]+dz],d=p.map((v,i)=>v-camera.eye[i]),depth=dot(d,camera.forward);assert(depth>.16,'Actor intersects near camera plane');points.push([dot(d,camera.right)/(depth*camera.tan*camera.aspect),dot(d,camera.up)/(depth*camera.tan),depth]);}
 const bounds={minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minY:Math.min(...points.map(p=>p[1])),maxY:Math.max(...points.map(p=>p[1]))};
 assert(bounds.minX>=-.95&&bounds.maxX<=.95&&bounds.minY>=-.95&&bounds.maxY<=.95,'Actor authored body outside actual camera frame');
 assert(bounds.maxY-bounds.minY>=.24&&bounds.maxX-bounds.minX>=.08,'Actor too small for genuine visible worker evidence');return{bounds,points};
}
export function verifyMaterialActorFrame(frame,sample,expected){
 assert(sample&&frame&&sample.frame===frame.frame&&sample.renderedFrame===frame.frame,'Actor observation not same actual frame');
 const w=sample.worker,a=w?.actor,t=sample.tracked;
 assert(w&&a&&t&&w.id===expected.workerId&&a.id===expected.actorId&&t.id===a.id&&t.speciesId===w.id,'Wrong or absent exact tracked worker');
 assert(w.restored===expected.restored&&w.registrationRevision===expected.registrationRevision&&w.placementRevision===expected.placementRevision&&w.completedCycles===expected.cycle&&a.grounded===true,'Actor custody/cycle/ground changed');
 assert(vec(a.position)&&vec(t.position));eq(a.position,t.position,'Actor status and renderer transform disagree');
 // Existing stock debug snapshot has no per-draw ID; this proof intentionally
 // only supports an exact single registered actor, never a multi-role inference.
 assert(sample.visible===true&&sample.total===1&&sample.drawn===1&&sample.drawCalls>=1&&sample.glError===0&&sample.contextLost===false,'Single exact stock actor draw not witnessed');
 const projection=projectMaterialActorEnvelope(frame.camera,t.position,t.body);
 return {frame:frame.frame,camera:frame.camera,position:t.position,body:t.body,workerId:w.id,actorId:a.id,cycle:w.completedCycles,registrationRevision:w.registrationRevision,placementRevision:w.placementRevision,restored:w.restored,projection};
}
/** Reopened exact signed native bank; actual frame coordinates supplied. All head/torso/shoulder rays must be unobstructed. Never accept optical alone as a rendered actor. */
export function inspectMaterialActorOpticalPose(world,{camera:c,position:p,body:b}){
 const projection=projectMaterialActorEnvelope(c,p,b),transverse=c.right,points=[[p[0],p[1]+1.47,p[2]],[p[0],p[1]+1.11,p[2]],...[-.13,.13].map(x=>[p[0]+x*transverse[0],p[1]+1.16,p[2]+x*transverse[2]])],rays=[];
 for(const target of points){const d=target.map((v,i)=>v-c.eye[i]),distance=Math.hypot(...d);assert(distance>.16);const hit=raycast(world,c.eye,d,distance-.025);let furniture=null;if(world.pack5Layer?.count?.()>0){assert(typeof world.pack5Layer.raycast==='function','Physical Pack5 line-of-sight unavailable');furniture=world.pack5Layer.raycast(c.eye,d,distance-.025);}assert(!hit&&!furniture,'Actual worker head/torso optical ray obstructed');rays.push({target,distance,voxelHit:null,fixtureHit:null});}
 return{authority:false,actualDrawProved:false,clear:true,projection,rays};
}
export function verifyMaterialActorLineOfSight(world,samples){
 assert(Array.isArray(samples)&&samples.length>=6);return{authority:false,actualDrawProved:false,clear:true,frames:samples.map(s=>{const p=inspectMaterialActorOpticalPose(world,s);return{frame:s.frame,actorId:s.actorId,position:s.position,rays:p.rays};})};
}
