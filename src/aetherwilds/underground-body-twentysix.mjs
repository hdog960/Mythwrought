import {undergroundPuzzle26} from './underground-puzzle-twentysix.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap();
const finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
export function undergroundBody26(w,p,{experimental=false,open=false}={}){
 const view=undergroundPuzzle26(w,p,{experimental,open});if(!view)return null;
 const q=Object.freeze({view,cell:view.cell});issued.set(q,true);return q;
}
// Bounded analytic straight-line collision against the actual generated overlay.
export function undergroundSweep26(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}
