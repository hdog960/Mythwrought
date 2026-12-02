// S49 isolated physical alternative; does not edit original blueprint, quotas or shared assets.
import {CORE_MASONRY} from '../../block-packs/pack-1/core-masonry.mjs';
import {stoneShapeDescriptor} from '../../block-packs/pack-1/stone-shapes.mjs';
import {pack3FortifiedById} from '../../block-packs/pack-3/fortified-pieces.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {NATURAL_STONE_101_103,stoneBoxes} from '../../auto-block-catalog/biome130/stone-101-103.mjs';
const full=[0,0,0,1,1,1],EPS=1e-8;
const key=(x,y,z)=>[x,y,z].join(',');
export function wallPhysicalYaw(p,x,z){
 let best=Infinity,yaw=0;
 for(let i=1;i<p.path.length;i++){const [a,b]=p.path[i-1],[c,d]=p.path[i];const dx=x-Math.max(Math.min(a,c),Math.min(Math.max(a,c),x)),dz=z-Math.max(Math.min(b,d),Math.min(Math.max(b,d),z)),dist=dx*dx+dz*dz;if(dist<best){best=dist;yaw=a===c?1:0;}}
 return yaw;
}
export function physicalWallAsset(ref,yaw=0,variant='lower'){
 if(ref==='builtin:stone')return {boxes:[full],id:3};
 if(ref==='pack1:002')return {boxes:CORE_MASONRY.find(a=>a.roster===2).collision.boxes,id:10};
 if(['pack1:007','pack1:008','pack1:010'].includes(ref)){const id={'pack1:007':15,'pack1:008':16,'pack1:010':18}[ref];return {boxes:stoneShapeDescriptor(id,{rotation:yaw,variant}).boxes,id};}
 if(['pack3:069','pack3:070','pack3:071'].includes(ref)){const id={'pack3:069':116,'pack3:070':117,'pack3:071':118}[ref];return {boxes:pack3FortifiedById(id,yaw).collision.boxes,id};}
 if(['pack3:023','pack3:025','pack3:026'].includes(ref)){if(yaw!==0)throw Error('roof yaw unsupported');const id={'pack3:023':109,'pack3:025':111,'pack3:026':112}[ref];return {boxes:pack3RoofById(id).collision.boxes,id};}
 if(ref==='biome130:101')return {boxes:stoneBoxes(NATURAL_STONE_101_103.find(a=>a.ordinal===101),yaw),id:null};
 return null; // deliberately no substitute for unverified regional source or separately qualified crate
}
function contact(a,b){return a.some(x=>Math.abs(x[4]-1)<EPS&&b.some(y=>Math.abs(y[1])<EPS&&Math.min(x[3],y[3])-Math.max(x[0],y[0])>EPS&&Math.min(x[5],y[5])-Math.max(x[2],y[2])>EPS));}
const topFull=boxes=>boxes.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[5]===1&&b[4]===1);
const bottomFull=boxes=>boxes.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[5]===1&&b[1]===0);
// Explicit same-coordinate alternative: replace slabs in floor/deck roles with actual full
// masonry, preserve regional wall symbols; use solid core for buttress pillars and stacked
// roof underlayers only. The original source stays immutable; no automatic activation.
export function auditWallPhysical(bp,p){
 const cells=new Map(),yawCache=new Map(),shapes=new Map(),counts={sourceCells:0,sourceResolved:0,sourceUnresolved:0,sourceBoxes:0,alternateBoxes:0,changedSlabs:0,changedButtresses:0,changedRoofUnderlayers:0,verticalPairs:0,unresolvedPairs:0,sourceContacts:0,alternateContacts:0,sourceGaps:0,alternateGaps:0,improvedPairs:0,regressedPairs:0,routeSupportPositions:0,sourceFullRouteSupports:0,alternateFullRouteSupports:0,sourceStairSupports:0,alternateStairSupports:0,unresolvedRouteSupports:0,coveredPositions:0,actualFullRoofUndersides:0,stairCells:0,stairHalfRisers:0},unresolved={},byFamily={},changedByRole={},gapExamples=[];
 function shape(ref,yaw){const k=ref+'|'+yaw;if(!shapes.has(k))shapes.set(k,physicalWallAsset(ref,yaw));return shapes.get(k);}
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){const k=key(x,y,z);if(cells.has(k))throw Error('duplicate source');let yaw=0;if(['pack3:069','pack3:070','pack3:071'].includes(ref)){const t=x+','+z;if(!yawCache.has(t))yawCache.set(t,wallPhysicalYaw(p,x,z));yaw=yawCache.get(t);}if(ref==='pack1:008')yaw=0;cells.set(k,{x,y,z,ref,yaw,role:m.role});}
 for(const c of cells.values()){const a=shape(c.ref,c.yaw);c.a=a;counts.sourceCells++;const f=byFamily[c.ref]??={cells:0,resolved:0,boxes:0,yaws:{}};f.cells++;f.yaws[c.yaw]=(f.yaws[c.yaw]??0)+1;if(a){counts.sourceResolved++;counts.sourceBoxes+=a.boxes.length;f.resolved++;f.boxes+=a.boxes.length;}else{counts.sourceUnresolved++;unresolved[c.ref]=(unresolved[c.ref]??0)+1;}
 let ref=c.ref,yaw=c.yaw;if(ref==='pack1:007'&&(c.role==='floor'||c.role==='roof')){ref='pack1:002';yaw=0;counts.changedSlabs++;}
 if(ref==='pack3:071'&&c.role.includes('pillar')){ref='pack1:002';yaw=0;counts.changedButtresses++;}
 if(['pack3:023','pack3:025','pack3:026'].includes(ref)&&cells.has(key(c.x,c.y+1,c.z))){ref='pack1:002';yaw=0;counts.changedRoofUnderlayers++;}
 c.b=shape(ref,yaw);c.altRef=ref;if(ref!==c.ref)changedByRole[c.role]=(changedByRole[c.role]??0)+1;if(c.b)counts.alternateBoxes+=c.b.boxes.length;
 if(c.ref==='pack1:008'){counts.stairCells++;const b=a.boxes;if(b.length!==2||b[0].join(',')!=='0,0,0,1,0.5,1'||b[1].join(',')!=='0,0.5,0.5,1,1,1')throw Error('stair orientation drift');counts.stairHalfRisers+=2;}
 }
 const contacts=new Map();function touches(a,b){const k=a.id+'|'+b.id+'|'+JSON.stringify(a.boxes)+'|'+JSON.stringify(b.boxes);if(!contacts.has(k))contacts.set(k,contact(a.boxes,b.boxes));return contacts.get(k);}
 for(const c of cells.values()){const below=cells.get(key(c.x,c.y-1,c.z));if(!below)continue;counts.verticalPairs++;if(!c.a||!below.a||!c.b||!below.b){counts.unresolvedPairs++;continue;}const a=touches(below.a,c.a),b=touches(below.b,c.b);counts[a?'sourceContacts':'sourceGaps']++;counts[b?'alternateContacts':'alternateGaps']++;if(!a&&b)counts.improvedPairs++;if(a&&!b)counts.regressedPairs++;if(!b&&gapExamples.length<12)gapExamples.push({at:[c.x,c.y,c.z],above:c.altRef,below:below.altRef});}
 for(const q of bp.clearances)for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){const c=cells.get(key(x,q.y-1,z));counts.routeSupportPositions++;if(!c||!c.a||!c.b){counts.unresolvedRouteSupports++;continue;}if(c.ref==='pack1:008'){counts.sourceStairSupports++;counts.alternateStairSupports++;}else{if(topFull(c.a.boxes))counts.sourceFullRouteSupports++;if(topFull(c.b.boxes))counts.alternateFullRouteSupports++;}}
 for(const s of bp.spaces.filter(s=>s.kind.startsWith('covered'))){const q=s.bounds;for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){counts.coveredPositions++;const c=cells.get(key(x,q.y+3,z));if(c?.b&&bottomFull(c.b.boxes))counts.actualFullRoofUndersides++;}}
 return {id:bp.id,...counts,unresolved,byFamily,changedByRole,gapExamples,sourceUnchanged:true,livePlaced:false,saveWritten:false,physicalLoadQualified:false};
}
