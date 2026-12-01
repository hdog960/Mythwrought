import {issuedOverlay43} from './packed-staging-fortythree.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {reachableReturnPortals44,protectedReturnRoute44} from './protected-return-routing-fortyfour.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>[x,z].join(','),issued=new WeakMap(),fail=reason=>({reason,plan:null});
// Deliberately narrow: the already-open Verdant dual-return + Vault + Retreat lineage.
export function diagnoseRetreatReturn44(w,r,{experimental=false}={}){
 const root=r?.base?.base,p=r?.plan,a=r?.approach,source=r?.chamber,target=root?.council;
 if(experimental!==true||p?.biome!=='verdant-highlands'||r.variant!=='portal-chamber'||r.base?.variant!=='portal-chamber'||root?.variant!=='dual-return'||r.chamberOpen!==true||r.base.chamberOpen!==true||root.councilOpen!==true||source?.kind!=='retreat'||r.base.chamber?.kind!=='vault'||!target||!a)return fail('boundary');
 const base=issuedOverlay43(w,r);if(!base||!approachAllows33(w,p,a,[],{experimental:true}))return fail('lineage');
 const edge=dungeonGraph15(0).edges.find(e=>e.from===source.edge.to&&e.to===target.edge.to&&e.gate==='return-verified');if(!edge||source.anchor.y!==target.anchor.y)return fail('graph');
 const y=source.anchor.y,cy=y-1,mat=allocation17()[0].ids.at(-1),occupied=new Set(base.changes.map(c=>col(c.x,c.z))),protectedKeys=new Set(a.cells.map(c=>key(c.x,c.y,c.z))),rows=roomCatalog19(0);
 const shellAllows=(x,y,z,m)=>m===mat||m===w.surface(x,z).stone;
 const opts={protectedKeys,occupied,shellAllows},starts=reachableReturnPortals44(base,rows[11],source,opts),ends=reachableReturnPortals44(base,rows[7],target,opts);
 if(!starts.length||!ends.length)return {...fail('portal'),starts:starts.length,ends:ends.length};
 const ar=w.arrival(),memo=new Map(),natural=(x,z)=>{const k=col(x,z);if(memo.has(k))return memo.get(k);const s=w.surface(x,z);let ok=!occupied.has(k)&&s.biome===p.biome&&s.height>=cy+12&&w.cell(x,cy+5,z)!==AIR&&w.cell(x,cy-1,z)!==AIR&&!(Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8);
 if(ok)for(let d=0;d<=4;d++){const m=w.cell(x,cy+d,z);if(m!==AIR&&m!==s.stone||protectedKeys.has(key(x,cy+d,z)))ok=false;}
 if(ok)for(let j=Math.floor((z-2)/256);j<=Math.floor((z+2)/256);j++)for(let i=Math.floor((x-2)/256);i<=Math.floor((x+2)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)ok=false;}
 if(ok)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(v.x-x)<=2&&Math.abs(v.z-z)<=2)ok=false;
 if(ok&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))ok=false;memo.set(k,ok);return ok;};
 // Adjacent existing geometry may remain untouched but cannot be opened as part of a shoulder.
 const allowed=(x,z)=>{if(!natural(x,z))return false;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const X=x+dx,Z=z+dz;if(!occupied.has(col(X,Z))&&!natural(X,Z))return false;}return true;};
 const b=base.bounds,d=protectedReturnRoute44(starts,ends,{L:b.L-12,R:b.R+12,F:b.F-12,B:b.B+12},allowed);
 if(!d.plan)return {...d,starts:starts.length,ends:ends.length,naturalColumns:memo.size};
 const {start,end,route:external,gate:g}=d.plan,route=[...start.path,...external,...end.path.slice().reverse()],door=[...start.door,...end.door],doorKeys=new Set(door.map(v=>key(v.x,v.y,v.z))),center=new Set(external.map(v=>col(v.x,v.z))),outside=new Map(),edits=new Map();
 for(const v of external)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const x=v.x+dx,z=v.z+dz;if(occupied.has(col(x,z))){if(Math.abs(dx)+Math.abs(dz)===1)for(let dy=0;dy<3;dy++)if(base.cell(x,y+dy,z)===AIR&&!doorKeys.has(key(x,y+dy,z)))return fail('open-shoulder');continue;}outside.set(col(x,z),{x,z});}
 if(outside.size>600)return fail('corridor-cap');
 const put=(x,y,z,material)=>{const old=w.cell(x,y,z);if(old!==material||doorKeys.has(key(x,y,z)))edits.set(key(x,y,z),Object.freeze({x,y,z,old,material}));};
 for(const v of outside.values())for(let dy=0;dy<=4;dy++)put(v.x,cy+dy,v.z,dy===0||dy===4||!center.has(col(v.x,v.z))?mat:AIR);
 for(const v of door)put(v.x,v.y,v.z,AIR);
 const read=(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z);
 if(route.some((v,i)=>read(v.x,y-1,v.z)===AIR||[0,1,2].some(d=>read(v.x,y+d,v.z)!==AIR)||i>0&&Math.abs(v.x-route[i-1].x)+Math.abs(v.z-route[i-1].z)!==1))return fail('route');
 const gate=Object.freeze([0,1,2].map(d=>Object.freeze({x:g.x,y:y+d,z:g.z}))),changes=Object.freeze([...edits.values()]);
 if(!approachAllows33(w,p,a,changes,{experimental:true}))return fail('approach');
 const prior=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c]));for(const c of changes)if(prior.has(key(c.x,c.y,c.z))&&!doorKeys.has(key(c.x,c.y,c.z)))return fail('overlap');
 const plan=Object.freeze({id:source.id+':protected-return44',edge,route:Object.freeze(route.map(v=>Object.freeze({...v}))),external,door:Object.freeze(door),gate,changes:changes.length});
 issued.set(plan,{w,r,p,a,prior,changes,mat});return {reason:'admitted',plan,starts:starts.length,ends:ends.length,visited:d.visited,naturalColumns:memo.size};
}
export function retreatReturnComposite44(w,r,plan,{experimental=false,open=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.r!==r||typeof open!=='boolean')return null;const base=issuedOverlay43(w,r);if(!base||base.changes.length!==q.prior.size)return null;
 const edits=new Map();for(const c of base.changes){const k=key(c.x,c.y,c.z),old=q.prior.get(k);if(!old||old.old!==c.old||old.material!==c.material)return null;edits.set(k,c);}
 for(const c of q.changes)edits.set(key(c.x,c.y,c.z),c);if(!open)for(const v of plan.gate)edits.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 const changes=Object.freeze([...edits.values()]);if(changes.length>96000||!approachAllows33(w,q.p,q.a,changes,{experimental:true}))return null;
 const b={...base.bounds};for(const c of q.changes){b.L=Math.min(b.L,c.x);b.R=Math.max(b.R,c.x);b.F=Math.min(b.F,c.z);b.B=Math.max(b.B,c.z);b.minY=Math.min(b.minY,c.y);b.maxY=Math.max(b.maxY,c.y);}
 return Object.freeze({changes,bounds:Object.freeze(b),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
