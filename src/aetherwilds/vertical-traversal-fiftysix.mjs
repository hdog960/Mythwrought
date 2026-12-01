import {issuedOverlay55} from './packed-staging-fiftyfive.mjs';
const AIR='aw:air',EPS=1e-8,claims=new WeakMap(),point=v=>Object.freeze({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]);
const integer=v=>v&&['x','y','z'].every(k=>Number.isSafeInteger(v[k]));
const finite=v=>v&&['x','y','z'].every(k=>Number.isFinite(v[k]));
const key=v=>[v.x,v.y,v.z].join(',');
function sweep(read,a,b,width,height){
 if(!finite(a)||!finite(b))return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(read(x,y,z)===AIR)continue;const c=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=c[i]-top[i]+EPS,hi=c[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const s=(lo-o[i])/d[i],t=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(s,t));exit=Math.min(exit,Math.max(s,t));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}
function segment(read,a,b,width,height){
 if(!integer(a)||!integer(b)||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==1||Math.abs(a.y-b.y)>1)return null;
 if(read(a.x,a.y-1,a.z)===AIR||read(b.x,b.y-1,b.z)===AIR)return null;
 const A=point(a),B=point(b),mid=a.y<b.y?Object.freeze({...A,y:B.y}):a.y>b.y?Object.freeze({...B,y:A.y}):null;
 const poses=Object.freeze(mid?[A,mid,B]:[A,B]);
 for(let i=1;i<poses.length;i++)if(!sweep(read,poses[i-1],poses[i],width,height))return null;
 return Object.freeze({from:A,to:B,poses,kind:a.y<b.y?'rise':a.y>b.y?'drop':'walk'});
}
function steps(read,route,width,height){
 if(!Array.isArray(route)||route.length<2||route.length>512)return null;
 const seen=new Set(),out=[];
 for(let i=0;i<route.length;i++){const v=route[i];if(!integer(v)||v.y<-209||v.y>254||seen.has(key(v)))return null;seen.add(key(v));if(i){const s=segment(read,route[i-1],v,width,height);if(!s)return null;out.push(s);}}
 return Object.freeze(out);
}
function find(r,id){
 let depth=0;for(let u=r;u&&depth++<12;u=u.base)if(u.chamber?.id===id&&['vertical-wing54','folded-level55'].includes(u.variant))return u;
 return null;
}
// Qualification is a conservative full-body swept voxel witness, NOT player
// locomotion or an authoritative movement/settlement receipt. Inputs are pinned
// to an issued open composite; no caller-provided material sampler or route.
export function certifyVerticalTraversal56(w,request,chamberId,{experimental=false,reverse=false,width=.6,height=1.8}={}){
 if(experimental!==true||typeof reverse!=='boolean'||!Number.isFinite(width)||width<.4||width>1||!Number.isFinite(height)||height<1.6||height>2.5||typeof chamberId!=='string')return null;
 const node=find(request,chamberId);if(!node||node.chamberOpen!==true||!Number.isSafeInteger(node.chamber.rise)||node.chamber.rise===0)return null;
 const view=issuedOverlay55(w,request);if(!view)return null;
 const route=reverse?[...node.chamber.route].reverse():node.chamber.route,s=steps(view.cell,route,width,height);if(!s)return null;
 const rise=s.filter(v=>v.kind==='rise').length,drop=s.filter(v=>v.kind==='drop').length;if(rise-drop!==(reverse?-node.chamber.rise:node.chamber.rise))return null;
 const cert=Object.freeze({id:chamberId,reverse,width,height,steps:s,rise,drop,walk:s.length-rise-drop,segments:s.reduce((n,v)=>n+v.poses.length-1,0),requiresLiveMovement:true});claims.set(cert,{w,request,node});return cert;
}
// Local, ephemeral ordered observations. A different request object, stale state,
// forged certificate, skipped substep, or wrong position cannot advance the preview.
export function verticalTraversalPreview56(w,request,cert,{experimental=false,revision=0}={}){
 const q=claims.get(cert);if(experimental!==true||q?.w!==w||q.request!==request||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-cert.segments)return null;
 let current=Object.freeze({revision,index:0,substep:0,position:cert.steps[0].from,complete:false}),closed=false;
 return Object.freeze({snapshot:()=>current,advance(s,event){
 if(closed||s!==current||s.complete||!event||event.expectedRevision!==s.revision||event.dimension!=='aetherwilds_v1'||event.resident!==true||event.pending!==false||event.request!==request||event.chamber!==cert.id||!same(event.from,s.position))return null;
 const step=cert.steps[s.index],next=step.poses[s.substep+1];if(!same(event.to,next))return null;
 const end=s.substep+1===step.poses.length-1,index=end?s.index+1:s.index;
 current=Object.freeze({revision:s.revision+1,index,substep:end?0:s.substep+1,position:next,complete:index===cert.steps.length});return current;
 },close(s){if(closed||s!==current)return false;closed=true;return true;}});
}
