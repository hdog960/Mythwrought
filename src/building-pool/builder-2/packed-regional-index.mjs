// Isolated packed source admission; always release source payload even when index construction throws.
import {getPackedS48CityWall,B2_PACKED_S48_PLANS} from './packed-s48-wall-source.mjs';
import {buildDirectRegionalIndex} from './regional-direct-index.mjs';
export function buildPackedS48RegionalIndex(index,crate){
 const source=getPackedS48CityWall(index),sourceStats=source.stats();let result;
 try{result=buildDirectRegionalIndex(source.blueprint,B2_PACKED_S48_PLANS[index],crate);}
 finally{source.dispose();}
 return {...result,stats:{...result.stats,packedSource:sourceStats,packedSourceAfterDisposal:source.stats()}};
}
