import {undergroundOverlay25} from './underground-admission-twentyfive.mjs';
import {undergroundPuzzle26,caveApproach26} from './underground-puzzle-twentysix.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const LIMIT=2097152,SECTION=884736;
const key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16));
const overlap=(a,b)=>a.L<=b.R&&a.R>=b.L&&a.F<=b.B&&a.B>=b.F&&a.minY<=b.maxY&&a.maxY>=b.minY;
function preflight(w,requests,old,{byteCap,sectionCap,maxSites}){
 if(!Array.isArray(requests)||requests.length>maxSites)return {reason:'site-cap'};
 const rows=[],ids=new Set(),counts=new Map();let bytes=0;
 for(const r of requests){
 if(!r||!r.plan||!['base','closed','open'].includes(r.variant))return {reason:'invalid-plan'};
 const p=r.plan;if(ids.has(p.id))return {reason:'duplicate'};
 let o;try{o=r.variant==='base'?undergroundOverlay25(w,p,{experimental:true}):undergroundPuzzle26(w,p,{experimental:true,open:r.variant==='open'});}catch{return {reason:'invalid-plan'};}
 if(!o||o.changes.length>48000)return {reason:'invalid-plan'};
 const route=caveApproach26(w,p);if(!route)return {reason:'invalid-plan'};
 const b={...p.bounds};for(const v of route){b.L=Math.min(b.L,v.x);b.R=Math.max(b.R,v.x);b.F=Math.min(b.F,v.z);b.B=Math.max(b.B,v.z);b.minY=Math.min(b.minY,v.y-1);b.maxY=Math.max(b.maxY,v.y+1);}
 b.L--;b.R++;b.F--;b.B++;b.minY--;b.maxY++;
 if(rows.some(v=>overlap(b,v.bounds)))return {reason:'spatial-conflict'};
 // Pack cell edit descriptors, including excavated air. Not GPU faces or actual world writes.
 const palette=[...new Set(o.changes.flatMap(v=>[v.old,v.material]))].sort(),sizes=new Map();
 for(const v of o.changes){const s=section(v);sizes.set(s,(sizes.get(s)??0)+20);}
 const n=o.changes.length*20+palette.reduce((s,v)=>s+v.length*2,0);bytes+=n;
 if(bytes+(old?.bytes??0)>byteCap)return {reason:'byte-cap'};
 for(const [s,n] of sizes){const total=(counts.get(s)??0)+n;counts.set(s,total);if(total+(old?.sections.get(s)??0)>sectionCap)return {reason:'section-cap'};}
 ids.add(p.id);rows.push({id:p.id,variant:r.variant,bounds:Object.freeze(b),changes:o.changes,palette,sizes,bytes:n});
 }
 // All checks precede typed-array allocation; no partial replacement.
 const selected=rows.map(r=>{const lookup=new Map(r.palette.map((v,i)=>[v,i])),buffers=new Map([...r.sizes].map(([s,n])=>[s,new Int32Array(n/4)])),offsets=new Map();
 for(const c of r.changes){const s=section(c),i=offsets.get(s)??0;buffers.get(s).set([c.x,c.y,c.z,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(s,i+5);}
 return Object.freeze({id:r.id,variant:r.variant,bounds:r.bounds,palette:Object.freeze(r.palette),buffers:Object.freeze([...buffers].map(([id,data])=>Object.freeze({id,data}))),bytes:r.bytes});});
 return {stage:{selected:Object.freeze(selected),sections:counts,bytes}};
}
export function undergroundStaging26(w,{experimental=false,byteCap=LIMIT,sectionCap=SECTION,maxSites=8}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!Number.isSafeInteger(maxSites)||maxSites<1||maxSites>8)return null;
 let current=null,revision=0,closed=false;
 const snapshot=()=>Object.freeze({revision,closed,bytes:current?.bytes??0,sites:Object.freeze((current?.selected??[]).map(v=>Object.freeze({id:v.id,variant:v.variant,bounds:v.bounds}))),sections:Object.freeze([...(current?.sections??[])].map(([id,bytes])=>Object.freeze({id,bytes})))});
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
