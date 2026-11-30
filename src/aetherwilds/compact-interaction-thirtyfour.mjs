import {compactOverlay33,startCompact33,advanceCompact33} from './compact-spine-thirtythree.mjs';
import {createSpineSiteFence30} from './spine-site-fence-thirty.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap(),finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
export function compactBody34(w,p,{experimental=false,open=[]}={}){
 const view=compactOverlay33(w,p,{experimental,open});if(!view)return null;
 const q=Object.freeze({view,cell:view.cell});issued.set(q,true);return q;
}
export function compactSweep34(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}

export function compactRay34(view,origin,target,maxDistance=4){
 if(!issued.has(view)||!origin||!target||![origin.x,origin.y,origin.z,target.x,target.y,target.z,maxDistance].every(Number.isFinite)||maxDistance<=0||maxDistance>6)return null;
 const o=[origin.x,origin.y,origin.z],delta=[target.x-origin.x,target.y-origin.y,target.z-origin.z],len=Math.hypot(...delta);if(len===0||len>maxDistance)return null;
 const d=delta.map(v=>v/len),v=o.map(Math.floor),step=d.map(Math.sign),t=d.map((q,i)=>q===0?Infinity:((step[i]>0?v[i]+1:v[i])-o[i])/q),dt=d.map(q=>q===0?Infinity:Math.abs(1/q));
 let dist=0;for(let n=0;n<64&&dist<=len+1e-8;n++){const m=view.cell(...v);if(m!==AIR)return Object.freeze({x:v[0],y:v[1],z:v[2],material:m,distance:dist});const axis=t.indexOf(Math.min(...t));dist=t[axis];v[axis]+=step[axis];t[axis]+=dt[axis];}return null;
}

// One private ephemeral owner per exact issued plan per world object. No durable settlement.
function makeController(w,p,{experimental=false,revision=0}={}){
 if(experimental!==true||!w||!p||!compactOverlay33(w,p,{experimental:true}))return null;
 let current=startCompact33(w,p,revision);if(!current)return null;let closed=false;
 const snapshot=()=>current;
 const controller=Object.freeze({snapshot,advance(expected,e){
 if(closed||expected!==current||!e||e.expectedRevision!==current.revision)return null;
 if(e.kind==='puzzle'){
 const q=compactBody34(w,p,{experimental:true,open:current.open}),d=q?.view.devices.find(v=>v.id===e.device);
 if(!d||!finite(e.position)||!finite(e.origin)||!finite(e.target)||!['x','y','z'].every(k=>e.position[k]===d.approach[k])||Math.abs(e.origin.x-e.position.x-.5)>.3||Math.abs(e.origin.z-e.position.z-.5)>.3||e.origin.y<e.position.y+1||e.origin.y>e.position.y+1.8)return null;
 const hit=compactRay34(q,e.origin,e.target);if(!hit||!['x','y','z'].every(k=>hit[k]===d.interaction[k]))return null;e={...e,hit};
 }
 const next=advanceCompact33(w,p,current,e);if(!next)return null;current=next;return current;
 },close(expected){if(closed||expected!==current)return false;closed=true;return true;}});
 return controller;
}

const fence=createSpineSiteFence30();
export function compactController34(w,p,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||!compactOverlay33(w,p,{experimental:true}))return null;
 return fence.claim(w,p,()=>makeController(w,p,{experimental:true,revision}));
}
