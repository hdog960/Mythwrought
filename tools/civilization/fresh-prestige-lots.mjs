// Detached nominations only. All actual work goes through the existing native receiver.
import {v6BiomeAt} from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import {terrainHeight} from '../../src/voxel.mjs';
import {createPlotClearanceCache,scanHearthPlot} from '../../src/civilization/village-plot.mjs';
import {reviewedGeneralStoreApproachLength} from '../../src/civilization/original-general-store.mjs';
import assert from 'node:assert/strict';
import {registeredSettlement,matchesSite} from './reviewed-shop-site.mjs';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {settlementBiomeAt,settlementRegionContains,readSettlementPlotBearing} from '../../src/civilization/site-discovery.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {nativeOwnerGeometry,digest,readPinnedOwnerFile,ownerMask} from './prestige-owner-claims.mjs';

export const hash=value=>digest(JSON.stringify(value));
export const head=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const size=(c,t)=>t%2?[c.dimensions[2],c.dimensions[0]]:[c.dimensions[0],c.dimensions[2]];
const key=(x,z)=>x+','+z;
const fitsBiome=(contract,biome)=>contract.canonicalId.split(':')[2]===biome&&
  contract.surfaceKinds.some(b=>(b==='enchanted'?'enchanted-forest':b)===biome);
function checkBiomeBuffer(matches,x,z,w,d){
  const a=Math.ceil(w/5),b=Math.ceil(d/5);
  for(let u=x-a;u<x+w+a;u++)for(let v=z-b;v<z+d+b;v++)
    if(!matches(u,v))return false;
  return true;
}

// A new native result always gets an independent, complete reread.
export function bufferedBiome(seed,biome,x,z,w,d){
  return checkBiomeBuffer((u,v)=>settlementBiomeAt(u,v,seed)===biome,x,z,w,d);
}

// Only the deterministic biome query is shared by adjacent footprints and
// turns. No claims, live terrain or placement decisions are cached here.
// Keep the map local to this one nomination, including forest generator runs.
function surveyBiome(seed,biome) {
  const columns=new Map();
  return (x,z)=>{
    let column=columns.get(x);
    if(!column){column=new Map();columns.set(x,column);}
    let match=column.get(z);
    if(match===undefined){
      match=settlementBiomeAt(x,z,seed)===biome;
      column.set(z,match);
    }
    return match;
  };
}

// Keep the queue observation, reviewed Git sites and tentative local proposals
// separate. Local evidence must never become a reservation or a queue revision.
export function lotOwners(seed,observed,committed,proposals=[]){
  ownerMask(seed,{owners:observed,queueRevision:observed.stamp.queueRevision});
  const known=structuredClone([...committed,...proposals].filter(r=>r.seed===seed)).map(row=>{
    assert([0,1,2,3].includes(row.turns)&&row.road?.length,'Unresolved local evidence');
    const [x,,z]=row.origin,[w,d]=size(row,row.turns);
    return {row,x,z,w,d,road:new Set(row.road.map(([a,,b])=>key(a,b)))};
  });
  const hits=(r,a,b)=>a>=r.x&&a<r.x+r.w&&b>=r.z&&b<r.z+r.d||r.road.has(key(a,b));
  const occupied=(x,z)=>observed.occupied(x,z)||known.some(r=>hits(r,x,z));
  function review(candidate,prior){
    const observation=observed.review(candidate,prior);
    const [x,,z]=candidate.origin,[w,d]=size(candidate,candidate.turns);
    const blockers=known.filter(r=>(x<r.x+r.w&&x+w>r.x&&z<r.z+r.d&&z+d>r.z)||
      r.row.road.some(([a,,b])=>x<=a&&a<x+w&&z<=b&&b<z+d)||
      candidate.road.some(([a,,b])=>hits(r,a,b))).map(({row})=>({owner:row.owner,version:row.version,
        origin:row.origin,pairSha256:row.pairSha256}));
    return {observation,blockers,clear:!blockers.length&&observation.state==='pending-root-reservation',
      grantsPlacementAuthority:false};
  }
  return {seed,stamp:observed.stamp,occupied,review};
}

