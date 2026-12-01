import assert from 'node:assert/strict';
import {createAWSharedOriginFrame} from '../src/age-of-integration/aw-shared-origin.mjs';
let assertions=0;const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);};
const identity={profileId:'fixture-profile',generationId:'g1',residencyId:'aw-resident-1',terrainEpoch:4};
const f=Math.fround,sub=(a,b)=>f(f(a)-f(b));let rawMismatches=0,exactLocal=0,sharedFaceMatches=0,maxRawError=0,frames=0;
const magnitudes=[0,2**12,2**16,2**20,2**23,2**24,2**25,2**26,2**27,2**28,2**29-64];
for(const mag of magnitudes)for(const sign of [-1,1]){
 const a=[sign*mag,-148,-sign*mag],eye=[a[0]+.25,a[1]+1.75,a[2]+.5],patches=[a,[a[0]+5,a[1],a[2]],[a[0]+10,a[1],a[2]]];
 const frame=createAWSharedOriginFrame({identity,canonicalRevision:17,stageRevision:8,anchor:a,eye,verifyFrame:t=>t.identity.terrainEpoch===4&&t.canonicalRevision===17});
 eq(!!frame,true);frames++;eq(frame.matches(frame.ticket),true);
 for(const p of patches)for(let x=0;x<=5;x++)for(let y=0;y<=5;y++)for(let z=0;z<=5;z++){
  const v=[x,y,z],r=frame.vertex(p,v);eq(!!r,true);
  for(let d=0;d<3;d++){const global=p[d]+v[d],expected=global-eye[d],raw=sub(global,eye[d]),actual=sub(r.position[d],r.eye[d]);eq(actual,expected);exactLocal++;if(raw!==expected){rawMismatches++;maxRawError=Math.max(maxRawError,Math.abs(raw-expected));}}
 }
 for(let i=0;i<2;i++)for(let y=0;y<=5;y++)for(let z=0;z<=5;z++){const l=frame.vertex(patches[i],[5,y,z]),r=frame.vertex(patches[i+1],[0,y,z]);eq(l.position,r.position);eq(l.eye,r.eye);sharedFaceMatches++;}
 eq(frame.patch([a[0]+33,a[1],a[2]]),null);eq(frame.vertex(a,[6,0,0]),null);frame.dispose();eq(frame.isCurrent(),false);eq(frame.vertex(a,[0,0,0]),null);
}
eq(rawMismatches>0,true);eq(maxRawError>0,true);
const base={identity,canonicalRevision:1,stageRevision:2,anchor:[100,-148,100],eye:[100.25,-146.25,100.5]};
let witness=true;const frame=createAWSharedOriginFrame({...base,verifyFrame:()=>witness});eq(!!frame,true);witness={};eq(frame.patch(base.anchor),null);witness=true;eq(frame.isCurrent(),false);
eq(createAWSharedOriginFrame({...base,verifyFrame:()=>({})}),null);
eq(createAWSharedOriginFrame({...base,canonicalRevision:-1,verifyFrame:()=>true}),null);
eq(createAWSharedOriginFrame({...base,anchor:[100.5,-148,100],verifyFrame:()=>true}),null);
eq(createAWSharedOriginFrame({...base,eye:[140,-148,100],verifyFrame:()=>true}),null);
eq(createAWSharedOriginFrame({...base,verifyFrame:()=>{throw Error('denied');}}),null);
console.log('S84 AW shared origin native',JSON.stringify({assertions,frames,exactLocalCoordinateComparisons:exactLocal,sharedFaceMatches,rawGlobalFloat32Mismatches:rawMismatches,maxRawGlobalError:maxRawError,localMaxError:0,authorityRevocation:true}));
