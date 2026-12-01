import {issuedOverlay36} from './return-staging-thirtysix.mjs';
import {reservoirOverlay36} from './reservoir-wing-thirtysix.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function regionalBranches36(w,r,{experimental=false,reservoir,reservoirOpen=false}={}){
 if(experimental!==true||!r||!['compact-wing','compact-archive','compact-return'].includes(r.variant)||typeof reservoirOpen!=='boolean')return null;
 const base=issuedOverlay36(w,r),p=r.plan;
 if(!base||!approachAllows33(w,p,r.approach,[],{experimental:true}))return null;
 const wing=reservoirOverlay36(w,p,reservoir,{experimental:true,mainOpen:r.open,branchOpen:reservoirOpen});if(!wing)return null;
 const edits=new Map(base.changes.map(v=>[key(v.x,v.y,v.z),v]));
 // Separate branches may not claim the same construction coordinate, even with equal materials.
 for(const c of wing.changes){const k=key(c.x,c.y,c.z);if(edits.has(k)){
 // Explicit trial side door is the only overlap with the original primary overlay.
 if(!reservoir.door.some(v=>key(v.x,v.y,v.z)===k))return null;
 }edits.set(k,c);}
 const changes=Object.freeze([...edits.values()]);
 if(changes.length>96000||!approachAllows33(w,p,r.approach,changes,{experimental:true}))return null;
 const bounds={...p.bounds};for(const c of changes){bounds.L=Math.min(bounds.L,c.x);bounds.R=Math.max(bounds.R,c.x);bounds.F=Math.min(bounds.F,c.z);bounds.B=Math.max(bounds.B,c.z);bounds.minY=Math.min(bounds.minY,c.y);bounds.maxY=Math.max(bounds.maxY,c.y);}
 return Object.freeze({changes,bounds:Object.freeze(bounds),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
