import {readSettlementPlotBearing,settlementBiomeAt,settlementCellProtected} from '../../src/civilization/site-discovery.mjs';
import {inspectTerrainPreparationCell} from '../../src/civilization/terrain-preparation-protection.mjs';
import {inSettlementSiteRegion} from '../../src/civilization/settlement-entrance-cuts.mjs';
import {createPlotClearanceCache} from '../../src/civilization/village-plot.mjs';
import {previewSettlementFootprintCuts,settlementFootprintBounds} from '../../src/civilization/settlement-footprint-cuts.mjs';
import {createMobSourceRevision} from '../../src/mobs/source-edit-epoch.mjs';
import {BLOCK} from '../../src/voxel.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/** Opt-in receiver preparation: exact fixed pose, stock clearance predicate,
 * one authored setback block, no automatic search/extra grade or write budget.
 * Only use with a digest-checked owner before-image and detached draft. */
export function inspectAuthoredSetbackTrim({world,site,contract,pose,planBuildingPlacement,reservedAt,isCurrent}){
  const refuse=(reason,at)=>({ok:false,reason,...(at&&{at})});
  if(typeof reservedAt!=='function'||typeof isCurrent!=='function'||!isCurrent()||
     contract.setbacks!==1||!contract.orientations.includes(pose.turns))return refuse('not-exact-authored-setback');
  const revision=createMobSourceRevision(world), epoch=revision();
  const [w,h,d]=contract.dimensions, [,baseY]=pose.origin;
  const bounds=settlementFootprintBounds({width:w,depth:d},pose);
  if((w+2)*(d+2)*h>16_384)return refuse('authored-setback-read-budget');
  const inside=(x,z)=>x>=bounds.min[0]&&x<bounds.max[0]&&z>=bounds.min[1]&&z<bounds.max[1];
  const isClearFor=view=>{
    const cache=createPlotClearanceCache(view);
    return ({min:[x0,y0,z0],max:[x1,y1,z1]})=>{
      for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)
        if(reservedAt(x,y0,z)!==false||!cache.isColumnClear(x,z,y0,y1))return false;
      return true;
    };
  };
  const plan=(view,isClear)=>planBuildingPlacement(contract,pose,{
    isClear,surfaceAt:(x,z)=>{
      const b=readSettlementPlotBearing(view,x,z,site.biome);
      return b&&!b.water?{kind:site.biome,topY:b.topY,bearing:true}:null;
    },
    // This probe only reaches stock clearance/bearing; real entrance and road
    // must subsequently pass the existing detached receiver's unchanged plan.
    canUseEntrance:()=>false,canConnectRoad:()=>false
  });
  const baseline=plan(world,isClearFor(world));
  if(baseline.reason!=='clearance')return refuse('stock-'+(baseline.reason??'pass'));
  const cuts=[];
  for(let x=bounds.min[0]-1;x<=bounds.max[0];x++)for(let z=bounds.min[1]-1;z<=bounds.max[1];z++){
    for(let y=baseY;y<baseY+h;y++){
      const at=[x,y,z],material=world.get(...at);
      if(reservedAt(...at)!==false||settlementCellProtected(world,...at))return refuse('reserved-clearance',at);
      if(material===BLOCK.AIR)continue;
      if(inside(x,z)||y!==baseY||!inSettlementSiteRegion(site,x,z)||settlementBiomeAt(x,z,world.seed)!==site.biome)
        return refuse('not-one-block-setback',at);
      if(cuts.length===4)return refuse('authored-setback-write-budget',at);
      const proof=inspectTerrainPreparationCell(world,at,'cut',{reservedAt});
      const below=inspectTerrainPreparationCell(world,[x,y-1,z],'cut',{reservedAt});
      const soil=readSettlementPlotBearing(world,x,z,site.biome);
      if(!proof.ok||!below.ok||!soil||soil.water||soil.topY!==y||world.get(x,y-2,z)===BLOCK.AIR)
        return refuse(proof.reason??below.reason??'unverified-setback-support',at);
      cuts.push({at,before:proof.material,after:BLOCK.AIR});
    }
  }
  if(!cuts.length||!isCurrent()||revision()!==epoch)return refuse('no-current-authored-setback');
  const preview={...previewSettlementFootprintCuts(world,cuts),manual14Layer:world.manual14Layer,pack5Layer:world.pack5Layer};
  if(plan(preview,isClearFor(preview)).reason!=='entrance')return refuse('setback-did-not-clear-stock-bearing');
  const current=()=>isCurrent()&&revision()===epoch&&cuts.every(({at,before})=>world.get(...at)===before);
  // Only mutate the detached owner draft. On interruption, restore every
  // original natural block and require identical stock save images. A later
  // placement/road failure is handled by discarding the owner's whole draft.
  function apply(){
    if(!current())return refuse('stale-authored-setback');
    for(const row of cuts){
      const [x,y,z]=row.at;
      const top=inspectTerrainPreparationCell(world,row.at,'cut',{reservedAt});
      const support=inspectTerrainPreparationCell(world,[x,y-1,z],'cut',{reservedAt});
      if(!top.ok||top.material!==row.before||!support.ok||world.get(x,y-2,z)===BLOCK.AIR)
        return refuse('protected-authored-setback-at-write',top.at??support.at??row.at);
    }
    if(!current())return refuse('stale-authored-setback');
    const before=JSON.stringify([world.save(),world.pack2Snapshot()]),written=[];
    try {
      for(const row of cuts){
        if(world.get(...row.at)!==row.before)throw Error('changed before-image');
        written.push(row);
        if(!world.set(...row.at,row.after)||world.get(...row.at)!==row.after)throw Error('cut write refused');
      }
    }catch(error){
      for(const row of written.reverse())if(world.get(...row.at)!==row.before&&
        (!world.set(...row.at,row.before)||world.get(...row.at)!==row.before))
        throw Error('Setback rollback could not restore detached owner; discard draft');
      if(JSON.stringify([world.save(),world.pack2Snapshot()])!==before)
        throw Error('Setback rollback owner image differs; discard draft');
      return refuse('authored-setback-rolled-back');
    }
    return {ok:true,cells:cuts.length};
  }
  for(const row of cuts){Object.freeze(row.at);Object.freeze(row);}Object.freeze(cuts);
  return Object.freeze({ok:true,baseline:'clearance',cuts,world:preview,current,apply});
}
