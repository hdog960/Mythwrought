import {observatoryComposite39} from './observatory-wing-thirtynine.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const AIR='aw:air',col=(x,z)=>x+','+z,key=(x,y,z)=>x+','+y+','+z,dirs=[[1,0],[-1,0],[0,1],[0,-1]],inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B,issued=new WeakMap(),fail=reason=>({reason,plan:null});
export function diagnoseTrialReturn42(w,r,reservoir,council,workshop,observatory,{experimental=false,kind='council'}={}){
 const p=r?.plan,a=r?.approach;if(experimental!==true||p?.biome!=='verdant-highlands'||kind!=='council')return fail('boundary');
 const base=observatoryComposite39(w,r,reservoir,council,workshop,observatory,{experimental:true,reservoirOpen:true,councilOpen:true,workshopOpen:true,observatoryOpen:true});if(!base||!approachAllows33(w,p,a,[],{experimental:true}))return fail('plan');
 const source=kind==='observatory'?observatory:council,target=kind==='observatory'?r.archive:p,goal=kind==='observatory'?r.archive.anchor:p.anchors[1],start=source.anchor,y=start.y,cy=y-1,edge=dungeonGraph15(0).edges.find(e=>e.from===source.edge.to&&e.to===(kind==='observatory'?r.archive.edge.to:p.roomIds[1]));
 if(!edge||goal.y!==y)return fail('graph');
 const others=[p,r.wing,r.archive,reservoir,council,workshop,observatory].filter(q=>q!==source&&q!==target),belongs=(x,z)=>inside(source.bounds,x,z)||inside(target.bounds,x,z),blocked=(x,z)=>others.some(q=>inside(q.bounds,x,z)),protectedCells=new Set(a.cells.map(c=>key(c.x,c.y,c.z)));
 for(const d of compactOverlay33(w,p,{experimental:true,open:[0,1,2]}).devices)for(const c of [...d.cells,d.approach,d.interaction,{...d.approach,y:d.approach.y-1},{...d.approach,y:d.approach.y+1}])protectedCells.add(key(c.x,c.y,c.z));
 const trial=deviceTrial23(0),trialWall=Math.max(...trial.cells.map(c=>Math.abs(c.x))),trialDepth=Math.max(...trial.cells.map(c=>Math.abs(c.z))),authored=new Map();for(const c of trial.cells){let dx=c.x,dz=c.z;for(let i=0;i<p.rotation;i++)[dx,dz]=[-dz,dx];authored.set(key(goal.x+dx,goal.y-1+c.y,goal.z+dz),c);}
 const walk=(x,z)=>base.cell(x,y-1,z)!==AIR&&base.cell(x,y,z)===AIR&&base.cell(x,y+1,z)===AIR&&base.cell(x,y+2,z)===AIR;
 // The trial's accessible component is bounded to its actual room neighborhood, not adjacent galleries.
 const portal=(q,anchor,isTrial)=>{
 const b=q.bounds,limit=(x,z)=>inside(b,x,z)&&(!isTrial||Math.abs(x-anchor.x)<=11);
 const queue=[anchor],prev=new Map([[col(anchor.x,anchor.z),null]]),out=[];
 for(let i=0;i<queue.length;i++){const v=queue[i];if(!walk(v.x,v.z))continue;for(const [dx,dz] of dirs){
 const x=v.x+dx,z=v.z+dz,k=col(x,z);if(limit(x,z)&&walk(x,z)&&!prev.has(k)){prev.set(k,v);queue.push({x,y,z});}
 // Open only a straight boundary shell one or two cells thick, never interior furniture.
 let door=[],ok=true,ext=null;for(let n=1;n<=(isTrial?8:3);n++){const X=v.x+dx*n,Z=v.z+dz*n;if(!inside(b,X,Z)){ext={x:X,y,z:Z};break;}if(!limit(X,Z)||base.cell(X,y-1,Z)===AIR||(!isTrial&&Math.min(X-b.L,b.R-X,Z-b.F,b.B-Z)>1)||isTrial&&(dx!==0||Math.abs(X-goal.x)>trialDepth-2||Math.abs(Z-goal.z)<trialWall)){ok=false;break;}for(let dy=0;dy<3;dy++){if(protectedCells.has(key(X,y+dy,Z)))ok=false;const m=base.cell(X,y+dy,Z);if(m!==AIR){if(isTrial){const c=authored.get(key(X,y+dy,Z));if(c&&Math.abs(c.x)!==trialWall)ok=false;if(!c&&m!==w.surface(X,Z).stone&&m!==allocation17()[0].ids.at(-1))ok=false;}door.push({x:X,y:y+dy,z:Z});}}}
 if(!ok||!ext||!door.length||door.length>(isTrial?21:6)||blocked(ext.x,ext.z)||belongs(ext.x,ext.z))continue;
 const path=[];for(let u=v;u;u=prev.get(col(u.x,u.z)))path.push(u);path.reverse();const tail=[];for(let X=v.x+dx,Z=v.z+dz;X!==ext.x||Z!==ext.z;X+=dx,Z+=dz)tail.push({x:X,y,z:Z});
 out.push({ext,door,path:[...path,...tail]});}}
 return out;
 };
 const starts=portal(source,start,false),ends=portal(target,goal,kind==='council');if(!starts.length||!ends.length)return {...fail('portal'),starts:starts.length,ends:ends.length};
 const ar=w.arrival(),mat=allocation17()[0].ids.at(-1),memo=new Map();
 function natural(x,z){const k=col(x,z);if(memo.has(k))return memo.get(k);let ok=true;const s=w.surface(x,z);
 if(s.biome!==p.biome||s.height<cy+12||w.cell(x,cy+5,z)===AIR||w.cell(x,cy-1,z)===AIR||Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8)ok=false;
 if(ok)for(let dy=0;dy<=4;dy++){const m=w.cell(x,cy+dy,z);if(m!==AIR&&m!==s.stone||protectedCells.has(key(x,cy+dy,z)))ok=false;}
 if(ok)for(let j=Math.floor((z-2)/256);j<=Math.floor((z+2)/256);j++)for(let i=Math.floor((x-2)/256);i<=Math.floor((x+2)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)ok=false;}
 if(ok)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(v.x-x)<=2&&Math.abs(v.z-z)<=2)ok=false;
 if(ok&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))ok=false;memo.set(k,ok);return ok;}
 const walkExt=(x,z)=>{if(belongs(x,z)||blocked(x,z)||x<base.bounds.L-12||x>base.bounds.R+12||z<base.bounds.F-12||z>base.bounds.B+12)return false;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const X=x+dx,Z=z+dz;if(blocked(X,Z)||!belongs(X,Z)&&!natural(X,Z))return false;}return true;};
 let attempts=0;for(const a0 of starts){if(!walkExt(a0.ext.x,a0.ext.z))continue;
 const queue=[a0.ext],prev=new Map([[col(a0.ext.x,a0.ext.z),null]]);for(let i=0;i<queue.length&&i<16000;i++){const v=queue[i];for(const [dx,dz] of dirs){const X=v.x+dx,Z=v.z+dz,k=col(X,Z);if(!prev.has(k)&&walkExt(X,Z)){prev.set(k,v);queue.push({x:X,y,z:Z});}}}
 for(const b0 of ends){if(!prev.has(col(b0.ext.x,b0.ext.z)))continue;attempts++;const external=[];for(let v=b0.ext;v;v=prev.get(col(v.x,v.z)))external.push(v);external.reverse();if(external.length<7||external.length>110)continue;
 const route=[...a0.path,...external,...b0.path.slice().reverse()],center=new Set(external.map(v=>col(v.x,v.z))),outside=new Map(),changes=new Map(),door=[...a0.door,...b0.door];
 for(const v of external)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const x=v.x+dx,z=v.z+dz;if(!belongs(x,z))outside.set(col(x,z),{x,z});}if(outside.size>600)continue;
 const put=(x,y,z,material)=>changes.set(key(x,y,z),Object.freeze({x,y,z,old:w.cell(x,y,z),material}));
 for(const v of outside.values())for(let dy=0;dy<=4;dy++){const m=dy===0||dy===4||!center.has(col(v.x,v.z))?mat:AIR;if(w.cell(v.x,cy+dy,v.z)!==m)put(v.x,cy+dy,v.z,m);}
 for(const v of door)put(v.x,v.y,v.z,AIR);
 const mid=Math.floor(external.length/2),g=external[mid],gate=Object.freeze([0,1,2].map(dy=>Object.freeze({x:g.x,y:y+dy,z:g.z})));
 const read=(x,y,z)=>changes.get(key(x,y,z))?.material??base.cell(x,y,z);
 if(route.some(v=>read(v.x,y-1,v.z)===AIR||read(v.x,y,v.z)!==AIR||read(v.x,y+1,v.z)!==AIR))continue;
 // Gate must actually cut the exterior route graph, not a corner bypass.
 const seen=new Set([col(external[0].x,external[0].z)]),f=[external[0]];for(let i=0;i<f.length;i++)for(const [dx,dz] of dirs){const x=f[i].x+dx,z=f[i].z+dz,k=col(x,z);if(center.has(k)&&k!==col(g.x,g.z)&&!seen.has(k)){seen.add(k);f.push({x,z});}}if(seen.has(col(b0.ext.x,b0.ext.z)))continue;
 const all=Object.freeze([...changes.values()]);if(!approachAllows33(w,p,a,all,{experimental:true}))continue;
 const pts=[...outside.values(),...door],bounds=Object.freeze({L:Math.min(...pts.map(v=>v.x)),R:Math.max(...pts.map(v=>v.x)),F:Math.min(...pts.map(v=>v.z)),B:Math.max(...pts.map(v=>v.z)),minY:cy,maxY:cy+4});
 const plan=Object.freeze({id:source.id+':interior-return:'+kind,edge,kind,route:Object.freeze(route.map(Object.freeze)),external:Object.freeze(external.map(Object.freeze)),door:Object.freeze(door.map(Object.freeze)),gate,bounds,changes:all.length});issued.set(plan,{w,p,a,reservoir,council,workshop,observatory,wing:r.wing,archive:r.archive,changes:all,mat});return {reason:'admitted',plan,starts:starts.length,ends:ends.length,attempts,columns:memo.size};
 }}
 return {...fail('protected-route'),starts:starts.length,ends:ends.length,attempts,columns:memo.size};
}
export function trialReturnComposite42(w,r,reservoir,council,workshop,observatory,plan,{experimental=false,reservoirOpen=false,councilOpen=false,workshopOpen=false,observatoryOpen=false,returnOpen=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.p!==r?.plan||q.a!==r.approach||q.wing!==r.wing||q.archive!==r.archive||q.reservoir!==reservoir||q.council!==council||q.workshop!==workshop||q.observatory!==observatory||typeof returnOpen!=='boolean'||returnOpen&&!(plan.kind==='council'?councilOpen:observatoryOpen))return null;
 const base=observatoryComposite39(w,r,reservoir,council,workshop,observatory,{experimental:true,reservoirOpen,councilOpen,workshopOpen,observatoryOpen});if(!base)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c])),door=new Set(plan.door.map(c=>key(c.x,c.y,c.z))),changes=new Map(q.changes.map(c=>[key(c.x,c.y,c.z),c]));
 if(!returnOpen)for(const v of plan.gate)changes.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 for(const [k,c] of changes){if(edits.has(k)&&!door.has(k))return null;edits.set(k,c);}
 const all=Object.freeze([...edits.values()]);if(all.length>96000||!approachAllows33(w,r.plan,r.approach,all,{experimental:true}))return null;
 const a=base.bounds,b=plan.bounds,bounds=Object.freeze({L:Math.min(a.L,b.L),R:Math.max(a.R,b.R),F:Math.min(a.F,b.F),B:Math.max(a.B,b.B),minY:Math.min(a.minY,b.minY),maxY:Math.max(a.maxY,b.maxY)});
 return Object.freeze({changes:all,bounds,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}

import {interiorReturnComposite41} from './interior-return-fortyone.mjs';
export function dualReturnComposite42(w,r,reservoir,council,workshop,observatory,trialReturn,interiorReturn,{experimental=false,reservoirOpen=false,councilOpen=false,workshopOpen=false,observatoryOpen=false,trialReturnOpen=false,returnOpen=false}={}){
 if(experimental!==true)return null;
 const base=interiorReturnComposite41(w,r,reservoir,council,workshop,observatory,interiorReturn,{experimental:true,reservoirOpen,councilOpen,workshopOpen,observatoryOpen,returnOpen});
 const t=trialReturnComposite42(w,r,reservoir,council,workshop,observatory,trialReturn,{experimental:true,reservoirOpen,councilOpen,workshopOpen,observatoryOpen,returnOpen:trialReturnOpen});if(!base||!t)return null;
 const prior=observatoryComposite39(w,r,reservoir,council,workshop,observatory,{experimental:true,reservoirOpen,councilOpen,workshopOpen,observatoryOpen}),original=new Map(prior.changes.map(c=>[key(c.x,c.y,c.z),c])),edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c]));
 for(const c of t.changes){const k=key(c.x,c.y,c.z),old=original.get(k);if(old&&old.material===c.material)continue;const v=edits.get(k);if(v&&(!old||v.material!==old.material))return null;edits.set(k,c);}
 const all=Object.freeze([...edits.values()]);if(all.length>96000||!approachAllows33(w,r.plan,r.approach,all,{experimental:true}))return null;
 const a=base.bounds,b=t.bounds,bounds=Object.freeze({L:Math.min(a.L,b.L),R:Math.max(a.R,b.R),F:Math.min(a.F,b.F),B:Math.max(a.B,b.B),minY:Math.min(a.minY,b.minY),maxY:Math.max(a.maxY,b.maxY)});
 return Object.freeze({changes:all,bounds,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
