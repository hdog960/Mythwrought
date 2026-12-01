import {foldedPrimaryOverlay57} from './folded-primary-fiftyseven.mjs';
import {foldedBranchOverlay59} from './folded-branches-fiftynine.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const LIMIT=2097152,SECTION=884736,freeze=Object.freeze,key=(x,y,z)=>[x,y,z].join(','),section=v=>key(Math.floor(v.x/16),Math.floor(v.y/16),Math.floor(v.z/16));
export function foldedCombined59(w,p,branches,{experimental=false,open=[]}={}){
 if(experimental!==true||!Array.isArray(branches)||branches.length!==2||branches[0]?.kind!=='crossing'||branches[1]?.kind!=='reservoir'||!Array.isArray(open)||open.some((v,i)=>v!==branches[i]?.id)||open.length>2)return null;
 const base=foldedPrimaryOverlay57(w,p,{experimental:true,open:[0,1,2]});if(!base)return null;
 const edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v])),originals=new Map(edits),baseKeys=new Set(edits.keys()),branchKeys=new Set(),branchColumns=new Set();
 for(const b of branches){const v=foldedBranchOverlay59(w,p,b,{experimental:true,open:open.includes(b.id)});if(!v)return null;const doors=new Set(b.door.map(c=>key(c.x,c.y,c.z))),local=new Set(),columns=new Set();
 for(const c of v.changes){const k=key(c.x,c.y,c.z),old=edits.get(k);if(baseKeys.has(k)&&!doors.has(k)){const original=originals.get(k);if(!original||original.old!==c.old||original.material!==c.material)return null;continue;}
 if(branchKeys.has(k)||baseKeys.has(k)&&!doors.has(k))return null;local.add(k);columns.add(c.x+','+c.z);edits.set(k,c);}
 // Conservative horizontal separation of independent changed footprints.
 if([...columns].some(k=>branchColumns.has(k)))return null;for(const k of local)branchKeys.add(k);for(const k of columns)branchColumns.add(k);
 }
 if(edits.size>96000)return null;return freeze({changes:freeze([...edits.values()]),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
export function foldedBranchStaging59(w,plan,branches,{experimental=false,byteCap=LIMIT,sectionCap=SECTION}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!Number.isSafeInteger(byteCap)||byteCap<0||byteCap>LIMIT||!Number.isSafeInteger(sectionCap)||sectionCap<0||sectionCap>SECTION||!foldedCombined59(w,plan,branches,{experimental:true}))return null;
 let current=null,revision=0,closed=false;
 const snapshot=()=>freeze({revision,closed,id:plan.id,open:current?.open??null,bytes:current?.bytes??0,sections:freeze([...(current?.sizes??[])].map(([id,bytes])=>freeze({id,bytes})))});
 const deny=reason=>freeze({ok:false,reason,state:snapshot()});
 function replace(expected,open){
 if(closed||expected!==revision||revision===Number.MAX_SAFE_INTEGER)return deny('revision');
 if(!Array.isArray(open)||open.length>2||open.some((v,i)=>v!==branches[i]?.id))return deny('gate-order');
 const view=foldedCombined59(w,plan,branches,{experimental:true,open});if(!view||view.changes.length>96000)return deny('invalid-plan');
 const seen=new Set(),sizes=new Map(),palette=[...new Set(view.changes.flatMap(v=>[v.old,v.material]))].sort();
 if(palette.length>65536)return deny('palette');
 for(const c of view.changes){const k=key(c.x,c.y,c.z);if(![c.x,c.y,c.z].every(Number.isSafeInteger)||c.y<-210||c.y>256||seen.has(k)||w.cell(c.x,c.y,c.z)!==c.old||typeof c.material!=='string')return deny('descriptor');seen.add(k);const id=section(c);sizes.set(id,(sizes.get(id)??0)+6);}
 const bytes=view.changes.length*6+palette.reduce((n,v)=>n+2*v.length,0),peakBytes=bytes+(current?.bytes??0);
 if(peakBytes>byteCap)return deny('byte-cap');
 const peakSections=freeze([...new Set([...sizes.keys(),...(current?.sizes.keys()??[])])].map(id=>freeze({id,bytes:(sizes.get(id)??0)+(current?.sizes.get(id)??0)})));
 if(peakSections.some(v=>v.bytes>sectionCap))return deny('section-cap');
 const lookup=new Map(palette.map((v,i)=>[v,i])),buffers=new Map([...sizes].map(([id,n])=>[id,new Uint16Array(n/2)])),offsets=new Map();
 for(const c of view.changes){const id=section(c),i=offsets.get(id)??0,local=(c.x-Math.floor(c.x/16)*16)+16*(c.y-Math.floor(c.y/16)*16)+256*(c.z-Math.floor(c.z/16)*16);buffers.get(id).set([local,lookup.get(c.old),lookup.get(c.material)],i);offsets.set(id,i+3);}
 current={open:freeze([...open]),sizes,bytes,palette:freeze(palette),buffers};revision++;
 return freeze({ok:true,peakBytes,peakSections,state:snapshot()});
 }
 function inspect(expected){if(closed||expected!==revision||!current)return null;return freeze({palette:current.palette,buffers:freeze([...current.buffers].map(([id,data])=>freeze({id,data:data.slice()})))});}
 function release(expected,close=false){if(closed||expected!==revision||revision===Number.MAX_SAFE_INTEGER||typeof close!=='boolean')return deny('revision');current=null;revision++;closed=close;return freeze({ok:true,state:snapshot()});}
 return freeze({snapshot,replace,inspect,release});
}
