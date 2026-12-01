import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {issuedOverlay54} from './packed-staging-fiftyfour.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),col=(x,z)=>[x,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]],inside=(b,x,z)=>x>=b.L&&x<=b.R&&z>=b.F&&z<=b.B,issued=new WeakMap(),fail=reason=>({reason,plan:null});
function root(r){let depth=0;while(['portal-chamber','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54'].includes(r?.variant)){if(++depth>8)return null;r=r.base;}return r;}
function captureBase(r,depth=0){if(!r||depth>12)return null;const base=r.base?captureBase(r.base,depth+1):null;if(r.base&&!base)return null;return Object.freeze({...r,base});}
function view(w,r){return issuedOverlay54(w,r);}
function sameBase(a,b,depth=0){if(depth>12)return false;if(!a||!b||a.variant!==b.variant||a.plan!==b.plan||a.approach!==b.approach)return false;for(const k of ['wing','archive','returnPlan','reservoir','council','workshop','observatory','interiorReturn','trialReturn','chamber'])if(a[k]!==b[k])return false;if(a.folded!==b.folded||!!a.wings!==!!b.wings||a.wings&&(a.wings.length!==b.wings.length||a.wings.some((v,i)=>v.plan!==b.wings[i].plan)))return false;return a.base||b.base?sameBase(a.base,b.base,depth+1):true;}
function chamberFor(r,id){for(let u=r,i=0;u&&i<12;u=u.base,i++)if(u.chamber?.edge.to===id)return u;return null;}
function primaryTrial(w,p,b){const row=deviceTrial23(b),anchor=p.anchors[1],view=compactOverlay33(w,p,{experimental:true,open:p.roomIds.slice(1).map((_,i)=>i)});if(!view)return null;const i=p.route.findIndex(v=>v.x===anchor.x&&v.y===anchor.y&&v.z===anchor.z);if(i<1)return null;const last=p.route[i-1],dx=anchor.x-last.x,dz=anchor.z-last.z,rz=Math.max(...row.cells.map(c=>Math.abs(c.z)))+1,rx=Math.max(...row.cells.map(c=>Math.abs(c.x)))+1;const pts=[];for(const u of [-rx,rx])for(const t of [-rz,rz])pts.push({x:anchor.x+dx*t-dz*u,z:anchor.z+dz*t+dx*u});return {id:p.id+':trial-source',edge:{to:row.id},anchor,route:[last,anchor],bounds:{L:Math.min(...pts.map(v=>v.x)),R:Math.max(...pts.map(v=>v.x)),F:Math.min(...pts.map(v=>v.z)),B:Math.max(...pts.map(v=>v.z))},row,devices:view.devices};}
export function diagnoseFoldedLevel55(w,r,{experimental=false,kind='reservoir',maxAttempts=240,cohort='lower',fold=false}={}){
 const top=root(r),p=top?.plan,a=top?.approach,b=BIOMES.indexOf(p?.biome);
 if(experimental!==true||!['lower','upper'].includes(cohort)||b<0||!['reservoir','archive','council','workshop','observatory','vault','retreat'].includes(kind)||!['compact-wing','bent-council','prismatic-composite'].includes(top?.variant)||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>480)return fail('boundary');
 const rows=roomCatalog19(b),indices={reservoir:[1,6],archive:[4,5],council:[6,7],workshop:[5,8],observatory:[8,9],vault:[7,10],retreat:[10,11]},[parentIndex,targetIndex]=indices[kind],wingFor=i=>top.wings?.find(v=>v.plan.edge.to===rows[i].id),parent=chamberFor(r,rows[parentIndex].id),source=parent?.chamber??(kind==='reservoir'?primaryTrial(w,p,b):kind==='archive'?wingFor(4)?.plan??top.base?.wing??top.wing:kind==='council'?wingFor(6)?.plan??top.reservoir:kind==='vault'?top.council:kind==='workshop'?top.base?.archive:null);
 if(!source||source.edge.to!==rows[parentIndex].id)return fail('parent');
 const base=view(w,r);if(!base||!approachAllows33(w,p,a,[],{experimental:true}))return fail('plan');
 const edge=dungeonGraph15(b).edges.find(e=>e.from===source.edge.to&&e.to===rows[targetIndex].id);if(!edge)return fail('graph');
 const o=source.anchor,y=o.y,cy=y-1,last=source.route.at(-2),fx=o.x-last.x,fz=o.z-last.z;if(Math.abs(fx)+Math.abs(fz)!==1)return fail('axis');
 const row=source.row??rows[parentIndex];const pts=row.cells.map(c=>({x:o.x+fx*c.z-fz*c.x,z:o.z+fz*c.z+fx*c.x}));const wall=source.rise!==undefined?{L:Math.min(...pts.map(v=>v.x))-1,R:Math.max(...pts.map(v=>v.x))+1,F:Math.min(...pts.map(v=>v.z))-1,B:Math.max(...pts.map(v=>v.z))+1}:source.bounds;
 const mat=allocation17()[b].ids.at(-1),target=rows[targetIndex],authored=new Map(),floors=new Set(),occupied=new Set(base.changes.map(c=>col(c.x,c.z))),reserved=new Set(a.cells.map(c=>key(c.x,c.y,c.z)));
 for(let cursor=r;cursor;cursor=cursor.base)for(const k of cursor.chamber?.footprint??[])occupied.add(k);
 if(source.devices)for(const d of source.devices)for(const v of [...d.cells,d.approach,d.interaction,{...d.approach,y:d.approach.y+1},{...d.approach,y:d.approach.y-1}])reserved.add(key(v.x,v.y,v.z));
 for(const c of (source.row??rows[parentIndex]).cells){const x=o.x+fx*c.z-fz*c.x,z=o.z+fz*c.z+fx*c.x;authored.set(key(x,cy+c.y,z),c);if(c.y===0)floors.add(col(x,z));}
 const walk=(x,z)=>inside(wall,x,z)&&base.cell(x,y-1,z)!==AIR&&[0,1,2].every(d=>base.cell(x,y+d,z)===AIR);
 if(!walk(o.x,o.z))return fail('anchor');
 const queue=[o],prev=new Map([[col(o.x,o.z),null]]),portals=new Map();
 for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of dirs){const x=v.x+dx,z=v.z+dz,k=col(x,z);if(walk(x,z)&&!prev.has(k)){prev.set(k,v);queue.push({x,y,z});}
 let door=[],tail=[],ext=null,ok=true;for(let t=1;t<=5;t++){const X=v.x+dx*t,Z=v.z+dz*t;if(!inside(wall,X,Z)){ext={x:X,y,z:Z};break;}if(base.cell(X,y-1,Z)===AIR){ok=false;break;}tail.push({x:X,y,z:Z});for(let dy=0;dy<3;dy++){const K=key(X,y+dy,Z),m=base.cell(X,y+dy,Z),c=authored.get(K);if(reserved.has(K)){ok=false;break;}if(m===AIR)continue;if(c?floors.has(col(X+dx,Z+dz)):m!==mat&&m!==w.surface(X,Z).stone){ok=false;break;}door.push({x:X,y:y+dy,z:Z});}if(!ok)break;}
 if(!ok||!ext||!door.length||door.length>12||[ -1,0,1,2,3 ].some(d=>base.changes.some(c=>c.x===ext.x&&c.z===ext.z&&c.y===y+d)))continue;
 const path=[];for(let u=v;u;u=prev.get(col(u.x,u.z)))path.push(u);path.reverse();const pk=col(ext.x,ext.z)+':'+dx+':'+dz;if(!portals.has(pk))portals.set(pk,{ext,dx,dz,door,path:[...path,...tail]});
 }}
 // A different level, not a horizontal portal search. Retain the source wall survey,
 // but evaluate disjoint XYZ envelopes and bounded supported one-cell risers.
 const rx=Math.max(...target.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...target.cells.map(c=>Math.abs(c.z)))+1,H=Math.max(...target.cells.map(c=>c.y))+1,ar=w.arrival();
 const occupied3=new Set(base.changes.map(c=>key(c.x,c.y,c.z))),memo=new Map(),reasons={};let attempts=0;
 const footprints=[{bounds:p.bounds}];
 for(let u=r,i=0;u&&i<12;i++,u=u.base)for(const q of [u.wing,u.archive,u.returnPlan,u.reservoir,u.council,u.workshop,u.observatory,u.chamber,...(u.wings??[]).map(v=>v.plan)])if(q?.bounds)footprints.push(q);
 function priorVolume(x,Y,z){return footprints.some(q=>inside(q.bounds,x,z)&&Y>=q.bounds.minY&&Y<=q.bounds.maxY&&(!q.footprint||q.footprint.includes(col(x,z))));}
 function natural(x,z,lo,hi){
 const k=[x,z,lo,hi].join(',');if(memo.has(k))return memo.get(k);let reason=null;const s=w.surface(x,z);
 if(lo< -209||hi>255)reason='height';else if(s.biome!==p.biome)reason='mixed-biome';else if(s.height<hi+8)reason='cover';else if(w.cell(x,hi+1,z)===AIR)reason='roof-void';else if(w.cell(x,lo-1,z)===AIR)reason='floor-void';else if(Math.abs(x-Math.floor(ar.x))<=8&&Math.abs(z-Math.floor(ar.z))<=8)reason='arrival';
 if(!reason)for(let Y=lo-1;Y<=hi+1;Y++){const K=key(x,Y,z),m=w.cell(x,Y,z);if(occupied3.has(K)||priorVolume(x,Y,z)||reserved.has(K)){reason='prior-volume';break;}if(m!==AIR&&m!==s.stone){reason='protected-material';break;}}
 if(!reason)for(let j=Math.floor((z-2)/256);j<=Math.floor((z+2)/256);j++)for(let i=Math.floor((x-2)/256);i<=Math.floor((x+2)/256);i++){const e=w.entrance(i,j);if(e&&x>=e.start-2&&x<=e.end+5&&z>=e.z-4&&z<=e.z+4)reason='ramp';}
 if(!reason)for(let j=Math.floor((z-2)/128);j<=Math.floor((z+2)/128);j++)for(let i=Math.floor((x-2)/128);i<=Math.floor((x+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(v.x-x)<=2&&Math.abs(v.z-z)<=2)reason='deep-route';
 if(!reason&&w.wonderSite(Math.floor(x/192),Math.floor(z/192)))reason='wonder';memo.set(k,reason);return reason;
 }
 const list=[...portals.values()],sign=cohort==='lower'?-1:1;
 for(const rise of (fold?[18,24]:[8,12,16]))for(const lead of (fold?[2,5]:[3,5]))for(const lateral of (fold?[24,-24,32,-32]:[0,8,-8]))for(const portal of list){
 if(attempts>=maxAttempts)return {...fail('budget'),portals:list.length,attempts,reasons,columns:memo.size};attempts++;
 const {ext,dx,dz}=portal,level=y+sign*rise,front=fold?lead+rise-5:lead+rise+5,center=fold?front-rz:front+rz,end=fold?center-rz:center+rz,orient=fold?-1:1;
 const at=(t,u,Y)=>({x:ext.x+dx*t-dz*u,y:Y,z:ext.z+dz*t+dx*u});
 const room=new Map(),path=[],corridor=new Map(),auth=new Map(target.cells.map(c=>[key(center+orient*c.z,lateral+orient*c.x,c.y),c.material]));let reason=null;
 outer:for(let t=Math.min(front,end);t<=Math.max(front,end);t++)for(let u=lateral-rx;u<=lateral+rx;u++){const v=at(t,u,level-1);reason=natural(v.x,v.z,level-1,level-1+H);if(reason)break outer;room.set(col(v.x,v.z),{t,u});}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 for(let t=0;t<=lead;t++)path.push(at(t,0,y));
 for(let i=1;i<=rise;i++)path.push(at(lead+i,0,y+sign*i));
 if(lateral)for(let u=Math.sign(lateral);u!==lateral+Math.sign(lateral);u+=Math.sign(lateral))path.push(at(lead+rise,u,level));
 if(fold){for(let t=lead+rise-1;t>front;t--)path.push(at(t,lateral,level));}else for(let t=lead+rise+1;t<front;t++)path.push(at(t,lateral,level));
 for(const v of path)if(!room.has(col(v.x,v.z)))corridor.set(col(v.x,v.z),v);
 for(const v of corridor.values()){reason=natural(v.x,v.z,v.y-1,v.y+3);if(reason)break;}
 if(reason){reasons[reason]=(reasons[reason]??0)+1;continue;}
 const changes=new Map(),put=(v,m)=>{if(m!==w.cell(v.x,v.y,v.z))changes.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:m}));};
 const shell=q=>w.cell(q.x,q.y,q.z)===AIR?mat:w.cell(q.x,q.y,q.z);
 const authoredFloor=new Set(target.cells.filter(c=>c.y===0).map(c=>col(center+orient*c.z,lateral+orient*c.x))),roof=H-1;
 for(const {t,u} of room.values())for(let dy=0;dy<=H;dy++){const q=at(t,u,level-1+dy),a0=auth.get(key(t,u,dy)),interior=authoredFloor.has(col(t,u)),entry=u===lateral&&(fold?t>=center:t<=center)&&dy>=1&&dy<=3;put(q,a0??(entry||interior&&dy>0&&dy<roof?AIR:shell(q)));}
 for(const v of corridor.values())for(let dy=-1;dy<=3;dy++){const q={...v,y:v.y+dy};put(q,dy===-1||dy===3?shell(q):AIR);}
 for(const v of portal.door)changes.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:AIR}));
 const route=[...portal.path,...path];for(let t=front;fold?t>=center:t<=center;t+=orient)route.push(at(t,lateral,level));
 const gate=Object.freeze([0,1,2].map(d=>Object.freeze(at(1,0,y+d)))),all=Object.freeze([...changes.values()]),read=(x,Y,z)=>changes.get(key(x,Y,z))?.material??base.cell(x,Y,z);
 if(!approachAllows33(w,p,a,all,{experimental:true})||!supportedStairRoute54(read,route)||target.cells.some(c=>{const v=at(center+orient*c.z,lateral+orient*c.x,level-1+c.y);return read(v.x,v.y,v.z)!==c.material;})){reasons.route=(reasons.route??0)+1;continue;}
 const totalKeys=new Set(base.changes.map(v=>key(v.x,v.y,v.z)));for(const v of [...all,...gate])totalKeys.add(key(v.x,v.y,v.z));if(totalKeys.size>96000){reasons['descriptor-cap']=(reasons['descriptor-cap']??0)+1;continue;}
 const pts=[...room.keys(),...corridor.keys()].map(k=>k.split(',').map(Number)),bounds=Object.freeze({L:Math.min(...pts.map(v=>v[0])),R:Math.max(...pts.map(v=>v[0])),F:Math.min(...pts.map(v=>v[1])),B:Math.max(...pts.map(v=>v[1])),minY:Math.min(y-1,level-1),maxY:Math.max(y+3,level-1+H)});
 const plan=Object.freeze({id:source.id+':folded55:'+kind+':'+[ext.x,ext.z,dx,dz,sign,rise,lead,lateral,fold?1:0].join(':'),edge,kind,anchor:Object.freeze(at(center,lateral,level)),route:Object.freeze(route.map(Object.freeze)),door:Object.freeze(portal.door.map(Object.freeze)),gate,bounds,footprint:Object.freeze([...new Set([...room.keys(),...corridor.keys()])]),changes:all.length,rise:sign*rise,folded:fold});
 const captured=captureBase(r);if(!captured)return fail('lineage');issued.set(plan,{w,p,a,base:captured,changes:all,mat});return {reason:'admitted',plan,portals:list.length,attempts,reasons,columns:memo.size};
 }
 return {...fail('no-placement'),portals:list.length,attempts,reasons,columns:memo.size};
}
// Strict discrete supported route: no teleport, diagonal, repeated cell or missing
// headroom. Both directions are independently checkable; no live actor claim.
export function supportedStairRoute54(read,route){
 if(typeof read!=='function'||!Array.isArray(route)||route.length<2||route.length>512)return false;
 const seen=new Set();
 for(let i=0;i<route.length;i++){const v=route[i];if(!v||![v.x,v.y,v.z].every(Number.isSafeInteger)||v.y< -209||v.y>254)return false;const k=key(v.x,v.y,v.z);if(seen.has(k))return false;seen.add(k);
 if(read(v.x,v.y-1,v.z)===AIR||read(v.x,v.y,v.z)!==AIR||read(v.x,v.y+1,v.z)!==AIR)return false;
 if(i){const a=route[i-1],d=v.y-a.y;if(Math.abs(v.x-a.x)+Math.abs(v.z-a.z)!==1||Math.abs(d)>1)return false;const lower=d>0?a:v;if(d&&read(lower.x,lower.y+2,lower.z)!==AIR)return false;}
 }return true;
}
export function foldedLevelOverlay55(w,r,plan,{experimental=false,open=false}={}){
 const q=issued.get(plan);if(experimental!==true||q?.w!==w||!sameBase(r,q.base)||typeof open!=='boolean')return null;
 const top=root(r),rows=top&&roomCatalog19(BIOMES.indexOf(top.plan.biome));if(!rows)return null;
 const parent=chamberFor(r,plan.edge.from),parentOpen=parent?parent.chamberOpen:plan.kind==='reservoir'?r.open.includes(0)&&r.open.includes(1):plan.kind==='archive'?(top.wings?.find(v=>v.plan.edge.to===rows[4].id)?.open??top.base?.branchOpen??top.branchOpen):plan.kind==='council'?(top.wings?.find(v=>v.plan.edge.to===rows[6].id)?.open??top.reservoirOpen):plan.kind==='vault'?top.councilOpen:plan.kind==='workshop'?top.base?.archiveOpen:false;if(open&&parentOpen!==true)return null;
 const base=view(w,r);if(!base)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c])),doors=new Set(plan.door.map(c=>key(c.x,c.y,c.z))),changes=new Map(q.changes.map(c=>[key(c.x,c.y,c.z),c]));
 if(!open)for(const v of plan.gate)changes.set(key(v.x,v.y,v.z),Object.freeze({...v,old:w.cell(v.x,v.y,v.z),material:q.mat}));
 for(const [k,c] of changes){if(edits.has(k)&&!doors.has(k))return null;edits.set(k,c);}
 const all=Object.freeze([...edits.values()]);if(all.length>96000||!approachAllows33(w,q.p,q.a,all,{experimental:true}))return null;
 const b=plan.bounds,a=base.bounds??q.p.bounds,bounds={L:Math.min(a.L,b.L),R:Math.max(a.R,b.R),F:Math.min(a.F,b.F),B:Math.max(a.B,b.B),minY:Math.min(a.minY,b.minY),maxY:Math.max(a.maxY,b.maxY)};
 for(const c of all){bounds.L=Math.min(bounds.L,c.x);bounds.R=Math.max(bounds.R,c.x);bounds.F=Math.min(bounds.F,c.z);bounds.B=Math.max(bounds.B,c.z);bounds.minY=Math.min(bounds.minY,c.y);bounds.maxY=Math.max(bounds.maxY,c.y);}
 return Object.freeze({changes:all,bounds:Object.freeze(bounds),cell:(x,Y,z)=>edits.get(key(x,Y,z))?.material??base.cell(x,Y,z)});
}
