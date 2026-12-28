import {createHash} from 'node:crypto';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {inspectAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=a=>a.join(',');
// Explicit original registered stock armorer module semantics only. No furniture or unknown role provides structural support.
const structural=new Map(Object.entries({foundation:'foundation',floor:'floor',wall:'wall','entry-frame':'column','support-pier':'column','roof':'roof','roof-purlin':'roof','roof-truss':'roof','purlin':'roof','internal-bay-separation':'wall','workroom-partition':'wall','room-divider':'wall','internal-partition':'wall'}));
const inert=new Set(['fixture','plate-rack','stock-pallet','plate-harness-rack','fitting-measure-post','stock-rack','display-pedestal']);
export function inspectAuthoredArmorerModuleRoofContact(blueprint,expectedPayloadSha256){
 const payloadSha256=blueprint&&sha(blueprint),subject={schema:'mythwrought.authored-armorer-module-roof-contact.v1',canonicalId:blueprint?.id??null,payloadSha256,grantsPlacementAuthority:false},refused=(reason,extra={})=>({...subject,state:'refused',reason,...extra});
 if(!blueprint||!expectedPayloadSha256||payloadSha256!==expectedPayloadSha256)return refused('unverified-exact-module-source');
 if(blueprint.type!=='armorer')return {...subject,state:'not-applicable',reason:'unregistered-module-roof-role-schema'};
 if(!Array.isArray(blueprint.modules)||!blueprint.modules.length)return refused('missing-authored-armorer-module-schema');
 const roleByAt=new Map(),all=new Set(),unknownRoles=new Set();let nonStructuralCells=0;const roleCounts={};
 for(const mod of blueprint.modules){if(typeof mod.role!=='string'||!Array.isArray(mod.cells))return refused('invalid-authored-armorer-module');if(!structural.has(mod.role)&&!inert.has(mod.role))unknownRoles.add(mod.role);roleCounts[mod.role]=(roleCounts[mod.role]??0)+mod.cells.length;for(const c of mod.cells){const a=c.slice(0,3),k=key(a);if(a.length!==3||!a.every(Number.isSafeInteger)||all.has(k))return refused('invalid-or-duplicate-authored-module-cell',{at:a});all.add(k);if(structural.has(mod.role))roleByAt.set(k,structural.get(mod.role));else nonStructuralCells++;}}
 if(unknownRoles.size)return refused('unresolved-structural-module-role',{unknownRoles:[...unknownRoles].sort(),roleCounts});
 let rows;try{rows=originalModuleStaticPlacements(blueprint,expectedPayloadSha256);}catch(e){return refused('unresolved-stock-module-projection',{reasonDetail:String(e.message)});}
 const byAt=new Map();for(const p of rows){const k=key(p.at);if(byAt.has(k)||!all.has(k))return refused('changed-stock-module-projection',{at:p.at});byAt.set(k,p);}if(byAt.size!==all.size)return refused('incomplete-stock-module-projection');
 const voxels=[];for(const [k,kind]of roleByAt){const p=byAt.get(k);if(!p)return refused('missing-stock-structural-module-cell',{at:k});const [x,y,z]=p.at;const material=p.asset==='builtin:stone'?'live:stone':p.asset==='builtin:wood'?'live:wood':p.asset;voxels.push({x,y,z,kind,material,orientation:p.orientation,physicalVariant:p.variant,numericId:p.numericId});}
 const projection={id:blueprint.id,voxels},projectionSha256=sha(projection),result=inspectAuthoredRoofContact(projection,projectionSha256);const info={roleCounts,authoredCells:all.size,structuralCells:voxels.length,nonStructuralCells,projectionSha256};
 if(result.state==='not-applicable')return refused('missing-authored-armorer-roof-assembly',info);
 const {state,reason,...details}=result;const {schema,canonicalId,payloadSha256:projected,grantsPlacementAuthority,...contacts}=details;
 if(state==='refused'||contacts.unresolvedStructuralCells)return refused(reason??'unresolved-stock-structural-module-geometry',{...info,...contacts});
 return {...subject,state:'verified',...info,...contacts};
}
