import {undergroundOverlay25} from './underground-admission-twentyfive.mjs';
import {undergroundPuzzle27} from './regional-underground-twentyseven.mjs';
import {familyUnderground27} from './underground-family-twentyseven.mjs';
import {familyUnderground28} from './underground-family-twentyeight.mjs';
import {familyUnderground29} from './underground-family-twentynine.mjs';
import {familyUnderground30} from './underground-family-thirty.mjs';
import {spineOverlay28} from './natural-spine-twentyeight.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
import {compactOverlay33} from './compact-spine-thirtythree.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {optionalOverlay33} from './compact-optional-thirtythree.mjs';
import {archiveOverlay34} from './compact-archive-thirtyfour.mjs';
import {foldedSanctumOverlay35} from './folded-sanctum-thirtyfive.mjs';
import {returnOverlay35} from './archive-return-thirtyfive.mjs';
import {regionalComposite37} from './regional-composite-thirtyseven.mjs';
const LIMIT=2097152,SECTION=884736;
const key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16));
const overlap=(a,b)=>a.L<=b.R&&a.R>=b.L&&a.F<=b.B&&a.B>=b.F&&a.minY<=b.maxY&&a.maxY>=b.minY;
function preflight(w,requests,old,{byteCap,sectionCap,maxSites}){
 if(!Array.isArray(requests)||requests.length>maxSites)return {reason:'site-cap'};
 const rows=[],ids=new Set(),counts=new Map();let bytes=0;
 for(const r of requests){
 if(!r||!r.plan||!['base','closed','open','family27','family28','family29','family30','spine','compact','compact-wing','compact-archive','compact-return','folded-sanctum','regional-composite'].includes(r.variant))return {reason:'invalid-plan'};
 const p=r.plan;if(ids.has(p.id))return {reason:'duplicate'};
 let o;try{o=issuedOverlay37(w,r);}catch{return {reason:'invalid-plan'};}
 if(!o||o.changes.length>96000)return {reason:'invalid-plan'};
 const compact=['compact','compact-wing','compact-archive','compact-return','folded-sanctum','regional-composite'].includes(r.variant);
 const route=compact?r.approach?.path:naturalReservationPath30(w,p);if(!route)return {reason:'invalid-plan'};
 const b={...(r.variant==='regional-composite'?o.bounds:p.bounds)};for(const q of (r.variant==='compact-return'?[r.wing.bounds,r.archive.bounds,r.returnPlan.bounds]:(r.variant==='compact-archive'||r.variant==='compact-return')?[r.wing.bounds,r.archive.bounds]:r.variant==='compact-wing'||r.variant==='folded-sanctum'?[r.wing.bounds]:[])){b.L=Math.min(b.L,q.L);b.R=Math.max(b.R,q.R);b.F=Math.min(b.F,q.F);b.B=Math.max(b.B,q.B);b.minY=Math.min(b.minY,q.minY);b.maxY=Math.max(b.maxY,q.maxY);}if(compact)for(const v of r.approach.cells){b.L=Math.min(b.L,v.x);b.R=Math.max(b.R,v.x);b.F=Math.min(b.F,v.z);b.B=Math.max(b.B,v.z);b.minY=Math.min(b.minY,v.y);b.maxY=Math.max(b.maxY,v.y);}for(const v of route){b.L=Math.min(b.L,v.x);b.R=Math.max(b.R,v.x);b.F=Math.min(b.F,v.z);b.B=Math.max(b.B,v.z);b.minY=Math.min(b.minY,v.y-1);b.maxY=Math.max(b.maxY,v.y+1);}
 b.L--;b.R++;b.F--;b.B++;b.minY--;b.maxY++;
 if(rows.some(v=>overlap(b,v.bounds)))return {reason:'spatial-conflict'};
 // Pack cell edit descriptors, including excavated air. Not GPU faces or actual world writes.
 const palette=[...new Set(o.changes.flatMap(v=>[v.old,v.material]))].sort(),sizes=new Map();
 for(const v of o.changes){const s=section(v);sizes.set(s,(sizes.get(s)??0)+20);}
 const n=o.changes.length*20+palette.reduce((s,v)=>s+v.length*2,0);bytes+=n;
 if(bytes+(old?.bytes??0)>byteCap)return {reason:'byte-cap'};
 for(const [s,n] of sizes){const total=(counts.get(s)??0)+n;counts.set(s,total);if(total+(old?.sections.get(s)??0)>sectionCap)return {reason:'section-cap'};}
 ids.add(p.id);rows.push({id:p.id,variant:r.variant,open:r.variant==='spine'||compact?Object.freeze([...r.open]):null,branchOpen:r.variant==='compact-wing'||(r.variant==='compact-archive'||r.variant==='compact-return')?r.branchOpen:null,archiveOpen:(r.variant==='compact-archive'||r.variant==='compact-return')?r.archiveOpen:null,returnOpen:r.variant==='compact-return'?r.returnOpen:null,sanctumOpen:r.variant==='folded-sanctum'?r.sanctumOpen:null,reservoirOpen:r.variant==='regional-composite'?r.reservoirOpen:null,councilOpen:r.variant==='regional-composite'?r.councilOpen:null,bounds:Object.freeze(b),changes:o.changes,palette,sizes,bytes:n});
 }
 // All checks precede typed-array allocation; no partial replacement.
 const selected=rows.map(r=>{const lookup=new Map(r.palette.map((v,i)=>[v,i])),buffers=new Map([...r.sizes].map(([s,n])=>[s,new Int32Array(n/4)])),offsets=new Map();
 for(const c of r.changes){const s=section(c),i=offsets.get(s)??0;buffers.get(s).set([c.x,c.y,c.z,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(s,i+5);}
 return Object.freeze({id:r.id,variant:r.variant,open:r.open,branchOpen:r.branchOpen,archiveOpen:r.archiveOpen,returnOpen:r.returnOpen,sanctumOpen:r.sanctumOpen,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,bounds:r.bounds,palette:Object.freeze(r.palette),buffers:Object.freeze([...buffers].map(([id,data])=>Object.freeze({id,data}))),bytes:r.bytes});});
 return {stage:{selected:Object.freeze(selected),sections:counts,bytes}};
}
export function undergroundStaging37(w,{experimental=false,byteCap=LIMIT,sectionCap=SECTION,maxSites=8}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 let current=null,revision=0,closed=false;
 const snapshot=()=>Object.freeze({revision,closed,bytes:current?.bytes??0,sites:Object.freeze((current?.selected??[]).map(v=>Object.freeze({id:v.id,variant:v.variant,open:v.open,branchOpen:v.branchOpen,archiveOpen:v.archiveOpen,returnOpen:v.returnOpen,sanctumOpen:v.sanctumOpen,reservoirOpen:v.reservoirOpen,councilOpen:v.councilOpen,bounds:v.bounds}))),sections:Object.freeze([...(current?.sections??[])].map(([id,bytes])=>Object.freeze({id,bytes})))});
 const deny=reason=>Object.freeze({ok:false,reason,state:snapshot()});
 function replace(expected,requests){
 if(closed)return deny('closed');if(expected!==revision||revision===Number.MAX_SAFE_INTEGER)return deny('revision');
 const q=preflight(w,requests,current,{byteCap,sectionCap,maxSites});if(!q.stage)return deny(q.reason);
 const old=current,peak=(old?.bytes??0)+q.stage.bytes,peakSections=[...new Set([...(old?.sections.keys()??[]),...q.stage.sections.keys()])].map(id=>Object.freeze({id,bytes:(old?.sections.get(id)??0)+(q.stage.sections.get(id)??0)}));
 current=q.stage;revision++;return Object.freeze({ok:true,peakBytes:peak,peakSections:Object.freeze(peakSections),state:snapshot()});
 }
 function release(expected,close=false){if(closed)return deny('closed');if(expected!==revision||revision===Number.MAX_SAFE_INTEGER||typeof close!=='boolean')return deny('revision');current=null;revision++;closed=close;return Object.freeze({ok:true,state:snapshot()});}
 // Detached copies for explicit inspection, not retained or counted by lifecycle.
 function inspect(expected){if(closed||expected!==revision||!current)return null;return Object.freeze(current.selected.map(v=>Object.freeze({...v,buffers:Object.freeze(v.buffers.map(b=>Object.freeze({id:b.id,data:b.data.slice()})))})));}
 return Object.freeze({snapshot,replace,release,inspect});
}
export function issuedOverlay37(w,r){
 if(!r||!r.plan)return null;const p=r.plan;
 try{
 switch(r.variant){
 case 'regional-composite':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?regionalComposite37(w,r.base,{experimental:true,reservoir:r.reservoir,reservoirOpen:r.reservoirOpen,council:r.council,councilOpen:r.councilOpen}):null;
 case 'base':return undergroundOverlay25(w,p,{experimental:true});
 case 'closed':case 'open':return undergroundPuzzle27(w,p,{experimental:true,open:r.variant==='open'});
 case 'family27':return familyUnderground27(w,p,{experimental:true});
 case 'family28':return familyUnderground28(w,p,{experimental:true});
 case 'family29':return familyUnderground29(w,p,{experimental:true});
 case 'family30':return familyUnderground30(w,p,{experimental:true});
 case 'compact':case 'compact-wing':case 'compact-archive':case 'compact-return':case 'folded-sanctum':{
 if(!Array.isArray(r.open)||!approachAllows33(w,p,r.approach,[],{experimental:true}))return null;
 const base=compactOverlay33(w,p,{experimental:true,open:r.open});if(!base||!approachAllows33(w,p,r.approach,base.changes,{experimental:true}))return null;
 if(r.variant==='compact')return base;
 const wing=r.variant==='folded-sanctum'?foldedSanctumOverlay35(w,p,r.wing,{experimental:true,mainOpen:r.open,sanctumOpen:r.sanctumOpen}):optionalOverlay33(w,p,r.wing,{experimental:true,mainOpen:r.open,branchOpen:r.branchOpen});if(!wing)return null;
 // Branch edits override only their explicitly issued overlap. Retain one descriptor per cell.
 const edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v]));for(const v of wing.changes)edits.set(key(v.x,v.y,v.z),v);
 let cell=wing.cell;if(r.variant==='compact-archive'||r.variant==='compact-return'){const a=archiveOverlay34(w,p,r.wing,r.archive,{experimental:true,mainOpen:r.open,branchOpen:r.branchOpen,archiveOpen:r.archiveOpen});if(!a)return null;for(const v of a.changes)edits.set(key(v.x,v.y,v.z),v);cell=a.cell;if(r.variant==='compact-return'){const t=returnOverlay35(w,p,r.wing,r.archive,r.returnPlan,{experimental:true,mainOpen:r.open,branchOpen:r.branchOpen,archiveOpen:r.archiveOpen,returnOpen:r.returnOpen});if(!t)return null;for(const v of t.changes)edits.set(key(v.x,v.y,v.z),v);cell=t.cell;}}
 const changes=Object.freeze([...edits.values()]);if(!approachAllows33(w,p,r.approach,changes,{experimental:true}))return null;
 return Object.freeze({changes,cell});
 }
 case 'spine':return Array.isArray(r.open)?spineOverlay28(w,p,{experimental:true,open:r.open}):null;
 default:return null;
 }
 }catch{return null;}
}
// Preflight has already authenticated the plan. Reserve the unchanged natural approach
// (bounded level walk component's longest shortest path), together with the entire envelope.
function naturalReservationPath30(w,p){
 const a=p.route?.[0];if(!a)return null;
 const inside=(x,z)=>x>=p.bounds.L&&x<=p.bounds.R&&z>=p.bounds.F&&z<=p.bounds.B;
 const walk=(x,z)=>!inside(x,z)&&w.cell(x,a.y-1,z)!=='aw:air'&&w.cell(x,a.y,z)==='aw:air'&&w.cell(x,a.y+1,z)==='aw:air';
 if(!walk(a.x,a.z))return null;
 const q=[a],seen=new Set([key(a.x,a.y,a.z)]),prev=new Map();let end=a;
 for(let i=0;i<q.length;i++){const v=q[i];if(Math.abs(v.x-a.x)+Math.abs(v.z-a.z)>Math.abs(end.x-a.x)+Math.abs(end.z-a.z))end=v;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=v.x+dx,z=v.z+dz,k=key(x,a.y,z);if(Math.abs(x-a.x)>12||Math.abs(z-a.z)>12||seen.has(k)||!walk(x,z))continue;seen.add(k);const n={x,y:a.y,z};prev.set(k,v);q.push(n);}}
 const route=[];for(let v=end;v;v=prev.get(key(v.x,v.y,v.z)))route.push(v);return route;
}
