import {foldedPrimaryOverlay57,foldedPrimaryLayout57} from './folded-primary-fiftyseven.mjs';
import {foldedStaging58} from './folded-staging-fiftyeight.mjs';
import {puzzleStart22,puzzleStep22} from './puzzles-twentytwo.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
const AIR='aw:air',EPS=1e-9,issued=new WeakMap(),claims=new WeakMap(),finite=v=>v&&[v.x,v.y,v.z].every(Number.isFinite),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]),freeze=Object.freeze,center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),key=(x,z)=>x+','+z;
export function foldedBody59(w,p,open){const view=foldedPrimaryOverlay57(w,p,{experimental:true,open});if(!view)return null;const q=freeze({view,cell:view.cell});issued.set(q,true);return q;}
export function sweep59(q,a,b,{width=.6,height=1.8}={}){
 if(!issued.has(q)||!finite(a)||!finite(b)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||width>1||height<=0||height>3||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>8)return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(q.cell(x,y,z)===AIR)continue;const v=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=v[i]-top[i]+EPS,hi=v[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const t0=(lo-o[i])/d[i],t1=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}

export function ray59(view,origin,target,maxDistance=4){
 if(!issued.has(view)||!origin||!target||![origin.x,origin.y,origin.z,target.x,target.y,target.z,maxDistance].every(Number.isFinite)||maxDistance<=0||maxDistance>6)return null;
 const o=[origin.x,origin.y,origin.z],delta=[target.x-origin.x,target.y-origin.y,target.z-origin.z],len=Math.hypot(...delta);if(len===0||len>maxDistance)return null;
 const d=delta.map(v=>v/len),v=o.map(Math.floor),step=d.map(Math.sign),t=d.map((q,i)=>q===0?Infinity:((step[i]>0?v[i]+1:v[i])-o[i])/q),dt=d.map(q=>q===0?Infinity:Math.abs(1/q));
 let dist=0;for(let n=0;n<64&&dist<=len+1e-8;n++){const m=view.cell(...v);if(m!==AIR)return Object.freeze({x:v[0],y:v[1],z:v[2],material:m,distance:dist});const axis=t.indexOf(Math.min(...t));dist=t[axis];v[axis]+=step[axis];t[axis]+=dt[axis];}return null;
}


// Only the intended reserved layout and approach are traversed here. This does
// not assert that external natural caves are globally inaccessible.
export function foldedReach59(w,p,open){
 const v=foldedPrimaryOverlay57(w,p,{experimental:true,open});if(!v)return null;
 const q=foldedPrimaryLayout57(p.side),a=p.route[0],rot=(x,z)=>{for(let i=0;i<p.rotation;i++)[x,z]=[-z,x];return [a.x+x,a.z+z];},allowed=new Set(q.columns.map(c=>key(...rot(c.x,c.z))));for(const c of p.approach)allowed.add(key(c.x,c.z));allowed.add(key(a.x,a.z));
 const queue=[a],seen=new Set([key(a.x,a.z)]);for(let i=0;i<queue.length;i++){const u=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=u.x+dx,z=u.z+dz,k=key(x,z);if(!allowed.has(k)||seen.has(k)||v.cell(x,a.y-1,z)===AIR||v.cell(x,a.y,z)!==AIR||v.cell(x,a.y+1,z)!==AIR)continue;seen.add(k);queue.push({x,y:a.y,z});}}
 return freeze({positions:seen.size,rooms:freeze(p.anchors.map((u,i)=>seen.has(key(u.x,u.z))?p.roomIds[i]:null).filter(Boolean))});
}
export function foldedProgression59(w,p,{experimental=false,revision=0,byteCap=2097152}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-32||!foldedPrimaryOverlay57(w,p,{experimental:true}))return null;
 const owned=claims.get(w)??new Set();if(owned.has(p.id)||owned.size>=128)return null;
 const stage=foldedStaging58(w,p,{experimental:true,byteCap}),puzzle=puzzleStart22(1,revision);
 if(!stage||!puzzle||!stage.replace(0,[]).ok)return null;owned.add(p.id);claims.set(w,owned);
 let current=freeze({revision,stageRevision:1,open:freeze([]),room:0,puzzle,primaryComplete:false}),closed=false;
 return freeze({snapshot:()=>current,staging:s=>!closed&&s===current?stage.snapshot():null,advance(s,e){
 if(closed||s!==current||s.primaryComplete||!e||e.expectedRevision!==s.revision||e.expectedStageRevision!==s.stageRevision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='puzzle'){
 if(s.room!==1)return null;const body=foldedBody59(w,p,s.open),d=body?.view.devices.find(u=>u.id===e.device);
 if(!d||!finite(e.origin)||!finite(e.target)||!same(e.position,d.approach)||Math.abs(e.origin.x-d.approach.x-.5)>.3||Math.abs(e.origin.z-d.approach.z-.5)>.3||e.origin.y<d.approach.y+1||e.origin.y>d.approach.y+1.8)return null;
 const hit=ray59(body,e.origin,e.target),original=deviceTrial23(1).devices.find(u=>u.id===d.id);if(!same(hit,d.interaction)||!original||e.action!==original.action)return null;
 const puzzle=puzzleStep22(1,s.puzzle,{...e,expectedRevision:s.puzzle.revision,room:p.roomIds[1],marker:original.marker,position:original.approach,observedMaterial:body.cell(d.approach.x,d.approach.y-1,d.approach.z)});if(!puzzle)return null;
 current=freeze({...s,revision:s.revision+1,puzzle});return current;
 }
 if(e.kind!=='gate')return null;const i=s.open.length,g=p.gates[i];if(!g||e.gate!==i||e.from!==g.from||e.to!==g.to||i===1&&!s.puzzle.complete)return null;
 const j=p.route.findIndex(v=>same(v,g.cells[0]));if(j<1||j>=p.route.length-1)return null;
 const a=center(p.route[j-1]),b=center(p.route[j+1]),open=freeze([...s.open,i]),body=foldedBody59(w,p,open),before=foldedBody59(w,p,s.open);
 if(!same(e.start,a)||!same(e.end,b)||!sweep59(body,a,b)||sweep59(before,a,b))return null;
 const reach=foldedReach59(w,p,open);if(!reach||reach.rooms.length!==i+2)return null;
 const result=stage.replace(s.stageRevision,open);if(!result.ok)return null;
 current=freeze({...s,revision:s.revision+1,stageRevision:s.stageRevision+1,open,room:i+1,primaryComplete:i===2});return current;
 },close(s){if(closed||s!==current||!stage.release(s.stageRevision,true).ok)return false;closed=true;return true;}});
}