// Generated climate and relief only order work. Enchanted tree candidates
// start at weight .65 (environment-v7). Older groves and landmarks still
// exist below it. A low score never establishes bearing or authorizes a cut.
function forestWindows(site,contract,seed,reach,deadline){
  const [cx,,cz]=site.center,grid=new Map(),windows=[];
  const sample=(x,z)=>{
    const k=key(x,z);
    if(!grid.has(k)){
      const b=v6BiomeAt(x,z,seed);
      grid.set(k,b?.name==='enchanted'?{weight:b.weight,y:terrainHeight(x,z,seed)}:null);
    }
    return grid.get(k);
  };
  for(const turns of contract.orientations){
    const [w,d]=size(contract,turns);
    for(let i=-reach;i<=reach;i+=4)for(let j=-reach;j<=reach;j+=4){
      if(performance.now()>=deadline)return [];
      const x=cx+i,z=cz+j;
      let low=Infinity,high=-Infinity,trees=0;
      for(let a=0;a<w;a+=4)for(let b=0;b<d;b+=4){
        const c=sample(x+a,z+b);
        if(!c){trees+=10;continue;}
        trees+=.2*c.weight+(c.weight>=.65?1.5:0);
        low=Math.min(low,c.y);high=Math.max(high,c.y);
      }
      const score=trees+4*Math.max(0,high-low-contract.maxSurfaceRise)+Math.hypot(i,j)*.001;
      windows.push({x,z,w,d,turns,score});
    }
  }
  return windows.sort((a,b)=>a.score-b.score);
}

// Read-only terrain proposals. Only the natural Village trade planner is
// available here. No passive frontage, hill brush, tree removal or cut flags.
export function* forestShopTerrain(world,site,contract,{
  reach,deadline,planBuildingPlacement,shopScreen,occupied,stats
}){
  const seed=world.seed,region=site.id.split(':').slice(-2).map(Number);
  assert(site.classification==='village'&&site.biome==='enchanted-forest'&&site.waterSamples===0&&
    site.id==='civ:surface-v1:'+seed+':'+region.join(':')&&fitsBiome(contract,site.biome));
  assert(Number.isInteger(reach)&&reach>=32&&reach<=192&&Number.isFinite(deadline)&&
    [planBuildingPlacement,shopScreen,occupied].every(f=>typeof f==='function'));
  const [cx,,cz]=site.center,s=contract.setbacks,n=2*reach+1;
  const reserved=(x,z)=>!settlementRegionContains(...region,x,z)||occupied(x,z);
  const clearance=createPlotClearanceCache(world),columns=new Map(),excluded=new Map();
  Object.assign(stats,{columns:0,skipped:0,attempts:0,refusals:{}});
  const expired=Symbol('deadline');
  const check=()=>{if(performance.now()>=deadline)throw expired;};
  const bearingColumnAt=(x,z)=>{
    check();
    const k=key(x,z);
    if(!columns.has(k)){
      columns.set(k,readSettlementPlotBearing(world,x,z,site.biome));
      stats.columns++;
    }
    return columns.get(k);
  };
  const matches=surveyBiome(seed,site.biome);
  const windows=forestWindows(site,contract,seed,reach,deadline);
  try{
    check();
    for(const {x,z,w,d,turns,score} of windows){
      if(!excluded.has(turns))excluded.set(turns,new Uint8Array(n*n));
      const skip=excluded.get(turns);
      // A failed actual bearing rules out every no-cut rectangle containing
      // that column. Never extend a clearance, lane or owner refusal this way.
      function column(u,v){
        const contact=bearingColumnAt(u,v);
        if(!contact||contact.water){
          const a=u-cx+reach,b=v-cz+reach;
          const left=Math.max(0,a-w-s+1),right=Math.min(n,a+s+1);
          if(left<right)for(let j=Math.max(0,b-d-s+1);j<=Math.min(n-1,b+s);j++)
            skip.fill(1,j*n+left,j*n+right);
        }
        return contact;
      }
      // Cover all unit phases of this window, including the negative edge.
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        check();
        const u=x+i,v=z+j,a=u-cx+reach,b=v-cz+reach;
        if(a>=n||b>=n)continue;
        if(skip[b*n+a]){stats.skipped++;continue;}
        const center=[u+Math.floor(w/2),v+Math.floor(d/2)];
        const mid=column(...center);
        if(!mid||mid.water||!checkBiomeBuffer(matches,u,v,w,d))continue;
        check();
        const search=scanHearthPlot(world,site,contract,planBuildingPlacement,'village',{
          centers:[[center[0],site.center[1],center[1]]],radius:1,stride:1,tradeApproach:true,
          clearance,isReserved:reserved,bearingColumnAt:column,
          screenFoundation:(x,z,t)=>x===u&&z===v&&t===turns?undefined:'other-pose',
          screenPose:pose=>shopScreen(pose)?'shop-route-window':undefined
        });
        let r;do{r=search.next();}while(!r.done);
        check();stats.attempts++;
        const {candidate,refusals}=r.value;
        if(candidate){
          assert.equal(candidate.approaches.length,contract.entrances.length);
          assert(candidate.approaches.every(lane=>lane.length===reviewedGeneralStoreApproachLength(contract)));
          yield {center,turns,score,plan:candidate.plan,approaches:candidate.approaches};
        }else for(const [reason,count] of Object.entries(refusals))
          if(reason!=='other-pose')stats.refusals[reason]=(stats.refusals[reason]??0)+count;
      }
    }
  }catch(e){if(e!==expired)throw e;stats.deadline=true;}
}

