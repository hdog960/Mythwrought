// Detached first-road preview only. A material match can trigger inspection,
// but cannot authorize a removal. Only an intact source above the platform
// can supply space. All support and paving checks still read original ground.
import { BLOCK } from '../../src/voxel.mjs';
import { ENVIRONMENT_GROUND as G } from '../../src/environment-ground.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { inspectSnowParcelDecoration, openSnowParcelDecoration } from '../../src/civilization/settlement-snow-decoration.mjs';
import { inspectSettlementSnowPowder, inspectSnowTreeSourceCell } from '../../src/civilization/terrain-preparation-protection.mjs';

const needle=id=>id===G.snowyNeedles||id===G.coldNeedles;
export const snowCoverMaterial=id=>id===271||needle(id);
const fail=(reason,at)=>({ok:false,reason,at});
const owners=['manual14','pack3','pack5'];

export function inspectInitialSnowCover({world,site,before,footprint,padY,clearHeight,reservedAt,current}) {
  const {min:[x,z],max:[u,v]}=footprint;
  const inside=(a,b,c)=>a>=x-1&&a<=u&&c>=z-1&&c<=v&&b>padY&&b<=padY+clearHeight;
  if(!current()||site.biome!=='snow'||site.classification!=='village'||world.base.authoredTerrain||
    world.edits.size||world.base.edits.size||world.pack2Cells.size||world.manual14Layer?.world!==world||
    world.manual14Layer.size()!==0||world.pack3Runtime.size()!==0||world.pack5Layer.snapshot().entries.length!==0||
    ![...owners,'pack2'].every(k=>before[k]?.length&&before[k].every(v=>v===null)))
    return fail('not-pristine-snow');
  const powder=[],needles=[],removed=new Map();
  for(let c=z-1;c<=v;c++)for(let a=x-1;a<=u;a++)for(let b=padY+1;b<=padY+clearHeight;b++){
    const at=[a,b,c],id=world.get(...at);
    if(needle(id))needles.push(at);
    if(id!==271)continue;
    const checked=inspectSettlementSnowPowder(world,at,{reservedAt});
    if(!checked.ok)return checked;
    powder.push(checked);
    removed.set(at.join(','),BLOCK.AIR);
  }
  let snowS17;
  if(needles.length){
    // Stock emitter inspection requires a native pre-construction view. Share
    // the exact pristine base, then check every cell again on its live owners.
    const natural=new Pack2LiveWorld(world.base);
    const bounds={minX:x-16,maxX:u+16,minZ:z-16,maxZ:v+16};
    const shape={seed:world.seed,generator:world.base.generationProfile.generator,biome:site.biome,
      classification:site.classification,site:site.id,lots:[{...footprint,approach:[]}],roads:[]};
    try{
      snowS17=inspectSnowParcelDecoration(natural,shape,bounds,{reservedAt,knownEmptyOwners:owners});
      const plan={...shape,snowS17};
      const accept={s17:openSnowParcelDecoration(plan),'frostbound-surface':openSnowParcelDecoration(plan,'frostbound-surface')};
      for(const tree of snowS17.candidates){
        if(!tree.cells.some(([a,b,c,id])=>inside(a,b,c)&&needle(id))||accept[tree.source](tree)!==false)
          return fail('unrelated-snow-tree',tree.root);
        for(const [a,b,c,id] of [tree.root,...tree.cells]){
          const at=[a,b,c],k=at.join(',');
          const checked=inspectSnowTreeSourceCell(world,at,id,{reservedAt});
          if(!checked.ok)return checked;
          if(id===undefined)continue; // keep the verified supporting root ground
          if(removed.has(k))return fail('overlapping-snow-sources',at);
          removed.set(k,BLOCK.AIR);
        }
      }
    }catch(error){return fail(error.message);}
    for(const at of needles)if(!removed.has(at.join(',')))return fail('unattributed-snow-needles',at);
  }
  if(!current()||!removed.size||removed.size>=4096)return fail('empty-stale-or-oversize-snow-cover');
  return {ok:true,removed,record:{powder,snowS17,cells:removed.size,grantsAuthority:false}};
}
