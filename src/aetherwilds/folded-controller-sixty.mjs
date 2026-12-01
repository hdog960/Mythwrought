import {foldedPrimaryOverlay57} from './folded-primary-fiftyseven.mjs';
import {foldedCombined59} from './folded-branch-staging-fiftynine.mjs';
import {foldedDescendantOverlay60} from './folded-descendants-sixty.mjs';
import {foldedBody59,ray59,sweep59,foldedReach59} from './folded-progression-fiftynine.mjs';
import {puzzleStart22,puzzleStep22} from './puzzles-twentytwo.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
const LIMIT=2097152,SECTION=884736,AIR='aw:air',freeze=Object.freeze,key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16)),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]),finite=v=>v&&['x','y','z'].every(k=>Number.isFinite(v[k])),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),claims=new WeakMap();
export function foldedSevenOverlay60(w,p,branches,archive,{experimental=false,primary=[],open=[]}={}){
 if(experimental!==true||!Array.isArray(branches)||branches.length!==2||archive?.kind!=='archive'||archive.parentId!==branches[0]?.id||!Array.isArray(primary)||primary.length>3||primary.some((v,i)=>v!==i)||!Array.isArray(open)||open.length>3||open.some((v,i)=>v!==[...branches,archive][i]?.id)||open.length&&primary.length!==3)return null;
 const full=foldedCombined59(w,p,branches,{experimental:true,open:branches.map(v=>v.id)}),base=foldedCombined59(w,p,branches,{experimental:true,open:open.slice(0,2)}),desc=foldedDescendantOverlay60(w,p,branches,archive,{experimental:true,open:open.includes(archive.id)}),main=foldedPrimaryOverlay57(w,p,{experimental:true,open:primary});if(!full||!base||!desc||!main)return null;
 const original=new Map(full.changes.map(v=>[key(v.x,v.y,v.z),v])),edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v])),doors=new Set(archive.door.map(v=>key(v.x,v.y,v.z))),branchGates=new Set(branches.flatMap(b=>b.gate.map(v=>key(v.x,v.y,v.z))));
 for(const v of desc.changes){const k=key(v.x,v.y,v.z),old=original.get(k);if(old&&!doors.has(k)){if(old.old!==v.old||old.material!==v.material)return null;continue;}
 if(branchGates.has(k)||edits.has(k)&&!doors.has(k))return null;edits.set(k,v);}
 const mainMap=new Map(main.changes.map(v=>[key(v.x,v.y,v.z),v]));for(const g of p.gates)for(const v of g.cells){const k=key(v.x,v.y,v.z),c=mainMap.get(k);if(!c)return null;edits.set(k,c);}
 if(edits.size>96000)return null;return freeze({changes:freeze([...edits.values()]),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??w.cell(x,y,z)});
}
function stage60(w,p,branches,archive,byteCap,sectionCap){
 let current=null,revision=0;
 const snapshot=()=>freeze({revision,bytes:current?.bytes??0,sections:freeze([...(current?.sizes??[])].map(([id,bytes])=>freeze({id,bytes})))});
 function replace(expected,primary,open){
 if(expected!==revision)return null;const view=foldedSevenOverlay60(w,p,branches,archive,{experimental:true,primary,open});if(!view)return null;
 const palette=[...new Set(view.changes.flatMap(v=>[v.old,v.material]))].sort(),sizes=new Map(),seen=new Set();if(palette.length>65536)return null;
 for(const c of view.changes){const k=key(c.x,c.y,c.z);if(seen.has(k)||![c.x,c.y,c.z].every(Number.isSafeInteger)||c.y<-210||c.y>256||w.cell(c.x,c.y,c.z)!==c.old)return null;seen.add(k);const id=section(c);sizes.set(id,(sizes.get(id)??0)+6);}
 const bytes=view.changes.length*6+palette.reduce((n,v)=>n+2*v.length,0),peakBytes=bytes+(current?.bytes??0);if(peakBytes>byteCap)return null;
 const maxSection=Math.max(0,...[...new Set([...sizes.keys(),...(current?.sizes.keys()??[])])].map(id=>(sizes.get(id)??0)+(current?.sizes.get(id)??0)));if(maxSection>sectionCap)return null;
 const lookup=new Map(palette.map((v,i)=>[v,i])),buffers=new Map([...sizes].map(([id,n])=>[id,new Uint16Array(n/2)])),offsets=new Map();
 for(const c of view.changes){const id=section(c),i=offsets.get(id)??0,local=(c.x-Math.floor(c.x/16)*16)+16*(c.y-Math.floor(c.y/16)*16)+256*(c.z-Math.floor(c.z/16)*16);buffers.get(id).set([local,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(id,i+3);}
 current={bytes,sizes,palette:freeze(palette),buffers};revision++;return freeze({peakBytes,maxSection,state:snapshot()});
 }
 function inspect(expected){if(expected!==revision||!current)return null;return freeze({palette:current.palette,buffers:freeze([...current.buffers].map(([id,data])=>freeze({id,data:data.slice()})))});}
 return freeze({snapshot,replace,inspect,release(){current=null;revision++;}});
}
function supportedGate(read,g,a,b){return same(a,b)===false&&supportedStairRoute54(read,[a,g,b]);}
// Exact local branch crossings use three consecutive same-level route cells.
// At .6x1.8, the centered straight sweep occupies only these columns.
function gateWitness(before,after,route,gate){
 const j=route.findIndex(v=>same(v,gate[0]));if(j<1||j>=route.length-1)return null;
 const a=route[j-1],g=route[j],b=route[j+1];if(a.y!==g.y||b.y!==g.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z||!supportedGate(after.cell,g,a,b)||supportedGate(before.cell,g,a,b))return null;
 return {start:center(a),end:center(b)};
}
export function foldedController60(w,p,branches,archive,{experimental=false,revision=0,byteCap=LIMIT,sectionCap=SECTION}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-32||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!foldedSevenOverlay60(w,p,branches,archive,{experimental:true}))return null;
 const owned=claims.get(w)??new Set();if(owned.has(p.id)||owned.size>=128)return null;
 const bs=freeze([...branches]),all=freeze([...bs,archive]),stage=stage60(w,p,bs,archive,byteCap,sectionCap),puzzle=puzzleStart22(1,revision),first=stage.replace(0,[],[]);if(!puzzle||!first)return null;
 owned.add(p.id);claims.set(w,owned);let closed=false,current=freeze({revision,stageRevision:1,primary:freeze([]),open:freeze([]),room:0,puzzle,frontierComplete:false,peakBytes:first.peakBytes,maxSection:first.maxSection});
 return freeze({snapshot:()=>current,inspect:s=>!closed&&s===current?stage.inspect(s.stageRevision):null,advance(s,e){
 if(closed||s!==current||s.frontierComplete||!e||e.expectedRevision!==s.revision||e.expectedStageRevision!==s.stageRevision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='puzzle'){
 if(s.room!==1||s.primary.length!==1)return null;const body=foldedBody59(w,p,s.primary),d=body?.view.devices.find(v=>v.id===e.device);
 if(!d||!same(e.position,d.approach)||!finite(e.origin)||!finite(e.target)||Math.abs(e.origin.x-d.approach.x-.5)>.3||Math.abs(e.origin.z-d.approach.z-.5)>.3||e.origin.y<d.approach.y+1||e.origin.y>d.approach.y+1.8)return null;
 const hit=ray59(body,e.origin,e.target),original=deviceTrial23(1).devices.find(v=>v.id===d.id);if(!same(hit,d.interaction)||!original||e.action!==original.action)return null;
 const actual=foldedSevenOverlay60(w,p,bs,archive,{experimental:true,primary:s.primary,open:s.open});if(actual.cell(hit.x,hit.y,hit.z)!==hit.material)return null;
 const puzzle=puzzleStep22(1,s.puzzle,{...e,expectedRevision:s.puzzle.revision,room:p.roomIds[1],marker:original.marker,position:original.approach,observedMaterial:actual.cell(d.approach.x,d.approach.y-1,d.approach.z)});if(!puzzle)return null;current=freeze({...s,revision:s.revision+1,puzzle});return current;
 }
 let primary=s.primary,open=s.open,room=s.room,route,g;
 if(e.kind==='gate'){const i=primary.length;g=p.gates[i];if(!g||e.gate!==i||e.from!==g.from||e.to!==g.to||i===1&&!s.puzzle.complete)return null;primary=freeze([...primary,i]);room=i+1;route=p.route;g=g.cells;const reach=foldedReach59(w,p,primary);if(reach?.rooms.length!==i+2)return null;}
 else if(e.kind==='branch'){if(primary.length!==3)return null;const q=all[open.length];if(!q||e.branch!==q.id||e.from!==q.edge.from||e.to!==q.edge.to||q.parentId&&!open.includes(q.parentId))return null;open=freeze([...open,q.id]);route=q.route;g=q.gate;}else return null;
 const before=foldedSevenOverlay60(w,p,bs,archive,{experimental:true,primary:s.primary,open:s.open}),after=foldedSevenOverlay60(w,p,bs,archive,{experimental:true,primary,open}),witness=before&&after&&gateWitness(before,after,route,g);
 if(!witness||!same(e.start,witness.start)||!same(e.end,witness.end))return null;
 const next=stage.replace(s.stageRevision,primary,open);if(!next)return null;
 current=freeze({...s,revision:s.revision+1,stageRevision:s.stageRevision+1,primary,open,room,frontierComplete:open.length===3,peakBytes:next.peakBytes,maxSection:next.maxSection});return current;
 },close(s){if(closed||s!==current)return false;stage.release();closed=true;return true;}});
}
