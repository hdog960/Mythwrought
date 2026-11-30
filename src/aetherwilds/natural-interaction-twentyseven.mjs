import {undergroundPuzzle27,undergroundDeviceStep27,caveApproach27} from './regional-underground-twentyseven.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap();
const finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite);
export function naturalBody27(w,p,{experimental=false,open=false}={}){
 const view=undergroundPuzzle27(w,p,{experimental,open});if(!view)return null;
 const q=Object.freeze({view,cell:view.cell,approach:caveApproach27(w,p)});issued.set(q,true);return q;
}
export function naturalSweep27(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}

export function naturalRay27(view,origin,target,maxDistance=4){
 if(!issued.has(view)||!origin||!target||![origin.x,origin.y,origin.z,target.x,target.y,target.z,maxDistance].every(Number.isFinite)||maxDistance<=0||maxDistance>6)return null;
 const o=[origin.x,origin.y,origin.z],delta=[target.x-origin.x,target.y-origin.y,target.z-origin.z],len=Math.hypot(...delta);if(len===0||len>maxDistance)return null;
 const d=delta.map(v=>v/len),v=o.map(Math.floor),step=d.map(Math.sign),t=d.map((q,i)=>q===0?Infinity:((step[i]>0?v[i]+1:v[i])-o[i])/q),dt=d.map(q=>q===0?Infinity:Math.abs(1/q));
 let dist=0;for(let n=0;n<64&&dist<=len+1e-8;n++){const m=view.cell(...v);if(m!==AIR)return Object.freeze({x:v[0],y:v[1],z:v[2],material:m,distance:dist});const axis=t.indexOf(Math.min(...t));dist=t[axis];v[axis]+=step[axis];t[axis]+=dt[axis];}return null;
}

export function observedNaturalDevice27(q,state,e){
 if(!issued.has(q)||!q.view.open||!e||!finite(e.position)||!finite(e.origin)||!finite(e.target))return null;
 const d=q.view.devices.find(v=>v.id===e.device);if(!d||e.position.x!==d.approach.x||e.position.y!==d.approach.y||e.position.z!==d.approach.z||Math.abs(e.origin.x-e.position.x-.5)>.3||Math.abs(e.origin.z-e.position.z-.5)>.3||e.origin.y<e.position.y+1||e.origin.y>e.position.y+1.8)return null;
 const hit=naturalRay27(q,e.origin,e.target);if(!hit)return null;
 return undergroundDeviceStep27(q.view,state,{...e,hit});
}
