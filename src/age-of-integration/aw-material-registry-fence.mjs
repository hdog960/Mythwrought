// S86 read-only registry collision preflight. No allocation or registration.
// The embedding owner must independently approve the exact source/registry/map.
// Passing preflight is NOT acceptance by VoxelWorld, Creative or persistence.
import {BLOCK_NAMES,BUILD_MATERIALS} from '../blocks.mjs';
import {BLOCK} from '../voxel.mjs';
import {MANUAL_FIVE_PACK_NUMERIC_IDS} from '../builder-assets/manual-five-pack.mjs';
import {readRegisteredSnapshot} from '../creative-integration/registry-snapshot.mjs';
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const symbol=x=>typeof x==='string'&&/^aw:[a-z0-9-]+$/.test(x);
const int=x=>Number.isInteger(x)&&x>=0&&x<=65535;
export function readAWRegistryFence(){
 const snapshot=readRegisteredSnapshot(),named=Object.keys(BLOCK_NAMES).map(Number),core=Object.values(BLOCK),manual=[...MANUAL_FIVE_PACK_NUMERIC_IDS],creative=snapshot.records.map(r=>r.id),excluded=snapshot.excluded.map(r=>r.id);
 const all=[...named,...core,...manual,...BUILD_MATERIALS,...creative,...excluded,255,65535];
 if(!all.every(int))throw Error('Unrecognized physical registry ID');
 const ids=Object.freeze([...new Set(all)].sort((a,b)=>a-b));
 return Object.freeze({creativeRevision:snapshot.revision,ids,namedCount:named.length,manualCount:manual.length,creativeCount:creative.length,excludedCount:excluded.length,completeGlobalReservation:false});
}
export function preflightAWMaterialMap({sourceCommit,symbols,mapping,registry,verifyOwner}={}){
 if(!sha(sourceCommit)||!Array.isArray(symbols)||!symbols.length||symbols.length>65535||symbols[0]!=='aw:air'||!symbols.every(symbol)||new Set(symbols).size!==symbols.length||!mapping||typeof mapping!=='object'||Array.isArray(mapping)||typeof verifyOwner!=='function')return null;
 try{
  const live=readAWRegistryFence();if(!exact(live,registry)||Object.keys(mapping).length!==symbols.length)return null;
  const blocked=new Set(live.ids),used=new Set(),rows=[];
  for(const s of symbols){if(!Object.hasOwn(mapping,s))return null;const id=mapping[s];if(!int(id)||(s==='aw:air')!==(id===0)||s!=='aw:air'&&blocked.has(id)||used.has(id))return null;used.add(id);rows.push(Object.freeze([s,id]));}
  const proposal=Object.freeze({sourceCommit,registry:live,rows:Object.freeze(rows),status:'preflight-only-unregistered'});
  if(verifyOwner(proposal)!==true||!exact(live,readAWRegistryFence())||!exact(rows,symbols.map(s=>[s,mapping[s]])))return null;
  return proposal;
 }catch{return null;}
}
