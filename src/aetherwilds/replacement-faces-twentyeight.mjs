import {issuedOverlay28} from './underground-staging-twentyeight.mjs';
import {familyOverlay22} from './elevated-family-twentytwo.mjs';
const AIR='aw:air',dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],key=(x,y,z)=>[x,y,z].join(',');
function resolve(w,r){
 if(r===null)return {cell:w.cell,changes:[]};
 if(r?.variant==='surface22'){try{const o=familyOverlay22(w,r.plan,{experimental:true});return {cell:o.cell,changes:o.cells};}catch{return null;}}
 return issuedOverlay28(w,r);
}
// Local replacement preview. Enumerate both removed and newly exposed faces, including natural neighbors.
export function replacementFaces28(w,oldRequest,newRequest,{experimental=false}={}){
 if(experimental!==true||oldRequest===null&&newRequest===null)return null;
 const a=resolve(w,oldRequest),b=resolve(w,newRequest);if(!a||!b||a.changes.length+b.changes.length>192000)return null;
 const points=new Map(),changed=new Set();
 for(const v of [...a.changes,...b.changes]){if(a.cell(v.x,v.y,v.z)===b.cell(v.x,v.y,v.z))continue;changed.add(key(v.x,v.y,v.z));points.set(key(v.x,v.y,v.z),[v.x,v.y,v.z]);for(const [dx,dy,dz] of dirs){const x=v.x+dx,y=v.y+dy,z=v.z+dz;points.set(key(x,y,z),[x,y,z]);}}
 const rows=[],sections=new Set();let natural=0;
 for(const [x,y,z] of points.values()){const m=a.cell(x,y,z),n=b.cell(x,y,z);for(let face=0;face<6;face++){const [dx,dy,dz]=dirs[face],before=m!==AIR&&a.cell(x+dx,y+dy,z+dz)===AIR?m:null,after=n!==AIR&&b.cell(x+dx,y+dy,z+dz)===AIR?n:null;if(before===after)continue;
 const unchangedNatural=!changed.has(key(x,y,z))&&m===w.cell(x,y,z)&&n===m;if(unchangedNatural)natural++;sections.add(key(Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)));rows.push(Object.freeze({x,y,z,face,before,after,unchangedNatural}));}}
 return Object.freeze({rows:Object.freeze(rows),sections:Object.freeze([...sections].sort()),changedCells:changed.size,natural,requiresRendererOwner:true});
}
