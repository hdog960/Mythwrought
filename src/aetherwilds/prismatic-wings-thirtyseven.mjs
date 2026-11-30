import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {foldedSanctumOverlay35} from './folded-sanctum-thirtyfive.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),fail=reason=>Object.freeze({reason,plan:null}),issued=new WeakMap();
const rot=(u,v,r)=>{for(let i=0;i<r;i++)[u,v]=[-v,u];return [u,v];};
// Actual trial-to-reservoir wing candidate. Keep the original main gate partitions.
// Only the explicit side-door cells may change inside the original rectangular bounds.
export function diagnosePrismaticWing37(w,p,folded,approach,{experimental=false,side=1,offset=2,kind='crossing'}={}){
 if(experimental!==true||![-1,1].includes(side)||![-4,-3,-2,-1,1,2,3,4].includes(offset)||p?.roomIds?.length!==3||p.biome!=='prismatic-valley'||!['crossing','reservoir'].includes(kind))return fail('boundary');
 const base=compactOverlay33(w,p,{experimental:true,open:[0,1]});if(!foldedSanctumOverlay35(w,p,folded,{experimental:true,mainOpen:[0,1],sanctumOpen:true}))return fail('folded');if(!base||!approachAllows33(w,p,approach,[],{experimental:true}))return fail('plan');
 const b=BIOMES.indexOf(p.biome),rooms=roomCatalog19(b),i=kind==='crossing'?2:1,gallery=rooms[i],room=rooms[kind==='crossing'?4:6],edge=dungeonGraph15(b).edges.find(e=>e.from===gallery.id&&e.to===room.id);
 if(!edge||p.roomIds[i]!==gallery.id)return fail('graph');
 const a=p.anchors[i],rx=Math.max(...gallery.cells.map(c=>Math.abs(c.x))),rw=Math.max(...room.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...room.cells.map(c=>Math.abs(c.z)))+1,H=Math.max(...room.cells.map(c=>c.y))+1;
 const inside=(x,z)=>x>=p.bounds.L&&x<=p.bounds.R&&z>=p.bounds.F&&z<=p.bounds.B;
 const at=(t,u,dy)=>{const [dx,dz]=rot(side*t,offset+u,p.rotation);return {x:a.x+dx,y:a.y-1+dy,z:a.z+dz};};
 let edgeT=rx;while(edgeT<32&&inside(at(edgeT,0,0).x,at(edgeT,0,0).z))edgeT++;
 if(edgeT>=32)return fail('extent');
 const center=edgeT+5+rz,end=center+rz,mat=allocation17()[b].ids.at(-1),authored=new Map(),changes=new Map(),door=[],route=[];
 // Rotate original reservoir so its two authored entrances align with the side corridor.
 for(const c of room.cells)authored.set(key(center+c.z,c.x,c.y),c.material);
 const put=(v,m)=>{const k=key(v.x,v.y,v.z),old=w.cell(v.x,v.y,v.z);changes.set(k,Object.freeze({...v,old,material:m}));};
 for(let t=0;t<edgeT;t++){
  const foot=at(t,0,1);if(base.cell(foot.x,foot.y-1,foot.z)===AIR)return fail('gallery-floor');
  for(let dy=1;dy<=3;dy++){const v=at(t,0,dy),old=base.cell(v.x,v.y,v.z);if(old===AIR)continue;if(t<rx-3)return fail('gallery-fixture');door.push(Object.freeze(v));put(v,AIR);}
  route.push(Object.freeze(foot));
 }
 if(!door.length||door.length>15)return fail('door');
 const protectedDevices=new Set(base.devices.flatMap(d=>[...d.cells,d.approach,d.interaction,{...d.approach,y:d.approach.y+1},{...d.approach,y:d.approach.y-1}]).map(v=>key(v.x,v.y,v.z)));if(door.some(v=>protectedDevices.has(key(v.x,v.y,v.z))))return fail('device');
 const corners=[at(edgeT,-rw,0),at(edgeT,rw,0),at(end,-rw,0),at(end,rw,0)],L=Math.min(...corners.map(v=>v.x)),R=Math.max(...corners.map(v=>v.x)),F=Math.min(...corners.map(v=>v.z)),B=Math.max(...corners.map(v=>v.z)),ar=w.arrival();
 if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(v.x>=L-2&&v.x<=R+2&&v.z>=F-2&&v.z<=B+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(B/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 for(let t=edgeT;t<=end;t++){const inRoom=t>=center-rz,W=inRoom?rw:2,h=inRoom?H:4;for(let u=-W;u<=W;u++){
  const v=at(t,u,0),s=w.surface(v.x,v.z);if(inside(v.x,v.z)||v.x>=folded.bounds.L&&v.x<=folded.bounds.R&&v.z>=folded.bounds.F&&v.z<=folded.bounds.B)return fail('overlap');if(s.biome!==p.biome)return fail('mixed-biome');if(s.height<v.y+h+8)return fail('cover');
  if(w.cell(v.x,v.y+h+1,v.z)===AIR)return fail('roof-void');if(w.cell(v.x,v.y-1,v.z)===AIR)return fail('floor-void');
  for(let dy=0;dy<=h;dy++){const q=at(t,u,dy),old=w.cell(q.x,q.y,q.z);if(old!==AIR&&old!==s.stone)return fail('non-rock');const wall=Math.abs(u)===W||t===end||inRoom&&t===center-rz&&Math.abs(u)>1;
   const m=authored.get(key(t,u,dy))??(dy===0||dy===h||wall?mat:AIR);if(m!==old)put(q,m);}
 }route.push(Object.freeze(at(t,0,1)));}
 const gate=Object.freeze([1,2,3].map(dy=>Object.freeze(at(edgeT+2,0,dy))));const tGate=edgeT+2;
 for(let u=-1;u<=1;u++)if(u!==0)for(let dy=1;dy<=3;dy++)put(at(tGate,u,dy),mat);
 const openChanges=Object.freeze([...changes.values()]);if(!approachAllows33(w,p,approach,openChanges,{experimental:true}))return fail('approach');
 const lookup=new Map(openChanges.map(v=>[key(v.x,v.y,v.z),v.material])),read=(x,y,z)=>lookup.get(key(x,y,z))??base.cell(x,y,z);
 for(const v of route.slice(0,center+1))if(read(v.x,v.y-1,v.z)===AIR||read(v.x,v.y,v.z)!==AIR||read(v.x,v.y+1,v.z)!==AIR)return fail('route');
 const plan=Object.freeze({id:p.id+':prismatic-'+kind+':'+side+':'+offset,edge,door:Object.freeze(door),gate,route:Object.freeze(route.slice(0,center+1)),anchor:Object.freeze(at(center,0,1)),bounds:Object.freeze({L,R,F,B,minY:a.y-1,maxY:a.y-1+H}),changes:openChanges.length});
 issued.set(plan,{w,p,folded,approach,openChanges,mat});return Object.freeze({reason:'admitted',plan});
}
export function prismaticWingOverlay37(w,p,folded,plan,{experimental=false,mainOpen=[],branchOpen=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.p!==p||q.folded!==folded||typeof branchOpen!=='boolean'||branchOpen&&(!Array.isArray(mainOpen)||!mainOpen.includes(0)||!mainOpen.includes(1)))return null;
 const base=compactOverlay33(w,p,{experimental:true,open:mainOpen});if(!base)return null;
 const edits=new Map(q.openChanges.map(v=>[key(v.x,v.y,v.z),v]));if(!branchOpen)for(const v of plan.gate)edits.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 const changes=Object.freeze([...edits.values()]);if(!approachAllows33(w,p,q.approach,changes,{experimental:true}))return null;
 return Object.freeze({edge:plan.edge,changes,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}

export function prismaticComposite37(w,p,folded,approach,requests,{experimental=false,mainOpen=[],sanctumOpen=false}={}){
 if(experimental!==true||!Array.isArray(requests)||requests.length>2||!approachAllows33(w,p,approach,[],{experimental:true}))return null;
 const base=compactOverlay33(w,p,{experimental:true,open:mainOpen}),f=foldedSanctumOverlay35(w,p,folded,{experimental:true,mainOpen,sanctumOpen});if(!base||!f)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c])),primary=new Set(edits.keys()),seen=new Set();
 for(const r of [{plan:folded,view:f},...requests.map(r=>({plan:r.plan,view:prismaticWingOverlay37(w,p,folded,r.plan,{experimental:true,mainOpen,branchOpen:r.open})}))]){
 if(!r.view||seen.has(r.plan.edge.to))return null;seen.add(r.plan.edge.to);const doors=new Set(r.plan.door.map(v=>key(v.x,v.y,v.z)));
 for(const c of r.view.changes){const k=key(c.x,c.y,c.z);if(edits.has(k)&&(!primary.has(k)||!doors.has(k)))return null;edits.set(k,c);primary.delete(k);}
 }
 const changes=Object.freeze([...edits.values()]);if(changes.length>96000||!approachAllows33(w,p,approach,changes,{experimental:true}))return null;
 const bounds={...p.bounds};for(const c of changes){bounds.L=Math.min(bounds.L,c.x);bounds.R=Math.max(bounds.R,c.x);bounds.F=Math.min(bounds.F,c.z);bounds.B=Math.max(bounds.B,c.z);bounds.minY=Math.min(bounds.minY,c.y);bounds.maxY=Math.max(bounds.maxY,c.y);}
 return Object.freeze({changes,bounds:Object.freeze(bounds),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
