// S49 explicit reversible physical alternative, never live, never original material acceptance.
// Original source coordinates and identities are immutable; changes are a separately reviewable material sidecar.
import {wallPhysicalYaw,physicalWallAsset} from './session49-wall-physical-alternative.mjs';
import {desertCandidate} from '../../auto-block-catalog/biome130/desert.mjs';
import {BIOME_ARCHITECTURE_094_096,physicalBoxes} from '../../auto-block-catalog/biome130/architecture-094-096.mjs';
const key=(x,y,z)=>[x,y,z].join(','),EPS=1e-8;
export function resolveRegionalWall(ref,yaw=0){
 if(ref==='biome130:006'){if(yaw!==0)throw Error('canonical desert yaw only');return {id:null,boxes:desertCandidate(ref).shape.boxes};}
 if(ref==='biome130:094')return {id:null,boxes:physicalBoxes(BIOME_ARCHITECTURE_094_096.find(a=>a.ordinal===94),yaw)};
 return physicalWallAsset(ref,yaw);
}
// Explicit proposed material policy; never label the changed symbols as original materials.
// Structural raw/insulation cells cannot be stacked with positive boundary bearing. A masonry
// structural alternative is offered pending creator review; original regional artwork remains in original.
export function* wallMaterialSidecar(bp,p){
 const map=new Map(),yawCache=new Map();
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){const k=key(x,y,z);if(map.has(k))throw Error('duplicate source');map.set(k,{x,y,z,ref,role:m.role});}
 for(const c of map.values()){
  let yaw=0;
  if(['pack3:069','pack3:070','pack3:071','biome130:094'].includes(c.ref)){const k=c.x+','+c.z;if(!yawCache.has(k))yawCache.set(k,wallPhysicalYaw(p,c.x,c.z));yaw=yawCache.get(k);}
  const above=map.has(key(c.x,c.y+1,c.z));let alternate=c.ref,why=null;
  if(c.ref==='pack1:007'&&(c.role==='floor'||c.role==='roof'))why='full-height level tread and continuous support';
  if(c.ref==='pack3:071'&&c.role.includes('pillar'))why='full-height roof bearing pillar';
  if(['pack3:023','pack3:025','pack3:026'].includes(c.ref)&&above)why='stacked roof core';
  if(c.ref==='pack3:070'&&above)why='stacked battlement bearing';
  if(['biome130:094','biome130:101'].includes(c.ref))why='regional source has no positive vertical boundary bearing; proposed full masonry core';
  if(why)alternate='pack1:002';
  yield {at:[c.x,c.y,c.z],role:c.role,sourceRef:c.ref,sourceYaw:yaw,alternateRef:alternate,alternateYaw:why?0:yaw,reason:why,variant:'lower',livePlaced:false};
 }
}
function touches(a,b){return a.some(x=>Math.abs(x[4]-1)<EPS&&b.some(y=>Math.abs(y[1])<EPS&&Math.min(x[3],y[3])-Math.max(x[0],y[0])>EPS&&Math.min(x[5],y[5])-Math.max(x[2],y[2])>EPS));}
export function qualifyWallSidecar(bp,p,cacheEvidence){
 const map=new Map(),shapes=new Map(),contactCache=new Map(),byReason={},newSourceFamilies={},unresolved={},stats={sourceCells:0,exactSourceCoordinates:0,sourceRegionalCells:0,regionalBoxes:0,sourceResolvedIncludingCache:0,changedCells:0,changedRegionalCells:0,changedBattlementCells:0,newRegionalContactPairs:0,newRegionalSourceGaps:0,newRegionalAlternateGaps:0,newBattlementContactPairs:0,newBattlementPriorGaps:0,newBattlementAlternateGaps:0,alternateVerticalPairs:0,alternateVerticalContacts:0,alternateVerticalGaps:0,unsupportedRoofSpanCells:0,crateYawAdmissions:0};
 function shape(ref,yaw,at){if(ref==='pack4:057'){if(!cacheEvidence||cacheEvidence.at.join(',')!==at.join(',')||cacheEvidence.rotation!==yaw||!cacheEvidence.allMountsSupported||!Array.isArray(cacheEvidence.collisionBoxes))throw Error('cache provenance mismatch');return {id:170,boxes:cacheEvidence.collisionBoxes};}const k=ref+'|'+yaw;if(!shapes.has(k))shapes.set(k,resolveRegionalWall(ref,yaw));return shapes.get(k);}
 for(const r of wallMaterialSidecar(bp,p)){const k=r.at.join(',');if(map.has(k))throw Error('duplicate alternate');stats.sourceCells++;const a=shape(r.sourceRef,r.sourceYaw,r.at),b=shape(r.alternateRef,r.alternateYaw,r.at);if(!a||!b){unresolved[r.sourceRef]=(unresolved[r.sourceRef]??0)+1;continue;}stats.sourceResolvedIncludingCache++;if(r.sourceRef==='pack4:057')stats.crateYawAdmissions++;
  if(['biome130:006','biome130:094'].includes(r.sourceRef)){const f=newSourceFamilies[r.sourceRef]??={cells:0,boxes:0};f.cells++;f.boxes+=a.boxes.length;}
  if(r.sourceRef.startsWith('biome130:')){stats.sourceRegionalCells++;stats.regionalBoxes+=a.boxes.length;}
  if(r.reason){stats.changedCells++;byReason[r.reason]=(byReason[r.reason]??0)+1;if(r.sourceRef.startsWith('biome130:'))stats.changedRegionalCells++;if(r.sourceRef==='pack3:070')stats.changedBattlementCells++;}
  map.set(k,{...r,a,b});
 }
 for(const m of bp.modules)for(const c of m.cells){const r=map.get(key(...c));if(!r||r.sourceRef!==c[3]||r.role!==m.role)throw Error('source coordinate/role drift');stats.exactSourceCoordinates++;}
 const check=(a,b)=>{let k=a.id+'|'+b.id+'|'+JSON.stringify(a.boxes)+'|'+JSON.stringify(b.boxes);if(!contactCache.has(k))contactCache.set(k,touches(a.boxes,b.boxes));return contactCache.get(k);};
 const gapExamples=[];
 for(const c of map.values()){const [x,y,z]=c.at,below=map.get(key(x,y-1,z));if(!below){if(c.role.includes('roof')&&c.role!=='roof')stats.unsupportedRoofSpanCells++;continue;}const alt=check(below.b,c.b);stats.alternateVerticalPairs++;stats[alt?'alternateVerticalContacts':'alternateVerticalGaps']++;if(!alt&&gapExamples.length<8)gapExamples.push({at:c.at,below:below.alternateRef,above:c.alternateRef});
  if([c.sourceRef,below.sourceRef].some(r=>r==='biome130:006'||r==='biome130:094'||r==='biome130:101')){stats.newRegionalContactPairs++;if(!check(below.a,c.a))stats.newRegionalSourceGaps++;if(!alt)stats.newRegionalAlternateGaps++;}
  if([c,below].some(r=>r.sourceRef==='pack3:070'&&r.reason)){stats.newBattlementContactPairs++;if(!check(below.a,c.a))stats.newBattlementPriorGaps++;if(!alt)stats.newBattlementAlternateGaps++;}
 }
 return {id:bp.id,...stats,byReason,newSourceFamilies,unresolved,gapExamples,materialAlternativeOnly:true,sourceUnchanged:true,livePlaced:false,saveWritten:false,physicalLoadQualified:false};
}
