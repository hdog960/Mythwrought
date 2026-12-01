// AU2/AS4: actual packed CPU statue residency and collision geometry gated by
// a fresh canonical tombstone projection and independent physical placement authority.
// No GPU/voxel writes. The owner must consume synchronously and not retain leased buffers.
import {createStatueResidency} from '../age-of-ancients/statue-residency.mjs';
import {statueAssets} from '../age-of-ancients/statue-assets.mjs';
import {ancientCatalog} from '../age-of-ancients/catalog.mjs';
import {knownLifecycle} from '../age-of-ancients/blessing-policy.mjs';
import {inspectCanonicalAncientStatues} from './canonical-ancients-physical-projection.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const defs=new Map(ancientCatalog.map(d=>[d.slug,d])),assets=new Map(statueAssets.entries.map(d=>[d.statueId,d]));
export function createOrientedStatueResidency({world,worldKey,actorId,isCurrent,readPlacement,verifyPlacement,limit}={}){
 if(![isCurrent,readPlacement,verifyPlacement].every(f=>typeof f==='function')||typeof world?.isCurrent!=='function')throw Error('Missing physical owner');
 const residency=createStatueResidency(limit);
 let epoch=0,closed=false;
 const current=()=>!closed&&isCurrent()===true&&world.isCurrent()===true;
 async function consume(identities,visit){
  const serial=++epoch,leases=[];
  try{
   if(!current()||typeof visit!=='function'||!Array.isArray(identities)||identities.length<1||identities.length>128||new Set(identities).size!==identities.length)return false;
   const ids=[...identities],active=()=>serial===epoch&&current();
   const snapshot=await inspectCanonicalAncientStatues({world,worldKey,actorId,identities:ids,isCurrent:active});
   if(!active()||!snapshot)return false;
   const rows=[];
   for(const s of snapshot.statues){
    if(s.suppressStatue){rows.push(Object.freeze({identity:s.identity,suppressed:true,mesh:null,collisionBoxes:Object.freeze([])}));continue;}
    const parsed=knownLifecycle.parseIdentity(s.identity),def=defs.get(parsed.slug),asset=assets.get(def.statueId);
    const p=readPlacement(s.identity,snapshot);
    // Site identity alone is not natural placement: the terrain owner supplies
    // exact actual statue cell and revision plus independent verification.
    if(!p||p.identity!==s.identity||p.revision!==snapshot.revision||!same(p.scope,snapshot.scope)||!Array.isArray(p.cell)||p.cell.length!==3||!p.cell.every(Number.isSafeInteger)||p.cell[1]<-210||p.cell[1]>256||verifyPlacement(p,snapshot)!==true)return false;
    const frozen=JSON.parse(JSON.stringify(p));
    const lease=residency.acquire(def.statueId);
    if(!lease.ok)return false;
    leases.push(lease);
    const boxes=asset.collisionBoxes.map(b=>Object.freeze(b.map((v,i)=>v+frozen.cell[i%3])));
    rows.push(Object.freeze({identity:s.identity,suppressed:false,cell:Object.freeze([...frozen.cell]),mesh:lease.mesh,collisionBoxes:Object.freeze(boxes),placement:frozen}));
   }
   // Re-read the committed snapshot after all owner observations and CPU work.
   const fresh=await inspectCanonicalAncientStatues({world,worldKey,actorId,identities:ids,isCurrent:active});
   if(!active()||!same(fresh,snapshot))return false;
   for(const row of rows)if(!row.suppressed&&(!same(readPlacement(row.identity,fresh),row.placement)||verifyPlacement(row.placement,fresh)!==true))return false;
   if(!active())return false;
   const visible=Object.freeze(rows.map(({placement,...row})=>Object.freeze({...row,turn:placement?.turn??null})));
   // A synchronous callback is the only valid consumption boundary; no cache
   // of instance visibility is maintained here, and leases always release.
   return visit(visible,snapshot)===true&&active();
  }catch{return false;}finally{for(const lease of leases)lease.release();}
 }
 return Object.freeze({consume,stats:()=>residency.stats(),close(){closed=true;epoch++;return residency.close();}});
}
