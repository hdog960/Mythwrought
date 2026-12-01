import {BIOMES,createAetherwildsProvider} from './provider.mjs';
import {createComposedWorld} from './composed-world.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {naturalCaveCenter51} from './profile-sites-fiftytwo.mjs';
import {caveVoid} from './native-geometry.mjs';
import {regionalCave} from './regional-geometry.mjs';
import {mountedCave9} from './content-nine.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>[x,z].join(','),freeze=Object.freeze,issued=new WeakMap(),layouts=new Map();
const fail=(reason,columns=0)=>freeze({reason,columns,plan:null});
function turn(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
// Two parallel primary aisles, joined by a perpendicular corridor at the far end.
// Four original room identities; the second aisle is rotated 180 degrees, not mirrored.
export function foldedPrimaryLayout57(side=1){
 if(![-1,1].includes(side))return null;if(layouts.has(side))return layouts.get(side);
 const rows=roomCatalog19(1).slice(0,4);rows[1]=deviceTrial23(1);
 const dims=rows.map(a=>({a,rx:Math.max(...a.cells.map(c=>Math.abs(c.x)))+1,rz:Math.max(...a.cells.map(c=>Math.abs(c.z)))+1,H:Math.max(...a.cells.map(c=>c.y))+1}));
 const [a,b,c,d]=dims,spacing=Math.max(a.rx,b.rx)+Math.max(c.rx,d.rx)+9,
 z0=a.rz+1,z1=z0+a.rz+7+b.rz,z2=z1+b.rz-c.rz,z3=z2-c.rz-7-d.rz;
 const rooms=dims.map((v,i)=>({...v,x:i<2?0:side*spacing,z:[z0,z1,z2,z3][i],direction:i<2?1:-1}));
 const columns=new Map(),authored=new Map(),route=[],gates=[],devices=[],mat=allocation17()[1].ids.at(-1);
 const addCol=(x,z,H,room)=>{const k=col(x,z),old=columns.get(k);if(old&&old.room!==room)return false;columns.set(k,{x,z,H,room});return true;};
 for(let i=0;i<rooms.length;i++){const q=rooms[i];for(let z=-q.rz;z<=q.rz;z++)for(let x=-q.rx;x<=q.rx;x++)if(!addCol(q.x+q.direction*x,q.z+q.direction*z,q.H,i))return null;
 for(const v of q.a.cells){const x=q.x+q.direction*v.x,z=q.z+q.direction*v.z;authored.set(key(x,v.y,z),v.material);}
 if(i===1)for(const v of q.a.devices){const t=u=>freeze({x:q.x+q.direction*u.x,y:u.y,z:q.z+q.direction*u.z});devices.push(freeze({...v,approach:t(v.approach),interaction:t(v.interaction),cells:freeze(v.cells.map(t))}));}}
 const line=(x,z)=>{const last=route.at(-1);if(!last||last.x!==x||last.z!==z)route.push(freeze({x,y:1,z}));};
 for(let z=0;z<=z1+b.rz+5;z++)line(0,z);
 for(let x=side;x!==side*spacing+side;x+=side)line(x,z1+b.rz+5);
 for(let z=z1+b.rz+4;z>=z3;z--)line(side*spacing,z);
 const centerline=new Set(route.map(v=>col(v.x,v.z)));
 // Natural envelope is only room rectangles and one-cell corridor with untouched
 // stone or symbolic lining on its immediate side columns, not a giant rectangle.
 for(const v of route.slice(1))if(!columns.has(col(v.x,v.z)))columns.set(col(v.x,v.z),{x:v.x,z:v.z,H:4,room:-1});
 for(const v of route.slice(2))for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=v.x+dx,z=v.z+dz,k=col(x,z);if(!columns.has(k)&&!(x===0&&z===0))columns.set(k,{x,z,H:4,room:-1});}
 // Gate is on straight, one-cell wide corridor, full three-cell body height.
 const gatePoints=[{x:0,z:z0+a.rz+3},{x:side*Math.floor(spacing/2),z:z1+b.rz+5},{x:side*spacing,z:z2-c.rz-3}];
 for(let i=0;i<gatePoints.length;i++){const v=gatePoints[i];if(!centerline.has(col(v.x,v.z))||columns.get(col(v.x,v.z))?.room!==-1)return null;gates.push(freeze({id:i,from:rooms[i].a.id,to:rooms[i+1].a.id,cells:freeze([1,2,3].map(y=>freeze({...v,y})))}));}
 const cells=[];
 for(const v of columns.values()){if(v.x===0&&v.z===0)continue;const q=rooms[v.room],inside=q&&Math.abs(v.x-q.x)<q.rx&&Math.abs(v.z-q.z)<q.rz;
 for(let y=0;y<=v.H;y++){const k=key(v.x,y,v.z),original=authored.get(k),line=centerline.has(col(v.x,v.z)),material=original??(y===0||y===v.H||!inside&&!line?mat:AIR);cells.push(freeze({x:v.x,y,z:v.z,material}));}}
 const map=new Map(cells.map(v=>[key(v.x,v.y,v.z),v.material]));
 if(cells.length>96000||route.slice(1).some(v=>map.get(key(v.x,0,v.z))===AIR||map.get(key(v.x,1,v.z))!==AIR||map.get(key(v.x,2,v.z))!==AIR)||[...authored].some(([k,v])=>map.get(k)!==v))return null;
 const out=freeze({side,roomIds:freeze(rooms.map(q=>q.a.id)),anchors:freeze(rooms.map(q=>freeze({x:q.x,y:1,z:q.z,direction:q.direction}))),route:freeze(route),gates:freeze(gates),devices:freeze(devices),cells:freeze(cells),columns:freeze([...columns.values()].filter(v=>v.x!==0||v.z!==0).map(freeze)),authoredCount:authored.size,span:freeze({width:spacing+Math.max(a.rx,b.rx)+Math.max(c.rx,d.rx)+1,length:Math.max(...rooms.map(q=>q.z+q.rz),z1+b.rz+6)-Math.min(0,...rooms.map(q=>q.z-q.rz))+1})});layouts.set(side,out);return out;
}
export function diagnoseFoldedPrimary57(w,x,y,z,{experimental=false,rotation=0,side=1}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||![x,y,z,rotation].every(Number.isSafeInteger)||rotation<0||rotation>3||y< -150||y> -25||Math.abs(x)>1e7||Math.abs(z)>1e7)return fail('boundary');
 const q=foldedPrimaryLayout57(side);if(!q)return fail('layout');if(w.surface(x,z).biome!==BIOMES[1])return fail('biome');if(w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR||w.cell(x,y-1,z)===AIR)return fail('anchor');
 const t=v=>{const [u,s]=turn(v.x,v.z,rotation);return {x:x+u,y:y-1+v.y,z:z+s};},columns=q.columns.map(v=>({...t({...v,y:1}),H:v.H})),ar=w.arrival();
 let count=0;
 // Same per-column terrain protections as the existing candidate; the protected
 // natural path/approach is reserved separately and never edited.
 for(const v of columns){const X=v.x,Z=v.z,s=w.surface(X,Z);count++;
 if(s.biome!==BIOMES[1])return fail('mixed-biome',count);if(s.height<y-1+v.H+8)return fail('cover',count);
 if(w.cell(X,y+v.H,Z)===AIR)return fail('roof-void',count);if(w.cell(X,y-2,Z)===AIR)return fail('floor-void',count);
 if(Math.abs(X-Math.floor(ar.x))<=8&&Math.abs(Z-Math.floor(ar.z))<=8)return fail('arrival',count);
 for(let j=Math.floor((Z-4)/256);j<=Math.floor((Z+4)/256);j++)for(let i=Math.floor((X-5)/256);i<=Math.floor((X+5)/256);i++){const e=w.entrance(i,j);if(e&&X>=e.start-2&&X<=e.end+5&&Z>=e.z-4&&Z<=e.z+4)return fail('ramp',count);}
 for(let j=Math.floor((Z-2)/128);j<=Math.floor((Z+2)/128);j++)for(let i=Math.floor((X-2)/128);i<=Math.floor((X+2)/128);i++)for(const u of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(u.x-X)<=2&&Math.abs(u.z-Z)<=2)return fail('deep-route',count);
 if(w.wonderSite(Math.floor(X/192),Math.floor(Z/192)))return fail('wonder',count);}
 const footprint=new Set(columns.map(v=>col(v.x,v.z))),walk=v=>!footprint.has(col(v.x,v.z))&&w.cell(v.x,y-1,v.z)!==AIR&&w.cell(v.x,y,v.z)===AIR&&w.cell(v.x,y+1,v.z)===AIR;
 const start={x,y,z},queue=[start],prev=new Map([[col(x,z),null]]);let far=start;
 for(let i=0;i<queue.length;i++){const v=queue[i];if(Math.abs(v.x-x)+Math.abs(v.z-z)>Math.abs(far.x-x)+Math.abs(far.z-z))far=v;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y,z:v.z+dz},k=col(n.x,n.z);if(Math.abs(n.x-x)>12||Math.abs(n.z-z)>12||prev.has(k)||!walk(n))continue;prev.set(k,v);queue.push(n);}}
 const approach=[];for(let v=far;v;v=prev.get(col(v.x,v.z)))approach.push(freeze(v));if(approach.length<5)return fail('approach',count);
 const changes=new Map();for(const v of q.cells){const p=t(v),old=w.cell(p.x,p.y,p.z),s=w.surface(p.x,p.z);if(old!==AIR&&old!==s.stone)return fail('protected-material',count);if(old!==v.material)changes.set(key(p.x,p.y,p.z),freeze({...p,old,material:v.material}));}
 const gateCells=q.gates.map(g=>freeze({...g,cells:freeze(g.cells.map(v=>freeze(t(v))))})),allKeys=new Set([...changes.keys(),...gateCells.flatMap(g=>g.cells.map(v=>key(v.x,v.y,v.z)))]);
 if(allKeys.size>96000)return fail('descriptor-cap',count);
 const route=freeze(q.route.map(v=>freeze(t(v)))),read=(X,Y,Z)=>changes.get(key(X,Y,Z))?.material??w.cell(X,Y,Z);
 if(route.some(v=>read(v.x,v.y-1,v.z)===AIR||read(v.x,v.y,v.z)!==AIR||read(v.x,v.y+1,v.z)!==AIR))return fail('route',count);
 const plan=freeze({id:'aw:folded-primary57:'+w.metadata.seed+':'+[x,y,z,rotation,side].join(':'),biome:BIOMES[1],rotation,side,roomIds:q.roomIds,anchors:freeze(q.anchors.map(v=>freeze({...t(v),direction:v.direction}))),route,approach:freeze(approach),gates:freeze(gateCells),devices:freeze(q.devices.map(v=>freeze({...v,approach:freeze(t(v.approach)),interaction:freeze(t(v.interaction)),cells:freeze(v.cells.map(u=>freeze(t(u))))}))),changes:changes.size});
 issued.set(plan,{w,changes,mat:allocation17()[1].ids.at(-1)});return freeze({reason:'admitted',columns:count,plan});
}
export function foldedPrimaryOverlay57(w,p,{experimental=false,open=[]}={}){
 const q=issued.get(p);if(experimental!==true||q?.w!==w||!Array.isArray(open)||open.length>3||new Set(open).size!==open.length||open.some(i=>!Number.isInteger(i)||i<0||i>2))return null;
 const changes=new Map(q.changes);for(const g of p.gates)if(!open.includes(g.id))for(const v of g.cells)changes.set(key(v.x,v.y,v.z),freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 if(changes.size>96000)return null;return freeze({changes:freeze([...changes.values()]),cell:(x,y,z)=>changes.get(key(x,y,z))?.material??w.cell(x,y,z),gates:p.gates,devices:p.devices});
}
// New seed cohort, no old horizontal profile or portal attempts. Natural cave
// floor candidates are bounded before any complete folded-envelope assessment.
export function surveyFoldedPrimary57({experimental=false,maxCenters=384,maxAttempts=480}={}){
 if(experimental!==true||!Number.isSafeInteger(maxCenters)||maxCenters<1||maxCenters>384||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>480)return null;
 const stats={centers:0,biomeCenters:0,floors:0,attempts:0,columns:0,reasons:{}},records=[];
 outer:for(const seed of [3810,3811]){const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base,{expandedMorphology:true}),s=w.metadata.seed;
 for(let radius=0;radius<=14;radius++)for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;if(stats.centers>=maxCenters)break outer;stats.centers++;const c=naturalCaveCenter51(s,i,j);if(w.surface(c.x,c.z).biome!==BIOMES[1])continue;stats.biomeCenters++;
 for(const [dx,dz] of [[0,0],[10,0],[-10,0],[0,10],[0,-10],[10,10],[-10,-10]]){const x=c.x+dx,z=c.z+dz,surf=w.surface(x,z);if(surf.biome!==BIOMES[1])continue;const shape=y=>caveVoid(s,x,y,z,surf.height)||regionalCave(s,x,y,z,BIOMES[1],surf.height)||mountedCave9(s,x,y,z,surf.height,base.surface);
 for(let y=c.y-18;y<=c.y+3;y++){if(shape(y-1)||!shape(y)||!shape(y+1)||w.cell(x,y-1,z)===AIR||w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR)continue;stats.floors++;
 for(let rotation=0;rotation<4;rotation++)for(const side of [1,-1]){if(stats.attempts>=maxAttempts)break outer;stats.attempts++;const d=diagnoseFoldedPrimary57(w,x,y,z,{experimental:true,rotation,side});stats.columns+=d.columns;stats.reasons[d.reason]=(stats.reasons[d.reason]??0)+1;if(d.plan){records.push(freeze({seed,x,y,z,rotation,side,w,plan:d.plan}));break outer;}}
 }}}}
 return freeze({stats:freeze(stats),records:freeze(records)});
}
