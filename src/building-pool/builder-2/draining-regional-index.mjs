// S13: two-pass source admission to the unchanged direct index.
// Source payload is released during the second pass, before index conversion.
import {getPackedS48CityWall,B2_PACKED_S48_PLANS} from './packed-s48-draining-source.mjs';
import {buildDirectRegionalIndex} from './regional-direct-index.mjs';
export function buildDrainingS48RegionalIndex(index,crate){
 const source=getPackedS48CityWall(index),before=source.stats();let result,afterAdmission;
 try{
  result=buildDirectRegionalIndex(source.blueprint,B2_PACKED_S48_PLANS[index],crate);
  afterAdmission=source.stats();
  if(afterAdmission.remainingSourcePayloadBytes!==0||afterAdmission.retainedFootprintBytes!==0||
     result.stats.sourceCells!==before.sourceCells||result.stats.verifiedCells!==before.sourceCells||
     result.stats.sidecar.remainingOccupancyBytes!==0||result.stats.remainingIntervalCapacityBytes!==0)
    throw Error('incomplete draining source admission');
 }catch(error){result?.dispose();throw error;}finally{source.dispose();}
 return {...result,stats:{...result.stats,packedSource:before,packedSourceAfterAdmission:afterAdmission,packedSourceAfterDisposal:source.stats()}};
}
