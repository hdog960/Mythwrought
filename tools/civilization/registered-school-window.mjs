// Read-only nominations for a second registered school site. The stock receiver
// still checks the actual shifted plot, public course, road and live owners.
import assert from 'node:assert/strict';
import {registeredSchoolSource} from '../../src/civilization/ordinary-registered-school.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {scanVillageBearingTerrain} from '../../src/civilization/settlement-foundation-centers.mjs';
import {minimumSourceSurveyReach} from './empty-terrain-survey.mjs';
import {bufferedBiome,hash} from './fresh-prestige-lots.mjs';
import {rankOrdinaryHillParcels} from './rank-ordinary-hill-parcels.mjs';

export function registeredSchoolWindow(world,region,job,{reach,occupied,checkCurrent,deadline}){
  const start=performance.now(),current=()=>performance.now()<deadline;
  assert(Number.isFinite(deadline)&&deadline>start&&deadline<=start+90000,'Invalid lot deadline');
  assert(region.length===2&&region.every(Number.isSafeInteger));
  assert(typeof occupied==='function'&&typeof checkCurrent==='function');
  const c=job.entry.placement,{canonicalId,sourceVersion,dimensions:[w,,d]}=c;
  const reg=registeredSchoolSource({canonicalId,sourceVersion,turns:0});
  assert(reg&&reg.placementContractSha256===hash(c),'Unregistered school or changed contract');
  assert.deepEqual([job.entry.canonicalId,job.entry.sourceVersion,c.orientations],[canonicalId,sourceVersion,[0]]);
  assert(job.verifiedFunctional===true&&job.ordinarySitesVerified===1&&job.admitted===false);
  assert.notEqual(world.seed,job.sites[0].scope.seed,'Original seed');
  // The hill landmark index probes one column beyond the authored setbacks.
  const minimum=Math.max(32,minimumSourceSurveyReach(c)+1);
  reach??=minimum;
  assert(Number.isSafeInteger(reach)&&reach>=minimum&&reach<=192,'Invalid hill survey reach');
  checkCurrent();
  const site=discoverProceduralSettlementSite(world,...region,0);
  if(!site||site.classification!==reg.settlement||site.biome!==reg.biome||site.waterSamples!==0)return null;
  const inside=(x,z)=>settlementRegionContains(...region,x,z);
  const isReserved=(x,z)=>!inside(x,z)||occupied(x,z);
  const fits=(x,z)=>bufferedBiome(world.seed,site.biome,x-Math.floor(w/2),z-Math.floor(d/2),w,d);
  const bearing=(x,z)=>readSettlementPlotBearing(world,x,z,site.biome);
  const [cx,,cz]=site.center,windows=[],checks=[];
  // Sparse reads only order windows. Missing columns, slopes and trees still
  // go through the native bearing scan and the stock hill and access guards.
  const offsets=[0,-112,112,-176,176,240,-240,304,-304];
  coarse:for(const dx of offsets)for(const dz of offsets){
    if(!current()||performance.now()-start>=18000)break coarse;
    const x=cx+dx,z=cz+dz;
    if(!inside(x-reach,z-reach)||!inside(x+reach,z+reach)||!fits(x,z))continue;
    let low=Infinity,high=-Infinity,missing=0,blocked=false;
    sample:for(let u=0;u<w;u+=10)for(let v=0;v<d;v+=10){
      const a=x-Math.floor(w/2)+u,b=z-Math.floor(d/2)+v;
      if(isReserved(a,b)){blocked=true;break sample;}
      const g=bearing(a,b);
      if(!g||g.water){missing++;continue;}
      low=Math.min(low,g.topY);high=Math.max(high,g.topY);
    }
    if(!blocked&&high>=low)windows.push({x,z,score:missing*4+high-low});
  }
  for(const {x,z} of windows.sort((a,b)=>a.score-b.score).slice(0,4)){
    checkCurrent();
    if(!current()||performance.now()-start>=24000)break;
    const scan=scanVillageBearingTerrain(world,{...site,center:[x,site.center[1],z]},bearing,current,reach);
    let step;do{step=scan.next();}while(!step.done);
    if(!step.value||!current())return null;
    const result=rankOrdinaryHillParcels(world,site,c,step.value,{current,isReserved});
    if(!result)return null;
    checks.push({center:[x,z],refusals:result.refusals});
    const pose=result.poses.find(({center:[a,,b]})=>fits(a,b));
    if(!pose)continue;
    const center=[pose.center[0],pose.center[2]];
    checkCurrent();
    if(!current())return null;
    return {canonicalId,sourceVersion,site,minimum,reach,checks,center,deadline,grantsPlacementAuthority:false,
      args:['--'+reg.settlement+'-institution-probe','--turn=0','--capture-public-approach-course',
        '--terrain-reach='+reach,'--terrain-center='+center.join(',')]};
  }
  return null;
}
