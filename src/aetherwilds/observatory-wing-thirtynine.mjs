import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {workshopComposite38} from './workshop-wing-thirtyeight.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),fail=reason=>Object.freeze({reason,plan:null}),issued=new WeakMap();
const inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B;
// Extend an exact-issued crossing along its existing exit axis. No loop or global unlock is implied.
export function diagnoseObservatory39(w,r,reservoir,council,workshop,{experimental=false,gap=5,side=1,offset=2}={}){
 if(experimental!==true||![5,7,9].includes(gap)||![-1,1].includes(side)||![-4,-2,2,4].includes(offset))return fail('boundary');
 const p=r?.plan,wing=workshop,approach=r?.approach;if(!p||!wing||r.open?.length!==3||r.branchOpen!==true||r.archiveOpen!==true)return fail('plan');
 const base=workshopComposite38(w,r,reservoir,council,workshop,{experimental:true,reservoirOpen:true,councilOpen:!!council,workshopOpen:true});
 if(!base||!approachAllows33(w,p,approach,[],{experimental:true}))return fail('plan');
 const b=BIOMES.indexOf(p.biome),rows=roomCatalog19(b),crossing=rows[8],archive=rows[9],edge=dungeonGraph15(b).edges.find(e=>e.from===crossing.id&&e.to===archive.id);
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
 for(let t=0;t<start;t++){const v=at(t,0,1);if(base.cell(v.x,v.y-1,v.z)===AIR)return fail('crossing-floor');for(let dy=1;dy<=3;dy++){const q=at(t,0,dy);if(base.cell(q.x,q.y,q.z)===AIR)continue;if(t<rz-1)return fail('crossing-fixture');door.push(Object.freeze(q));put(q,AIR);}route.push(Object.freeze(v));}
 if(!door.length||door.length>6)return fail('door');
 for(let t=start;t<=end;t++){const inRoom=t>=center-az,W=inRoom?rw:2,h=inRoom?H:4;for(let u=-W;u<=W;u++){const v=at(t,u,0),s=w.surface(v.x,v.z);
 if([p,r.wing,r.archive,wing,r.returnPlan,reservoir,council].filter(Boolean).some(q=>inside(q.bounds,v.x,v.z)))return fail('overlap');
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
 const plan=Object.freeze({id:wing.id+':observatory:'+side+':'+offset+':'+gap,edge,door:Object.freeze(door),gate,route:Object.freeze(route.slice(0,center+1)),anchor:Object.freeze(at(center,0,1)),bounds:Object.freeze({L,R,F,B,minY:a.y-1,maxY:a.y-1+H}),changes:changes.length});
 issued.set(plan,{w,p,wing,approach,reservoir,council,archive:r.archive,primaryWing:r.wing,returnPlan:r.returnPlan,changes,mat});return Object.freeze({reason:'admitted',plan});
}
export function observatoryComposite39(w,r,reservoir,council,workshop,plan,{experimental=false,reservoirOpen=false,councilOpen=false,workshopOpen=false,observatoryOpen=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.p!==r?.plan||q.wing!==workshop||q.archive!==r.archive||q.approach!==r.approach||q.primaryWing!==r.wing||q.returnPlan!==r.returnPlan||q.reservoir!==reservoir||q.council!==council||typeof observatoryOpen!=='boolean'||observatoryOpen&&!workshopOpen)return null;
 const base=workshopComposite38(w,r,reservoir,council,workshop,{experimental:true,reservoirOpen,councilOpen,workshopOpen});if(!base)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c])),door=new Set(plan.door.map(c=>key(c.x,c.y,c.z))),changes=new Map(q.changes.map(c=>[key(c.x,c.y,c.z),c]));
 if(!observatoryOpen)for(const v of plan.gate)changes.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 for(const [k,c] of changes){if(edits.has(k)&&!door.has(k))return null;edits.set(k,c);}
 const all=Object.freeze([...edits.values()]);if(all.length>96000||!approachAllows33(w,r.plan,r.approach,all,{experimental:true}))return null;
 const a=base.bounds,b=plan.bounds,bounds=Object.freeze({L:Math.min(a.L,b.L),R:Math.max(a.R,b.R),F:Math.min(a.F,b.F),B:Math.max(a.B,b.B),minY:Math.min(a.minY,b.minY),maxY:Math.max(a.maxY,b.maxY)});
 return Object.freeze({changes:all,bounds,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
