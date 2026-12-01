import {undergroundOverlay25} from './underground-admission-twentyfive.mjs';
import {undergroundPuzzle27} from './regional-underground-twentyseven.mjs';
import {familyUnderground27} from './underground-family-twentyseven.mjs';
const AIR='aw:air',dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],key=(x,y,z)=>[x,y,z].join(',');
const section=(x,y,z)=>key(Math.floor(x/16),Math.floor(y/16),Math.floor(z/16));
export function affectedFaces27(w,p,{experimental=false,variant='base'}={}){
 if(experimental!==true||!['base','closed','open','family'].includes(variant))return null;
 let view;try{view=variant==='family'?familyUnderground27(w,p,{experimental:true}):variant==='base'?undergroundOverlay25(w,p,{experimental:true}):undergroundPuzzle27(w,p,{experimental:true,open:variant==='open'});}catch{return null;}
 if(!view||view.changes.length>48000)return null;
 const points=new Map(),changed=new Set(view.changes.map(v=>key(v.x,v.y,v.z)));
 for(const v of view.changes){points.set(key(v.x,v.y,v.z),[v.x,v.y,v.z]);for(const [dx,dy,dz] of dirs){const x=v.x+dx,y=v.y+dy,z=v.z+dz;points.set(key(x,y,z),[x,y,z]);}}
 const rows=[],sections=new Set();let natural=0;
 for(const [x,y,z] of points.values()){const old=w.cell(x,y,z),next=view.cell(x,y,z);
 for(let f=0;f<6;f++){const [dx,dy,dz]=dirs[f],before=old!==AIR&&w.cell(x+dx,y+dy,z+dz)===AIR?old:null,after=next!==AIR&&view.cell(x+dx,y+dy,z+dz)===AIR?next:null;if(before===after)continue;
 const untouched=!changed.has(key(x,y,z));if(untouched)natural++;sections.add(section(x,y,z));rows.push(Object.freeze({x,y,z,face:f,before,after,untouched}));}}
 return Object.freeze({rows:Object.freeze(rows),sections:Object.freeze([...sections].sort()),natural,requiresRendererOwner:true});
}