// Sparse real bearing only ranks windows. A missing sample can be a canopy.
// Every actual shift, full foundation, brush, approach and paver is checked again.
export function nominateFreshLot(world,site,contract,owners,{reach=120,step=5,deadline=Infinity,hill=false,shopScreen,forestPlanner,stats={}}={}){
  const {seed}=world, [cx,,cz]=site.center, region=site.id.split(':').slice(-2).map(Number);
  assert.equal(site.id,'civ:surface-v1:'+seed+':'+region.join(':'));
  assert.equal(owners.seed,seed);
  assert(fitsBiome(contract,site.biome)&&site.waterSamples===0);
  assert(Number.isSafeInteger(step)&&step>=1&&step<=8&&Number.isSafeInteger(reach)&&reach>=32&&reach<=192);
  if(forestPlanner){
    assert(!hill&&shopScreen);
    const plots=forestShopTerrain(world,site,contract,{reach,deadline,shopScreen,stats,
      planBuildingPlacement:forestPlanner,occupied:owners.occupied});
    for(const {center,turns,score,plan,approaches} of plots){
      const road=approaches.flat();
      const check=owners.review({owner:contract.canonicalId,version:contract.sourceVersion,
        seed,site:site.id,origin:plan.origin,turns,dimensions:contract.dimensions,road});
      if(!check.clear){stats.ownerRefusals=(stats.ownerRefusals??0)+1;continue;}
      if(performance.now()>=deadline)return null;
      return {center,turns,score,origin:plan.origin,approachLengths:approaches.map(l=>l.length),
        foundations:plan.foundationCells,samples:stats.columns,grantsPlacementAuthority:false};
    }
    return null;
  }
  const matches=surveyBiome(seed,site.biome);
  const n=Math.floor(reach/step),grid=new Map();
  const column=(x,z)=>{
    const k=key(x,z);
    if(!grid.has(k)){
      let y=null;
      if(settlementRegionContains(...region,x,z)&&!owners.occupied(x,z)&&matches(x,z)){
        const bearing=readSettlementPlotBearing(world,x,z,site.biome);
        y=bearing?.water?null:bearing?.topY;
      }
      grid.set(k,y);
    }
    return grid.get(k);
  };
  const choices=[];
  for(const turns of contract.orientations){
    const [w,d]=size(contract,turns),margin=contract.setbacks;
    const [width,,depth]=contract.dimensions;
    const doors=contract.entrances.filter(e=>e.road).map(({at:[a,y,b],facing})=>{
      const [u,v]=orientFoundationContact(a,b,width,depth,turns);
      const i=['north','east','south','west'].indexOf(facing);
      assert(i>=0);
      const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][(i+turns)%4];
      return {u,v,y,dx,dz};
    });
    assert(doors.length);
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      if(performance.now()>=deadline)return null;
      const x=cx+i*step,z=cz+j*step;
      let count=0,missing=0,sum=0,squares=0,low=Infinity,high=-Infinity,bad=false;
      scan:for(let u=0;u<w;u+=step)for(let v=0;v<d;v+=step){
        const y=column(x+u,z+v);
        if(y===null||(!hill&&y===undefined)){bad=true;break scan;}
        if(y===undefined){missing++;continue;}
        low=Math.min(low,y);high=Math.max(high,y);
        if(high-low>(hill?15:contract.maxSurfaceRise)){bad=true;break scan;}
        sum+=y;squares+=y*y;count++;
      }
      if(bad||!count||missing>(missing+count)*.2)continue;
      const mean=sum/count;
      // The receiver can shift a short distance. Prefer room to do so, then
      // enforce the full 20% buffer again at the actual staged origin.
      const nearEdge=[x-Math.ceil(w/5)-10,x+w+Math.ceil(w/5)+9].some(a=>
        [z-Math.ceil(d/5)-10,z+d+Math.ceil(d/5)+9].some(b=>!matches(a,b)));
      const score=squares/count-mean*mean+missing*35/count+(high-low)*.25+Math.hypot(i,j)*.002+(nearEdge?10:0);
      choices.push({x,z,w,d,turns,margin,doors,score,mean,low,high,missing});
    }
  }
  choices.sort((a,b)=>a.score-b.score);
  let best;
  next:for(const c of choices){
    if(performance.now()>=deadline)break;
    if(best&&c.score>=best.score)break;
    const {x,z,w,d,turns,doors,mean,margin,low,high,missing}=c;
    if(!checkBiomeBuffer(matches,x,z,w,d))continue;
    for(let u=x-margin;u<x+w+margin;u++){
      if(performance.now()>=deadline)return null;
      for(let v=z-margin;v<z+d+margin;v++)
        if(!settlementRegionContains(...region,u,v)||owners.occupied(u,v))continue next;
    }
    // A natural merchant lot needs a complete dry rectangle. Stop on the first
    // hole and reuse cached columns across overlapping windows and turns.
    if(!hill){
      let floor=low,ceiling=high;
      for(let u=x-margin;u<x+w+margin;u++)for(let v=z-margin;v<z+d+margin;v++){
        if(performance.now()>=deadline)break next;
        const y=column(u,v);
        if(!Number.isSafeInteger(y))continue next;
        floor=Math.min(floor,y);ceiling=Math.max(ceiling,y);
        if(ceiling-floor>contract.maxFoundationDepth)continue next;
      }
      // Same no-cut elevation as the native clearance rectangle. A later
      // shift, grading or different elevation is screened at its actual pose.
      if(shopScreen?.({origin:[x,ceiling+1,z],turns}))continue next;
    }
    let score=c.score;
    const road=[];
    for(const door of doors){
      let last=mean+door.y;
      for(let k=1;k<=6;k++){
        const a=x+door.u+k*door.dx,b=z+door.v+k*door.dz,y=column(a,b);
        if(y===null||(!hill&&y===undefined))continue next;
        road.push([a,y??0,b]);
        score+=y===undefined?1:Math.max(0,Math.abs(last-y)-1);
        last=y??last;
      }
    }
    // An unresolved turn can block a parcel even when it has no exact mask.
    if(performance.now()>=deadline)return null;
    if(!owners.review({owner:contract.canonicalId,version:contract.sourceVersion,seed,site:site.id,
      origin:[x,Math.round(mean)+1,z],turns,dimensions:contract.dimensions,road}).clear)continue;
    if(!best||score<best.score)best={center:[x+Math.floor(w/2),z+Math.floor(d/2)],turns,
      score,low,high,missing,samples:grid.size,eligibleWindows:choices.length};
  }
  // An expensive final ownership check or a partially scanned second choice
  // must not leak a stale nomination into a new native attempt.
  return performance.now()<deadline ? best??null : null;
}

