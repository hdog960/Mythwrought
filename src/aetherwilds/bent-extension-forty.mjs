import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {optionalOverlay33} from './compact-optional-thirtythree.mjs';
import {reservoirOverlay36} from './reservoir-wing-thirtysix.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),fail=reason=>Object.freeze({reason,plan:null}),issued=new WeakMap();
const inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B;
// Extend an exact-issued crossing from the reservoir along its existing exit axis. No loop or global unlock is implied.
export function diagnoseBent40(w,p,wing,approach,{experimental=false,gap=5,side=1,offset=0,kind='council'}={}){
 if(experimental!==true||![3,5,7].includes(gap)||![-1,1].includes(side)||![-4,-3,-2,-1,0,1,2,3,4].includes(offset)||!['archive','council'].includes(kind))return fail('boundary');
 const overlay=kind==='council'?reservoirOverlay36:optionalOverlay33;const base=overlay(w,p,wing,{experimental:true,mainOpen:[0,1,2],branchOpen:true});
 if(!base||!approachAllows33(w,p,approach,[],{experimental:true}))return fail('plan');
 const b=BIOMES.indexOf(p.biome),rows=roomCatalog19(b),crossing=rows[kind==='council'?6:4],archive=rows[kind==='council'?7:5],edge=dungeonGraph15(b).edges.find(e=>e.from===crossing.id&&e.to===archive.id);
 if(!edge||wing.edge.to!==crossing.id)return fail('graph');
 const a=wing.anchor,prev=wing.route.at(-2),fx=a.x-prev.x,fz=a.z-prev.z,dx=-fz*side,dz=fx*side;if(Math.abs(dx)+Math.abs(dz)!==1)return fail('axis');
 const rz=Math.max(...crossing.cells.map(c=>Math.abs(c.x)))+1,rw=Math.max(...archive.cells.map(c=>Math.abs(c.x)))+1,az=Math.max(...archive.cells.map(c=>Math.abs(c.z)))+1,H=Math.max(...archive.cells.map(c=>c.y))+1;
 const start=rz+1,center=start+gap+az,end=center+az,mat=allocation17()[b].ids.at(-1);
 const at=(t,u,dy)=>({x:a.x+fx*offset+dx*t-dz*u,y:a.y-1+dy,z:a.z+fz*offset+dz*t+dx*u});
 const corners=[at(start,-rw,0),at(start,rw,0),at(end,-rw,0),at(end,rw,0)],L=Math.min(...corners.map(v=>v.x)),R=Math.max(...corners.map(v=>v.x)),F=Math.min(...corners.map(v=>v.z)),B=Math.max(...corners.map(v=>v.z));
 const ar=w.arrival();if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(v.x>=L-2&&v.x<=R+2&&v.z>=F-2&&v.z<=B+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(B/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 const edits=new Map(),authored=new Map(),door=[],route=[];
 for(const c of archive.cells)authored.set(key(center+c.z,c.x,c.y),c.material);
 const put=(v,m)=>edits.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:m}));
 for(let t=0;t<start;t++){const v=at(t,0,1);if(base.cell(v.x,v.y-1,v.z)===AIR)return fail('reservoir-floor');for(let dy=1;dy<=3;dy++){const q=at(t,0,dy);if(base.cell(q.x,q.y,q.z)===AIR)continue;if(t<rz-1)return fail('reservoir-fixture');door.push(Object.freeze(q));put(q,AIR);}route.push(Object.freeze(v));}
 if(!door.length||door.length>6)return fail('door');
 for(let t=start;t<=end;t++){const inRoom=t>=center-az,W=inRoom?rw:2,h=inRoom?H:4;for(let u=-W;u<=W;u++){const v=at(t,u,0),s=w.surface(v.x,v.z);
 if(inside(p.bounds,v.x,v.z)||inside(wing.bounds,v.x,v.z))return fail('overlap');
 if(s.biome!==p.biome)return fail('mixed-biome');if(s.height<v.y+h+8)return fail('cover');
 if(w.cell(v.x,v.y+h+1,v.z)===AIR)return fail('roof-void');if(w.cell(v.x,v.y-1,v.z)===AIR)return fail('floor-void');
 for(let dy=0;dy<=h;dy++){const q=at(t,u,dy),old=w.cell(q.x,q.y,q.z);if(old!==AIR&&old!==s.stone)return fail('non-rock');const wall=Math.abs(u)===W||t===end||inRoom&&t===center-az&&Math.abs(u)>1;
 const m=authored.get(key(t,u,dy))??(dy===0||dy===h||wall?mat:AIR);if(m!==old)put(q,m);}
 }route.push(Object.freeze(at(t,0,1)));}
 const gate=Object.freeze([1,2,3].map(dy=>Object.freeze(at(start+2,0,dy))));
 for(let u=-1;u<=1;u++)if(u!==0)for(let dy=1;dy<=3;dy++)put(at(start+2,u,dy),mat);
 const changes=Object.freeze([...edits.values()]);if(!approachAllows33(w,p,approach,changes,{experimental:true}))return fail('approach');
 const read=(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z);
 for(const v of route.slice(0,center+1))if(read(v.x,v.y-1,v.z)===AIR||read(v.x,v.y,v.z)!==AIR||read(v.x,v.y+1,v.z)!==AIR)return fail('route');
 const plan=Object.freeze({id:wing.id+':bent-'+kind+':'+side+':'+offset+':'+gap,edge,door:Object.freeze(door),gate,route:Object.freeze(route.slice(0,center+1)),anchor:Object.freeze(at(center,0,1)),bounds:Object.freeze({L,R,F,B,minY:a.y-1,maxY:a.y-1+H}),changes:changes.length});
 issued.set(plan,{w,p,wing,approach,changes,mat,kind});return Object.freeze({reason:'admitted',plan});
}
export function bentOverlay40(w,p,wing,plan,{experimental=false,mainOpen=[],branchOpen=false,councilOpen=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.p!==p||q.wing!==wing||typeof councilOpen!=='boolean'||councilOpen&&!branchOpen)return null;
 const base=(q.kind==='council'?reservoirOverlay36:optionalOverlay33)(w,p,wing,{experimental:true,mainOpen,branchOpen});if(!base)return null;
 const edits=new Map(q.changes.map(v=>[key(v.x,v.y,v.z),v]));if(!councilOpen)for(const v of plan.gate)edits.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 const changes=Object.freeze([...edits.values()]);if(!approachAllows33(w,p,q.approach,changes,{experimental:true}))return null;
 return Object.freeze({changes,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}

import {regionalBranches36} from './regional-branches-thirtysix.mjs';
export function bentCouncilComposite40(w,r,{experimental=false,reservoir,reservoirOpen=false,council=null,councilOpen=false}={}){
 if(experimental!==true||typeof councilOpen!=='boolean'||councilOpen&&!council)return null;
 const base=regionalBranches36(w,r,{experimental:true,reservoir,reservoirOpen});if(!base)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c]));
 if(council){const v=bentOverlay40(w,r.plan,reservoir,council,{experimental:true,mainOpen:r.open,branchOpen:reservoirOpen,councilOpen});if(!v)return null;
 const res=reservoirOverlay36(w,r.plan,reservoir,{experimental:true,mainOpen:r.open,branchOpen:reservoirOpen});
 const permitted=new Set(council.door.map(c=>key(c.x,c.y,c.z))),owned=new Set(res.changes.map(c=>key(c.x,c.y,c.z)));
 for(const c of v.changes){const k=key(c.x,c.y,c.z);if(edits.has(k)&&(!permitted.has(k)||!owned.has(k)))return null;edits.set(k,c);}}
 const changes=Object.freeze([...edits.values()]);if(changes.length>96000||!approachAllows33(w,r.plan,r.approach,changes,{experimental:true}))return null;
 const bounds={...base.bounds};for(const p of [r.plan,r.wing,r.archive,r.returnPlan,reservoir,council].filter(Boolean)){const q=p.bounds;bounds.L=Math.min(bounds.L,q.L);bounds.R=Math.max(bounds.R,q.R);bounds.F=Math.min(bounds.F,q.F);bounds.B=Math.max(bounds.B,q.B);bounds.minY=Math.min(bounds.minY,q.minY);bounds.maxY=Math.max(bounds.maxY,q.maxY);}
 return Object.freeze({changes,bounds:Object.freeze(bounds),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
