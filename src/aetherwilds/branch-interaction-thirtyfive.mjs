import {issuedOverlay35} from './archive-staging-thirtyfive.mjs';
import {returnOverlay35} from './archive-return-thirtyfive.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap(),finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
export function branchBody35(w,r,{experimental=false}={}){
 if(experimental!==true||!r||!['compact-wing','compact-archive','folded-sanctum'].includes(r.variant))return null;
 const base=issuedOverlay35(w,r);if(!base)return null;
 const view=r.returnPlan?r.variant==='compact-archive'?returnOverlay35(w,r.plan,r.wing,r.archive,r.returnPlan,{experimental:true,mainOpen:r.open,branchOpen:r.branchOpen,archiveOpen:r.archiveOpen,returnOpen:r.returnOpen}):null:base;
 if(!view)return null;
 const gates=[{kind:r.variant==='folded-sanctum'?'sanctum':'crossing',plan:r.wing,open:r.variant==='folded-sanctum'?r.sanctumOpen:r.branchOpen}];
 if(r.variant==='compact-archive')gates.push({kind:'archive',plan:r.archive,open:r.archiveOpen});
 if(r.returnPlan)gates.push({kind:'return',plan:r.returnPlan,open:r.returnOpen});
 const q=Object.freeze({cell:view.cell});issued.set(q,gates);return q;
}
export function branchSweep35(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}


const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
export function branchPassage35(q,kind,a,b,{width=.6,height=1.8}={}){
 const g=issued.get(q)?.find(v=>v.kind===kind);if(!g||g.open!==true||!finite(a)||!finite(b))return null;
 const v=g.plan.gate[0],i=g.plan.route.findIndex(r=>r.x===v.x&&r.y===v.y&&r.z===v.z);if(i<1||i>=g.plan.route.length-1)return null;
 const start=center(g.plan.route[i-1]),end=center(g.plan.route[i+1]);
 if(!['x','y','z'].every(k=>a[k]===start[k]&&b[k]===end[k])||!branchSweep35(q,a,b,{width,height}))return null;
 // Geometry-only directional observation. No unlock or durable owner settlement.
 return Object.freeze({kind:'candidate-physical-branch-passage',edge:g.plan.edge,planId:g.plan.id,from:Object.freeze({...a}),to:Object.freeze({...b}),requiresOwner:true});
}
