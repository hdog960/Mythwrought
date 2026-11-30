import {regionalBranches36} from './regional-branches-thirtysix.mjs';
import {councilOverlay37} from './council-wing-thirtyseven.mjs';
import {reservoirOverlay36} from './reservoir-wing-thirtysix.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function regionalComposite37(w,r,{experimental=false,reservoir,reservoirOpen=false,council=null,councilOpen=false}={}){
 if(experimental!==true||typeof councilOpen!=='boolean'||councilOpen&&!council)return null;
 const base=regionalBranches36(w,r,{experimental:true,reservoir,reservoirOpen});if(!base)return null;
 const edits=new Map(base.changes.map(c=>[key(c.x,c.y,c.z),c]));
 if(council){const v=councilOverlay37(w,r.plan,reservoir,council,{experimental:true,mainOpen:r.open,branchOpen:reservoirOpen,councilOpen});if(!v)return null;
 const res=reservoirOverlay36(w,r.plan,reservoir,{experimental:true,mainOpen:r.open,branchOpen:reservoirOpen});
 const permitted=new Set(council.door.map(c=>key(c.x,c.y,c.z))),owned=new Set(res.changes.map(c=>key(c.x,c.y,c.z)));
 for(const c of v.changes){const k=key(c.x,c.y,c.z);if(edits.has(k)&&(!permitted.has(k)||!owned.has(k)))return null;edits.set(k,c);}}
 const changes=Object.freeze([...edits.values()]);if(changes.length>96000||!approachAllows33(w,r.plan,r.approach,changes,{experimental:true}))return null;
 const bounds={...base.bounds};for(const p of [r.plan,r.wing,r.archive,r.returnPlan,reservoir,council].filter(Boolean)){const q=p.bounds;bounds.L=Math.min(bounds.L,q.L);bounds.R=Math.max(bounds.R,q.R);bounds.F=Math.min(bounds.F,q.F);bounds.B=Math.max(bounds.B,q.B);bounds.minY=Math.min(bounds.minY,q.minY);bounds.maxY=Math.max(bounds.maxY,q.maxY);}
 return Object.freeze({changes,bounds:Object.freeze(bounds),cell:(x,y,z)=>edits.get(key(x,y,z))?.material??base.cell(x,y,z)});
}
