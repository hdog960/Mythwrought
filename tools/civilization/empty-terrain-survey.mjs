/** Exact source envelope must fit the odd survey square, including authored setbacks. */
export function minimumSourceSurveyReach(contract) {
  const [width,,depth]=contract.dimensions;
  const margin=contract.setbacks;
  if (![width,depth,margin].every(Number.isSafeInteger)||width<1||depth<1||margin<0)
    throw Error('Invalid source survey envelope');
  return Math.ceil((Math.max(width,depth)+2*margin-1)/2);
}
export function sourceSurveyEnvelope(contract, reach) {
  if(!Number.isSafeInteger(reach)||reach<0)throw Error('Invalid survey reach');
  const requiredReach=minimumSourceSurveyReach(contract);
  return {ok:reach>=requiredReach,requiredReach,reach,dimensions:contract.dimensions,margin:contract.setbacks,
    ...(reach<requiredReach&&{reason:'footprint-outside-survey'})};
}
// Read-only explanation of an empty nomination set, never a placement decision.
// The stock scan calls readBearing only inside the requested biome. Keep its
// actual responses (including valid topY zero) without probing the world again.
export function observeBearing(site, reach, readBearing) {
  const size=2*reach+1, codes=new Uint8Array(size*size);
  const [cx,,cz]=site.center;
  function read(x,z) {
    const b=readBearing(x,z);
    codes[(z-cz+reach)*size+x-cx+reach]=!b?1:b.water?2:3;
    return b;
  }
  function explain(terrain,contract,distance,isReserved) {
    const {missing,stride,startX,startZ}=terrain;
    const [w,,d]=contract.dimensions, margin=contract.setbacks;
    let windows=0,dry=0,reserved=0,best;
    // Match bearingOrigins: one scan per distinct orientation parity,
    // including the whole setback and the Manhattan center-distance limit.
    for(const parity of new Set(contract.orientations.map(t=>t%2))){
      const width=(parity?d:w)+2*margin,depth=(parity?w:d)+2*margin;
      for(let v=0;v+depth<=size;v++)for(let u=0;u+width<=size;u++){
        const x=startX+u+Math.floor(width/2),z=startZ+v+Math.floor(depth/2);
        if(Math.abs(x-cx)+Math.abs(z-cz)>distance)continue;
        windows++;
        const a=v*stride+u,b=a+depth*stride;
        const absent=missing[b+width]-missing[b]-missing[a+width]+missing[a];
        if(!absent){
          dry++;
          if(isReserved(x,z))reserved++;
        }
        if(!best||absent<best.absent)best={left:startX+u,front:startZ+v,width,depth,absent};
      }
    }
    if(best){
      const counts={offBiome:0,noBearing:0,water:0},labels=Object.keys(counts);
      for(let z=best.front;z<best.front+best.depth;z++)for(let x=best.left;x<best.left+best.width;x++){
        const kind=labels[codes[(z-startZ)*size+x-startX]];
        if(kind){counts[kind]++;best.first??={x,z,kind};}
      }
      best.counts=counts;
    }
    const reason=!windows?'footprint-outside-survey':!dry?'no-complete-dry-bearing':
      reserved===dry?'all-dry-centers-reserved':'unexpected-empty-ranking';
    return {reason,center:[cx,cz],reach,distance,dimensions:contract.dimensions,margin,
      orientations:contract.orientations,windows,dry,reserved,best};
  }
  return {read,explain};
}

// The hill ranker is independent of the flat center count. Do not reinterpret
// its empty list as permission to bypass an authoritative mask.
export function emptyTerrainResult(flat,hill) {
  const reason=!hill?flat.reason:hill.deadline?'hill-deadline':
    !hill.parcels&&flat.reason==='footprint-outside-survey'?flat.reason:
    !hill.parcels?'no-hill-parcels':'no-hill-fit';
  return {state:'terrain-refusal',reason,terrainSurvey:{flat,hill:hill??{entered:false}}};
}
