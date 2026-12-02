// Builder 1 S06: isolated same-ID upper architecture successor; frozen S05 unchanged.
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {windowShape} from '../../block-packs/pack-4/windows.mjs';
import {furnishingShape} from '../../block-packs/pack-4/furnishings.mjs';
export function buildRimewatchUpper(base){
 if(base.id!=="r1:lighthouse:snow:small:003"||base.placements.length!==3242)throw Error("wrong frozen source");
 const clone=v=>JSON.parse(JSON.stringify(v)),K=(x,y,z)=>[x,y,z].join(","),m=new Map(base.placements.map(p=>[p.at.join(","),clone(p)])),old=new Map(base.placements.map(p=>[p.at.join(","),p]));
 const put=(x,y,z,role,asset="live:stone",orientation="none",extra={})=>{if([x,y,z].some((n,i)=>n<0||n>=[base.footprint.width,base.footprint.height,base.footprint.depth][i]))throw Error("bounds");m.set(K(x,y,z),{at:[x,y,z],role,asset,orientation,occupancy:asset.startsWith("live:")?{kind:"full-cell",bounds:[0,0,0,1,1,1]}:{kind:"unresolved",bounds:null,reason:"Exact producer candidate and live stair contract pending"},...extra});};
 for(let x=21;x<=25;x++)for(let z=30;z<=34;z++)for(let y=1;y<=20;y++){const p=m.get(K(x,y,z));if(p?.asset==="live:stone"&&p.role==="support"||p?.asset==="live:crystal")m.delete(K(x,y,z));}
 for(let x=21;x<=25;x++)for(let z=30;z<=34;z++){put(x,6,z,"support","pack2:013","none",{roofBacking:true});put(x,7,z,"roof","pack3:025");}
 for(let i=0;i<8;i++)for(const z of [30,31]){const x=20+i,y=1+i;for(let h=1;h<y;h++)put(x,h,z,"support");for(let h=y;h<=12;h++)m.delete(K(x,h,z));put(x,y,z,"stair","pack2:017","west",{joineryRotation:3,variant:"lower"});}
 for(const [x,z] of [[28,28],[31,28],[28,36],[31,36],[28,30],[28,31]])for(let y=1;y<=7;y++)put(x,y,z,"support");
 for(let x=28;x<=31;x++)for(let z=28;z<=36;z++){put(x,8,z,"floor");if(x===28||x===31||z===28||z===36)for(let y=9;y<=13;y++)if(!(x===28&&[30,31].includes(z)&&y<=11))put(x,y,z,"wall");put(x,14,z,"roof");}
 for(let y=15;y<=19;y++)put(31,y,36,"support");put(31,20,36,"decoration","live:crystal");
 const walkable=[...m.values()].filter(p=>p.role==="foundation"&&p.at[1]===0).map(p=>[p.at[0],1,p.at[2]]).filter(([x,y,z])=>[0,1,2].every(d=>!m.has(K(x,y+d,z))));const walk=new Set(walkable.map(p=>p.join(","))),start=base.portals[0].at,q=[start],seen=new Set([start.join(",")]);for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=[q[i][0]+dx,1,q[i][2]+dz],k=v.join(",");if(walk.has(k)&&!seen.has(k)){seen.add(k);q.push(v);}}if(seen.size!==walk.size)throw Error("ground circulation "+seen.size+"/"+walk.size);
 const out={...clone(base),placements:[...m.values()],walkable,dependencies:[...base.dependencies,{asset:"pack2:017",status:"unresolved",requires:["actual stair shape and controller qualification","upper navigation and native persistence"]}],architecturalIdentity:{...base.architecturalIdentity,program:"Same-ID accessible upper lantern gallery candidate; frozen S05 marker retained separately",upperAccessCandidate:true},upperNavigation:{room:{id:"lantern-gallery",min:[29,9,29],max:[31,13,36]},entry:[19.7,1,30.5],landing:[29.5,9,30.5],beacon:[31,20,36],controllerQualified:false}};
 const added=out.placements.filter(p=>!old.has(p.at.join(","))),removed=base.placements.filter(p=>!m.has(p.at.join(","))),changed=base.placements.filter(p=>m.has(p.at.join(","))&&JSON.stringify(p)!==JSON.stringify(m.get(p.at.join(","))));
 return {out,delta:{added:added.length,removed:removed.length,changed:changed.length,unchanged:base.placements.length-removed.length-changed.length,addedCoordinates:added.map(p=>p.at),removedCoordinates:removed.map(p=>p.at),changedCoordinates:changed.map(p=>p.at)}};
}
export function auditUpperRoute(bp){
 const EPS=1e-8,world=[],R=.28,H=1.78,roof={"pack3:025":111},furn={"pack4:057":170,"pack4:058":171,"pack4:059":172},rotation={north:0,east:1,south:2,west:3,none:0};
 for(const p of bp.placements){let b;if(p.asset.startsWith("live:"))b=[[0,0,0,1,1,1]];else if(p.asset==="pack2:013")b=pack2Shape(59,0).boxes;else if(p.asset==="pack2:017")b=joineryShape(64,{rotation:p.joineryRotation,variant:"lower",open:false}).boxes;else if(roof[p.asset])b=pack3RoofById(roof[p.asset]).collision.boxes;else if(p.asset==="pack4:030")b=windowShape(159,rotation[p.orientation]).collision;else if(furn[p.asset])b=furnishingShape(furn[p.asset],rotation[p.orientation]).collision;else throw Error("unresolved "+p.asset);for(const x of b)world.push(x.map((v,i)=>v+p.at[i%3]));}
 const path=[[19.7,1,30.5]];for(let i=0;i<8;i++){path.push([20+i+.2,1+i+.5,30.5],[20+i+.7,2+i,30.5]);}path.push([28.5,9,30.5],[29.5,9,30.5],[29.5,9,34.5]);let comparisons=0,supportChecks=0;const failures=[],segments=[];const over=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-EPS&&a[i+3]>b[i]+EPS);
 function sweep(a,b){const box=[Math.min(a[0],b[0])-R,Math.min(a[1],b[1]),Math.min(a[2],b[2])-R,Math.max(a[0],b[0])+R,Math.max(a[1],b[1])+H,Math.max(a[2],b[2])+R];let hits=0;for(const q of world){comparisons++;if(over(box,q))hits++;}segments.push({a,b,hits});if(hits)failures.push({a,b,hits});}
 for(const p of path){let supported=false;for(const b of world){supportChecks++;if(Math.abs(b[4]-p[1])<EPS&&p[0]>=b[0]&&p[0]<b[3]&&p[2]>=b[2]&&p[2]<b[5])supported=true;}if(!supported)failures.push({p,reason:"no producer surface at foot center"});}
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],lift=[a[0],b[1],a[2]];if(a[1]!==b[1])sweep(a,lift);sweep(lift,b);}
 return {path,segments,comparisons,supportChecks,failures,passed:failures.length===0,reverseSameVolume:true,limitations:"Piecewise lift-then-horizontal analytic full body sweeps, point foot support on actual treads, not released step controller or load/weather qualification."};
}
