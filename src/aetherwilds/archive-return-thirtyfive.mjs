import {BIOMES} from './provider.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {optionalOverlay33} from './compact-optional-thirtythree.mjs';
import {archiveOverlay34} from './compact-archive-thirtyfour.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>[x,z].join(','),fail=reason=>Object.freeze({reason,plan:null}),issued=new WeakMap();
const inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B;
// Isolated axis-specific return candidate; other orientations fail closed until qualified.
export function diagnoseReturn35(w,p,wing,archive,approach,{experimental=false,side=-1,offset=2,clearance=3,width=1}={}){
 if(experimental!==true||p?.rotation!==3||![-1,1].includes(side)||![-3,-2,-1,1,2,3].includes(offset)||![3,4,5].includes(clearance)||![1,2].includes(width))return fail('boundary');
 const base=archiveOverlay34(w,p,wing,archive,{experimental:true,mainOpen:[0,1,2],branchOpen:true,archiveOpen:true});if(!base||!approachAllows33(w,p,approach,[],{experimental:true}))return fail('plan');
 const b=BIOMES.indexOf(p.biome),edge=dungeonGraph15(b).edges.find(e=>e.from===archive.edge.to&&e.to===p.roomIds[2]);if(!edge)return fail('graph');
 const a=archive.anchor,g=p.anchors[2],y=a.y,cy=y-1;if(a.y!==g.y||a.z>=p.bounds.F||wing.anchor.z>=p.bounds.F)return fail('axis');
 const track=side<0?Math.min(wing.bounds.L,archive.bounds.L)-clearance:Math.max(wing.bounds.R,archive.bounds.R)+clearance,az=a.z+offset,route=[],outside=new Map(),door=new Map(),changes=new Map();
 const push=(x,z)=>{if(!route.length||route.at(-1).x!==x||route.at(-1).z!==z)route.push({x,y,z});};
 const line=(x,z,X,Z)=>{const dx=Math.sign(X-x),dz=Math.sign(Z-z);for(;;){push(x,z);if(x===X&&z===Z)break;x+=dx;z+=dz;}};
 line(a.x,a.z,a.x,az);line(a.x,az,track,az);line(track,az,track,p.bounds.F+2);
 // Find a directly reachable gallery position, rather than tunnel through a fixture.
 const end=route.at(-1);if(base.cell(end.x,y-1,end.z)===AIR||base.cell(end.x,y,end.z)!==AIR||base.cell(end.x,y+1,end.z)!==AIR)return fail('gallery-entry');
 const belongs=(x,z)=>inside(p.bounds,x,z)||inside(wing.bounds,x,z)||inside(archive.bounds,x,z);
 for(const v of route){
  if(inside(wing.bounds,v.x,v.z))return fail('wing-overlap');
  if(belongs(v.x,v.z)){
   if(base.cell(v.x,y-1,v.z)===AIR)return fail('door-floor');
   for(let dy=0;dy<3;dy++){if(base.cell(v.x,y+dy,v.z)===AIR)continue;
    const allowed=inside(archive.bounds,v.x,v.z)&&Math.abs(v.x-(side<0?archive.bounds.L:archive.bounds.R))<=2||inside(p.bounds,v.x,v.z)&&v.z<=p.bounds.F+1;
    if(!allowed)return fail('fixture');door.set(key(v.x,y+dy,v.z),Object.freeze({x:v.x,y:y+dy,z:v.z}));}
  }else for(let dx=-width;dx<=width;dx++)for(let dz=-width;dz<=width;dz++){const x=v.x+dx,z=v.z+dz;if(!belongs(x,z))outside.set(col(x,z),{x,z});}
 }
 if(door.size<6||door.size>15||outside.size>600)return fail('extent');
 const pts=[...outside.values()],L=Math.min(...pts.map(v=>v.x)),R=Math.max(...pts.map(v=>v.x)),F=Math.min(...pts.map(v=>v.z)),B=Math.max(...pts.map(v=>v.z)),ar=w.arrival();
 if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(v.x>=L-2&&v.x<=R+2&&v.z>=F-2&&v.z<=B+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(B/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 const mat=allocation17()[b].ids.at(-1),centerline=new Set(route.map(v=>col(v.x,v.z))),put=(x,y,z,material)=>changes.set(key(x,y,z),Object.freeze({x,y,z,old:w.cell(x,y,z),material}));
 for(const v of pts){const s=w.surface(v.x,v.z);if(s.biome!==p.biome)return fail('mixed-biome');if(s.height<cy+12)return fail('cover');if(w.cell(v.x,cy+5,v.z)===AIR)return fail('roof-void');if(w.cell(v.x,cy-1,v.z)===AIR)return fail('floor-void');
 const wall=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!outside.has(col(v.x+dx,v.z+dz)))&&!centerline.has(col(v.x,v.z));
 for(let dy=0;dy<=4;dy++){const old=w.cell(v.x,cy+dy,v.z);if(old!==AIR&&old!==s.stone)return fail('non-rock');const material=dy===0||dy===4||wall?mat:AIR;if(old!==material)put(v.x,cy+dy,v.z,material);}}
 for(const v of door.values())put(v.x,v.y,v.z,AIR);
 const gz=Math.floor((az+p.bounds.F)/2),gate=[];for(let dx=-width+1;dx<=width-1;dx++)for(let dy=0;dy<3;dy++){if(!outside.has(col(track+dx,gz)))return fail('gate');if(dx===0)gate.push(Object.freeze({x:track,y:y+dy,z:gz}));else put(track+dx,y+dy,gz,mat);}
 const openChanges=Object.freeze([...changes.values()]);if(!approachAllows33(w,p,approach,openChanges,{experimental:true}))return fail('approach');
 const read=(x,y,z)=>changes.get(key(x,y,z))?.material??base.cell(x,y,z);
 for(const v of route)if(read(v.x,y-1,v.z)===AIR||read(v.x,y,v.z)!==AIR||read(v.x,y+1,v.z)!==AIR)return fail('route');
 const plan=Object.freeze({id:archive.id+':return:'+side+':'+offset+':'+clearance+':'+width,edge,route:Object.freeze(route.map(Object.freeze)),door:Object.freeze([...door.values()]),gate:Object.freeze(gate),bounds:Object.freeze({L,R,F,B,minY:cy,maxY:cy+4}),changes:openChanges.length});issued.set(plan,{w,p,wing,archive,approach,openChanges,mat});return Object.freeze({reason:'admitted',plan});
}
export function returnOverlay35(w,p,wing,archive,plan,{experimental=false,mainOpen=[],branchOpen=false,archiveOpen=false,returnOpen=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||q.p!==p||q.wing!==wing||q.archive!==archive||typeof returnOpen!=='boolean'||returnOpen&&(!archiveOpen||!branchOpen))return null;
 const base=archiveOverlay34(w,p,wing,archive,{experimental:true,mainOpen,branchOpen,archiveOpen});if(!base)return null;
 const edits=new Map(q.openChanges.map(v=>[key(v.x,v.y,v.z),v]));if(!returnOpen)for(const v of plan.gate)edits.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 const changes=Object.freeze([...edits.values()]);if(!approachAllows33(w,p,q.approach,changes,{experimental:true}))return null;
 return Object.freeze({changes,cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