export function verifySource(row){
  const read=(path,pin)=>{
    assert(/^docs\/developer-checkpoints\/evidence\/[\w./-]+\.json$/.test(path)&&!path.includes('..'));
    const bytes=execFileSync('git',['cat-file','blob','HEAD:'+path],{maxBuffer:16*1024*1024});
    assert.equal(digest(bytes),pin);
    return JSON.parse(bytes);
  };
  const job=read(row.receipt,row.receiptSha256);
  const contract=readPinnedOwnerFile(row.contractPath,row.contractSha256);
  assert.equal(digest(readFileSync(row.geometry)),row.version);
  const report=read(row.receipt.replace(/job-ready-receipt.json$/,'native-report.json'),
    job.nativeReportSha256??job.nativeSha256??job.pins?.native);
  assert((job.verifiedFunctional===true||job.installedFunctional===true)&&job.admitted===false&&job.ordinarySitesVerified===1);
  assert.deepEqual([job.id??job.canonicalId,job.version,job.nativePairSha256??job.pins?.pair,job.placementContractSha256??job.contract],
    [row.id,row.version,row.firstPairSha256,row.contractSha256]);
  assert.equal(hash(contract),row.contractSha256);
  const first=boundGeometry(read(row.firstPair,row.firstPairSha256),report,contract);
  assert.deepEqual([first.owner,first.version,first.site,first.seed,first.origin,first.dimensions],
    [row.id,row.version,job.scope.site,job.scope.seed,job.origin,row.dimensions]);
  assert.deepEqual([first.site,first.origin],[row.blockedSite,row.blockedOrigin]);
  if(job.classAtSite!==undefined)assert.equal(job.classAtSite,report.site.classification);
  if(job.turns!==undefined)assert.equal(first.turns,job.turns);
  return {first,contract};
}

