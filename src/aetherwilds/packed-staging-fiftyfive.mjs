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
import {retreatReturnComposite44} from './retreat-return-fortyfour.mjs';
import {trialPortalComposite49} from './trial-portal-fortynine.mjs';
import {compactPortalComposite48} from './compact-portal-fortyeight.mjs';
import {sparsePortalComposite47} from './sparse-portal-fortyseven.mjs';
import {regionalPortalComposite46} from './regional-portal-fortysix.mjs';
import {portalChamberComposite43} from './portal-chamber-fortythree.mjs';
import {dualReturnComposite42} from './trial-return-fortytwo.mjs';
import {interiorReturnComposite41} from './interior-return-fortyone.mjs';
import {bentCouncilComposite40} from './bent-extension-forty.mjs';
import {observatoryComposite39} from './observatory-wing-thirtynine.mjs';
import {workshopComposite38} from './workshop-wing-thirtyeight.mjs';
import {prismaticComposite37} from './prismatic-wings-thirtyseven.mjs';
import {regionalComposite37} from './regional-composite-thirtyseven.mjs';
import {verticalWingOverlay54} from './vertical-wing-fiftyfour.mjs';
import {foldedLevelOverlay55} from './folded-level-fiftyfive.mjs';
const LIMIT=2097152,SECTION=884736;
const key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16));
function chamberStates(r){if(r?.variant==='retreat-return44')r=r.base;const out=[];while(['portal-chamber','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r?.variant)&&out.length<8){out.unshift(Object.freeze({id:r.chamber.id,kind:r.chamber.kind,open:r.chamberOpen}));r=r.base;}return Object.freeze(out);}
const overlap=(a,b)=>a.L<=b.R&&a.R>=b.L&&a.F<=b.B&&a.B>=b.F&&a.minY<=b.maxY&&a.maxY>=b.minY;
function preflight(w,requests,old,{byteCap,sectionCap,maxSites}){
 if(!Array.isArray(requests)||requests.length>maxSites)return {reason:'site-cap'};
 const rows=[],ids=new Set(),counts=new Map();let bytes=0;
 for(const r of requests){
 if(!r||!r.plan||!['base','closed','open','family27','family28','family29','family30','spine','compact','compact-wing','compact-archive','compact-return','folded-sanctum','regional-composite','prismatic-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant))return {reason:'invalid-plan'};
 const p=r.plan;if(ids.has(p.id))return {reason:'duplicate'};
 let o;try{o=issuedOverlay55(w,r);}catch{return {reason:'invalid-plan'};}
 if(!o||o.changes.length>96000)return {reason:'invalid-plan'};
 const compact=['compact','compact-wing','compact-archive','compact-return','folded-sanctum','regional-composite','prismatic-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant);
 const route=compact?r.approach?.path:naturalReservationPath30(w,p);if(!route)return {reason:'invalid-plan'};
 const b={...(['regional-composite','prismatic-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?o.bounds:p.bounds)};for(const q of (r.variant==='prismatic-composite'?[r.folded.bounds,...r.wings.map(v=>v.plan.bounds)]:r.variant==='compact-return'?[r.wing.bounds,r.archive.bounds,r.returnPlan.bounds]:(r.variant==='compact-archive'||r.variant==='compact-return')?[r.wing.bounds,r.archive.bounds]:r.variant==='compact-wing'||r.variant==='folded-sanctum'?[r.wing.bounds]:[])){b.L=Math.min(b.L,q.L);b.R=Math.max(b.R,q.R);b.F=Math.min(b.F,q.F);b.B=Math.max(b.B,q.B);b.minY=Math.min(b.minY,q.minY);b.maxY=Math.max(b.maxY,q.maxY);}if(compact)for(const v of r.approach.cells){b.L=Math.min(b.L,v.x);b.R=Math.max(b.R,v.x);b.F=Math.min(b.F,v.z);b.B=Math.max(b.B,v.z);b.minY=Math.min(b.minY,v.y);b.maxY=Math.max(b.maxY,v.y);}for(const v of route){b.L=Math.min(b.L,v.x);b.R=Math.max(b.R,v.x);b.F=Math.min(b.F,v.z);b.B=Math.max(b.B,v.z);b.minY=Math.min(b.minY,v.y-1);b.maxY=Math.max(b.maxY,v.y+1);}
 b.L--;b.R++;b.F--;b.B++;b.minY--;b.maxY++;
 if(rows.some(v=>overlap(b,v.bounds)))return {reason:'spatial-conflict'};
 // Pack cell edit descriptors, including excavated air. Not GPU faces or actual world writes.
 const palette=[...new Set(o.changes.flatMap(v=>[v.old,v.material]))].sort(),sizes=new Map(),unique=new Set();if(palette.length>65536)return {reason:'palette-cap'};
 for(const v of o.changes){if(![v.x,v.y,v.z].every(Number.isSafeInteger)||v.y< -210||v.y>256||typeof v.old!=='string'||typeof v.material!=='string'||unique.has(key(v.x,v.y,v.z)))return {reason:'invalid-plan'};unique.add(key(v.x,v.y,v.z));const s=section(v);sizes.set(s,(sizes.get(s)??0)+6);}
 const n=o.changes.length*6+palette.reduce((s,v)=>s+v.length*2,0);bytes+=n;
 if(bytes+(old?.bytes??0)>byteCap)return {reason:'byte-cap'};
 for(const [s,n] of sizes){const total=(counts.get(s)??0)+n;counts.set(s,total);if(total+(old?.sections.get(s)??0)>sectionCap)return {reason:'section-cap'};}
 ids.add(p.id);rows.push({id:p.id,variant:r.variant,chamberStates:['portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?chamberStates(r):null,open:r.variant==='spine'||compact?Object.freeze([...r.open]):null,branchOpen:r.variant==='compact-wing'||(r.variant==='compact-archive'||r.variant==='compact-return')?r.branchOpen:null,archiveOpen:(r.variant==='compact-archive'||r.variant==='compact-return')?r.archiveOpen:null,trialReturnOpen:r.variant==='dual-return'?r.trialReturnOpen:null,returnOpen:['compact-return','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.returnOpen:null,sanctumOpen:['folded-sanctum','prismatic-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.sanctumOpen:null,wingStates:r.variant==='prismatic-composite'?Object.freeze(r.wings.map(v=>Object.freeze({id:v.plan.id,open:v.open}))):null,workshopOpen:['workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.workshopOpen:null,observatoryOpen:['observatory-composite','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.observatoryOpen:null,reservoirOpen:['regional-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.reservoirOpen:null,councilOpen:['regional-composite','workshop-composite','observatory-composite','bent-council','interior-return','dual-return','portal-chamber','retreat-return44','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55'].includes(r.variant)?r.councilOpen:null,bounds:Object.freeze(b),changes:o.changes,palette,sizes,bytes:n});
 }
 // All checks precede typed-array allocation; no partial replacement.
 const selected=rows.map(r=>{const lookup=new Map(r.palette.map((v,i)=>[v,i])),buffers=new Map([...r.sizes].map(([s,n])=>[s,new Uint16Array(n/2)])),offsets=new Map();
 for(const c of r.changes){const s=section(c),i=offsets.get(s)??0;const local=(c.x-Math.floor(c.x/16)*16)+16*(c.y-Math.floor(c.y/16)*16)+256*(c.z-Math.floor(c.z/16)*16);buffers.get(s).set([local,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(s,i+3);}
 return Object.freeze({id:r.id,variant:r.variant,chamberStates:r.chamberStates,open:r.open,branchOpen:r.branchOpen,archiveOpen:r.archiveOpen,trialReturnOpen:r.trialReturnOpen,returnOpen:r.returnOpen,sanctumOpen:r.sanctumOpen,wingStates:r.wingStates,workshopOpen:r.workshopOpen,observatoryOpen:r.observatoryOpen,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,bounds:r.bounds,palette:Object.freeze(r.palette),buffers:Object.freeze([...buffers].map(([id,data])=>Object.freeze({id,data}))),bytes:r.bytes});});
 return {stage:{selected:Object.freeze(selected),sections:counts,bytes}};
}
export function undergroundStaging55(w,{experimental=false,byteCap=LIMIT,sectionCap=SECTION,maxSites=8}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 let current=null,revision=0,closed=false;
 const snapshot=()=>Object.freeze({revision,closed,bytes:current?.bytes??0,sites:Object.freeze((current?.selected??[]).map(v=>Object.freeze({id:v.id,variant:v.variant,chamberStates:v.chamberStates,open:v.open,branchOpen:v.branchOpen,archiveOpen:v.archiveOpen,trialReturnOpen:v.trialReturnOpen,returnOpen:v.returnOpen,sanctumOpen:v.sanctumOpen,wingStates:v.wingStates,workshopOpen:v.workshopOpen,observatoryOpen:v.observatoryOpen,reservoirOpen:v.reservoirOpen,councilOpen:v.councilOpen,bounds:v.bounds}))),sections:Object.freeze([...(current?.sections??[])].map(([id,bytes])=>Object.freeze({id,bytes})))});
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
export function issuedOverlay55(w,r){
 if(!r||!r.plan)return null;const p=r.plan;
 try{
 switch(r.variant){
 case 'retreat-return44':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?retreatReturnComposite44(w,r.base,r.retreatReturn,{experimental:true,open:r.returnOpen}):null;
 case 'folded-level55':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?foldedLevelOverlay55(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'vertical-wing54':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?verticalWingOverlay54(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'trial-portal49':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?trialPortalComposite49(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'compact-portal48':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?compactPortalComposite48(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'sparse-portal47':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?sparsePortalComposite47(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'regional-portal46':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?regionalPortalComposite46(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'portal-chamber':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?portalChamberComposite43(w,r.base,r.chamber,{experimental:true,open:r.chamberOpen}):null;
 case 'dual-return':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?dualReturnComposite42(w,r.base,r.reservoir,r.council,r.workshop,r.observatory,r.trialReturn,r.interiorReturn,{experimental:true,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,workshopOpen:r.workshopOpen,observatoryOpen:r.observatoryOpen,returnOpen:r.returnOpen,trialReturnOpen:r.trialReturnOpen}):null;
 case 'interior-return':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?interiorReturnComposite41(w,r.base,r.reservoir,r.council,r.workshop,r.observatory,r.interiorReturn,{experimental:true,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,workshopOpen:r.workshopOpen,observatoryOpen:r.observatoryOpen,returnOpen:r.returnOpen}):null;
 case 'bent-council':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?bentCouncilComposite40(w,r.base,{experimental:true,reservoir:r.reservoir,reservoirOpen:r.reservoirOpen,council:r.council,councilOpen:r.councilOpen}):null;
 case 'observatory-composite':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?observatoryComposite39(w,r.base,r.reservoir,r.council,r.workshop,r.observatory,{experimental:true,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,workshopOpen:r.workshopOpen,observatoryOpen:r.observatoryOpen}):null;
 case 'workshop-composite':return r.base?.plan===p&&r.base.approach===r.approach&&Array.isArray(r.open)&&r.open.length===r.base.open?.length&&r.open.every((v,i)=>v===r.base.open[i])?workshopComposite38(w,r.base,r.reservoir,r.council,r.workshop,{experimental:true,reservoirOpen:r.reservoirOpen,councilOpen:r.councilOpen,workshopOpen:r.workshopOpen}):null;
 case 'prismatic-composite':return prismaticComposite37(w,p,r.folded,r.approach,r.wings,{experimental:true,mainOpen:r.open,sanctumOpen:r.sanctumOpen});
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

// Decode detached inspection data only; section keys retain signed world coordinates.
export function decodeSection55(id,data,palette){
 const parts=typeof id==='string'?id.split(',').map(Number):[];if(parts.length!==3||!parts.every(Number.isSafeInteger)||!(data instanceof Uint16Array)||data.length%3||!Array.isArray(palette))return null;
 const out=[];for(let i=0;i<data.length;i+=3){const [v,old,next]=data.slice(i,i+3);if(v>=4096||old>=palette.length||next>=palette.length)return null;out.push(Object.freeze({x:parts[0]*16+v%16,y:parts[1]*16+Math.floor(v/16)%16,z:parts[2]*16+Math.floor(v/256),old:palette[old],material:palette[next]}));}return Object.freeze(out);
}
