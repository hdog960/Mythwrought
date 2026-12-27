// Hunter approved matching solid timber beams for only these 20 authored rear canopy cells.
export const switchbackStoneMarketRoofRepair=Object.freeze({canonicalId:'r2:market-square:mountain:small:01',sourceVersion:'596530927b06ea240b08b7d1cbf46d68c09fc8fae72caa7fbb641d3554bbe76a',ownerDecision:'Sentinel_19238fcaa5788191a69af184076731e2',asset:'pack2:013',orientation:0,cells:Object.freeze([[2,6,8],[18,22,9],[3,7,17],[17,21,18]].flatMap(([first,last,z])=>Array.from({length:last-first+1},(_,i)=>Object.freeze([first+i,6,z]))))});
export function switchbackStoneMarketRoofBindings(blueprint,sourceVersion){
 const r=switchbackStoneMarketRoofRepair;if(blueprint?.id!==r.canonicalId||sourceVersion!==r.sourceVersion)return null;
 if(blueprint.extents?.x!==25||blueprint.extents?.y!==12||blueprint.extents?.z!==25)throw Error('Exact source envelope changed');
 const cells=new Map(blueprint.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));
 if(cells.size!==blueprint.voxels.length||blueprint.voxels.filter(v=>v.material==='pack4:062').length!==100)throw Error('Exact canopy provenance changed');
 const bindings=new Map();for(const at of r.cells){const key=at.join(','),v=cells.get(key);if(v?.material!=='pack4:062'||v.orientation!==undefined&&v.orientation!==0)throw Error('Exact rear canopy row changed at '+key);bindings.set(key,{asset:r.asset,orientation:r.orientation});}
 if(bindings.size!==20)throw Error('Exact rear canopy count changed');return bindings;
}

