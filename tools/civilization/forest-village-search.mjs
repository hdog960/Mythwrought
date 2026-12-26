import {terrainHeight} from '../../src/voxel.mjs';
import {v6BiomeAt} from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import {discoverProceduralSettlementSite,proceduralSettlementSites,mayHaveSettlementBiome,
  settlementClassAtRegion,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {generalStoreSources} from '../../src/civilization/original-general-store.mjs';
import {matchesSite,registeredSettlement} from './reviewed-shop-site.mjs';
import {hash} from './fresh-prestige-lots.mjs';
import assert from 'node:assert/strict';

// Rank descriptors, never produce a terrain center. Sparse climate & relief
// order work only. Full natural-bearing search and native receiver stay mandatory.
function windowRank(seed,region,site,contract,occupied,deadline) {
  const [w,,d]=contract.dimensions, [x,,z]=site.center;
  const a=Math.ceil(w/5), b=Math.ceil(d/5), dx=w-1+a,dz=d-1+b;
  const step=Math.max(8,Math.floor(Math.min(w,d)/2));
  const probes=[[-a,-b],[dx,-b],[-a,dz],[dx,dz],[w>>1,d>>1],
    ...contract.entrances.map(({at:[u,,v]})=>[u,v])];
  let best=Infinity,thin=0;
  for(let i=-192;i<=192;i+=step){
    if(performance.now()>=deadline)return;
    for(let j=-192;j<=192;j+=step){
      let lo=Infinity,hi=-Infinity,cost=0;
      for(const [u,v] of probes){
        const X=x+i+u,Z=z+j+v;
        if(!settlementRegionContains(...region,X,Z)||occupied(X,Z)){cost=Infinity;break;}
        const c=v6BiomeAt(X,Z,seed);
        if(c?.name!=='enchanted'){cost=Infinity;break;}
        cost+=c.weight>=.65?2:0;
        const y=terrainHeight(X,Z,seed);
        lo=Math.min(lo,y);hi=Math.max(hi,y);
      }
      cost+=Math.max(0,hi-lo-contract.maxSurfaceRise);
      best=Math.min(cost,best);
      if(!cost)thin++;
    }
  }
  return {best:Number.isFinite(best)?best:null,thin};
}
export function rankForestVillageSites(world,contract,regions,{firstSeed,skip=[],occupied,deadline,observations=[]}) {
  const {seed}=world, {canonicalId:id,sourceVersion:version}=contract;
  const biome='enchanted-forest';
  assert.equal(world.base?.generationProfile?.generator,'mythwrought-world-ascension-v120');
  assert(Number.isInteger(firstSeed)&&seed!==firstSeed,'Independent seed required');
  assert(Number.isFinite(deadline)&&typeof occupied==='function');
  deadline=Math.min(deadline,performance.now()+15000);
  assert(generalStoreSources.some(r=>r.canonicalId===id && r.biome===biome) && registeredSettlement(id,version,hash(contract))==='village' &&
    contract.orientations.length===1 && contract.orientations[0]===0,'Exact Forest Village contract required');
  assert(regions.length>0&&regions.length<=12);
  const seen=new Set(skip), ranked=[];
  for(const region of regions){
    assert(region.length===2&&region.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000));
    const key='civ:surface-v1:'+seed+':'+region.join(':');
    if(seen.has(key))continue;
    seen.add(key);
    const start=performance.now();
    if(start>=deadline)break;
    if(settlementClassAtRegion(seed,...region)!=='village'||!mayHaveSettlementBiome(seed,...region,biome,false)){
      observations.push({region,reason:'wrong-class-or-biome'});continue;
    }
    let primary, ordinal=-1, pick;
    for(const site of proceduralSettlementSites(world,...region,r=>{primary=r.reason;})){
      ordinal++;
      if(performance.now()>=deadline)break;
      if(!matchesSite(site,seed,'village',biome)||site.waterSamples!==0)continue;
      const rank=windowRank(seed,region,site,contract,occupied,deadline);
      if(!rank||performance.now()>=deadline)break;
      pick={seed,region,site,ordinal,rank,elapsedMs:performance.now()-start,grantsPlacementAuthority:false};
      ranked.push(pick);
      break; // One descriptor per region, regardless of clearing count.
    }
    observations.push({region,primary,ordinal:pick?.ordinal,center:pick?.site.center,rank:pick?.rank,
      reason:pick?'surveyed':performance.now()>=deadline?'deadline':'no-dry-descriptor'});
  }
  return ranked.sort((a,b)=>(a.rank.best??Infinity)-(b.rank.best??Infinity)||
    b.rank.thin-a.rank.thin||a.site.maxY-a.site.minY-(b.site.maxY-b.site.minY)||b.site.bearingSamples-a.site.bearingSamples);
}

// A yield index belongs to the descriptor, never to the offset list.
// The bank is bound to that same descriptor by the stock native receiver.
export function forestVillageSiteFlag(world,{seed,region,ordinal,site}) {
  assert(seed===world.seed&&Number.isSafeInteger(ordinal)&&ordinal>=0&&ordinal<=12);
  assert(matchesSite(site,seed,'village','enchanted-forest')&&site.waterSamples===0);
  assert.deepEqual(discoverProceduralSettlementSite(world,...region,ordinal),site,'Changed stock clearing');
  return '--village-site='+ordinal;
}