function boundGeometry(pair,report,contract){
  assert(report.saveUnchanged===true&&report.productionQualified===false&&report.results.length===1);
  const [result]=report.results,a=result.accepted;
  assert.equal(result.state,'native-placement');
  const g=nativeOwnerGeometry(pair,contract,a.institutionRoad?.course);
  const approach=a.publicApproachCourse;
  assert.deepEqual(approach.scope,villagePlacementStageScope(pair.placement));
  assert.deepEqual(approach.plot,{canonicalId:g.owner,sourceVersion:g.version,origin:g.origin,turns:g.turns});
  assert.deepEqual([g.seed,g.site,g.origin,g.turns,g.placementSha256,g.pavingSha256],
    [report.seed,report.site.id,a.origin,a.turns,a.stageSha256,a.pavedStageSha256]);
  assert.deepEqual([result.canonicalId,result.sourceVersion,approach.contractSha256,
    approach.placementSha256,approach.companionPavingSha256],
    [g.owner,g.version,hash(contract),g.placementSha256,g.pavingSha256]);
  const kind=registeredSettlement(g.owner,g.version,hash(contract));
  assert(matchesSite(report.site,g.seed,kind,g.owner.split(':')[2]),'Wrong native settlement class, region or biome');
  return g;
}

export function verifyReplacement({pair,report,contract,first,owners,elapsedMs,before}){
  assert(Number.isFinite(elapsedMs)&&elapsedMs>0&&elapsedMs<=90000,'Lot deadline exceeded');
  const g=boundGeometry(pair,report,contract);
  assert.equal(report.site.waterSamples,0);
  assert.notEqual(g.seed,first.seed,'Original seed');
  assert.deepEqual(report.ownerObservation,owners.stamp,'Inconsistent snapshot pins');
  assert.deepEqual([g.owner,g.version,g.dimensions],[first.owner,first.version,first.dimensions]);
  const {stage}=openVillagePlacementStage(pair.placement,villagePlacementStageScope(pair.placement));
  assert.deepEqual(stage.before,before,'Different starting save');
  const [w,d]=size(g,g.turns);
  assert(fitsBiome(contract,report.site.biome)&&
    bufferedBiome(g.seed,report.site.biome,g.origin[0],g.origin[2],w,d),'Biome buffer');
  const review=owners.review(g);
  assert(review.clear,'Conflicting or unresolved owner');
  assert.deepEqual(review.observation,report.results[0].accepted.ownerReview,'Changed owner evidence');
  return {candidate:g,review,elapsedMs,grantsPlacementAuthority:false};
}

// Order dry primary sites of the exact registered class. Never retry a failed source/region in this pass.
export function orderFreshSites(sites,first,skip=[]){
  const kind=registeredSettlement(first.owner,first.version),biome=first.owner.split(':')[2];
  const seen=new Set(skip);
  const score=s=>2*(25-s.bearingSamples)+s.maxY-s.minY+s.surfaceMaterials.length*.3;
  return sites.filter(({site,seed})=>{
    if(seed===first.seed||!matchesSite(site,seed,kind,biome)||site.waterSamples!==0||seen.has(site.id))return false;
    seen.add(site.id);
    return true;
  }).sort((a,b)=>score(a.site)-score(b.site));
}

export function checkHillLog(log,accepted){
  if(!accepted.institutionRoad)return null;
  const picks=log.split('\n').filter(line=>line.startsWith('{"institutionHillHeightPick":'))
    .map(line=>JSON.parse(line).institutionHillHeightPick)
    .filter(({pose})=>pose.turns===accepted.turns&&hash(pose.origin)===hash(accepted.origin));
  const grade=picks.at(-1)?.selection;
  assert(grade&&grade.baseY===accepted.origin[1]&&grade.padY===grade.baseY-1&&
    Number.isInteger(grade.maxCut)&&grade.maxCut>=0&&grade.maxCut<=5&&
    Number.isInteger(grade.maxFill)&&grade.maxFill>=0&&grade.maxFill<=10,'Missing or unsafe hill pick');
  return grade;
}
