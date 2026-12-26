// Usage from the checkout root: node tools/civilization/run-fresh-prestige-lots.mjs
// REQUEST_JSON REQUEST_SHA256 BUILDER NEW_DIRECTORY [all five pinned owner flags]
import assert from 'node:assert/strict';
import {closeSync,mkdirSync,openSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources} from './pinned-builder-sources.mjs';
import {dirname,join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createMountainV8CandidateWorld} from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {rankForestVillageSites,forestVillageSiteFlag} from './forest-village-search.mjs';
import {inspectPrimarySettlementSite} from '../../src/civilization/site-discovery.mjs';
import {generalStoreSources,prepareReviewedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {shopLotScreen} from './workday-observer.mjs';
import {collectOwnerPairs} from './collect-prestige-owner-pairs.mjs';
import {ownerFileOptions,readPinnedOwnerFile,digest} from './prestige-owner-claims.mjs';
import {head,hash,lotOwners,orderFreshSites,verifySource,nominateFreshLot,verifyReplacement,checkHillLog}
  from './fresh-prestige-lots.mjs';

const [path,pin,builder,out,...flags]=process.argv.slice(2),rest=flags.slice(),input=ownerFileOptions(rest);
assert(input&&!rest.length&&out,'Expected pinned request, Builder, empty destination and pinned owner inputs');
const request=readPinnedOwnerFile(path,pin),{seed,regions,roster,commit}=request;
assert.equal(commit,head(),'Different review checkout');
assert(seed===(seed|0)&&regions.length&&roster.length);
const save=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const fence=()=>{
  input.checkCurrent();
  readPinnedOwnerFile(path,pin);
  assert.equal(head(),commit,'Review checkout changed');
};
const start=performance.now();
// Extract only authenticated admitted pairs from HEAD. The explicit owner
// export is independent and is the sole source of active reservations.
const {rows,stats}=await collectOwnerPairs({claims:[]});
assert.equal(stats.admitted,stats.reviewSites,'Missing committed pair');
const proposals=[],trials=[],sources=[],seen=new Set();
for(const row of roster){
  assert(!seen.has(row.id)&&['institution','general-store'].includes(row.receiver));
  seen.add(row.id);
  const {first,contract}=verifySource({...row,contractPath:resolve(dirname(path),row.contractPath)});
  const old=lotOwners(first.seed,input.forSeed(first.seed),rows).review(first);
  assert([...old.observation.conflicts,...old.blockers].some(x=>x.owner!==row.id),'No verified foreign overlap');
  assert.notEqual(first.seed,seed,'Use a fresh seed');
  sources.push({row,first,contract,old});
}
mkdirSync(out);
const geometry=join(out,'geometry');
mkdirSync(geometry);
let forestPlanner;
for(const source of sources){
  const {row,contract}=source,data=readFileSync(row.geometry);
  assert.equal(digest(data),row.version);
  if(row.receiver==='general-store'&&generalStoreSources.some(r=>r.canonicalId===row.id)){
    const blueprint=JSON.parse(data);
    assert(await prepareReviewedGeneralStore(blueprint,row.version),'Unverified shop geometry');
    source.shopScreen=shopLotScreen(blueprint,contract);
    source.forestVillage=generalStoreSources.some(s=>s.canonicalId===row.id&&s.biome==='enchanted-forest'&&
      (s.settlement??'village')==='village'&&contract.orientations.length===1&&contract.orientations[0]===0);
    if(blueprint.biome==='enchanted-forest'&&!forestPlanner){
      const {builderHead,builderTree}=await openPinnedBuilderSources(builder);
      assert.deepEqual([builderHead,builderTree],[request.builderHead,request.builderTree]);
      ({planBuildingPlacement:forestPlanner}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs'))));
      assert.equal(typeof forestPlanner,'function');
    }
  }
  writeFileSync(join(geometry,row.version+'.json'),data,{flag:'wx'});
}
const generator='mythwrought-world-ascension-v120',values=new Map();
const storage={get length(){return values.size;},key:i=>[...values.keys()][i]??null,getItem:k=>values.get(k)??null,
  setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,storage,generator,
  factory:{databases:async()=>[],open(){throw Error('Read only');}},locks:{request:(name,{mode},run)=>run({name,mode})},
  allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
assert.equal(world.seed,seed);
assert.equal(world.base.generationProfile.generator,generator);
assert.equal(world.save().edits.length,0);
const readSave=()=>readVillagePlacementSave(storage,seed,{includePack3:true});
const before=readSave(),beforeSha256=hash(before),setupMs=performance.now()-start;
save(join(out,'world.json'),{seed,before,beforeSha256,setupMs});
const sites=[];
if(sources.some(s=>!s.forestVillage))for(const region of regions){
  assert(region.length===2&&region.every(Number.isSafeInteger));
  const t=performance.now(),{site}=inspectPrimarySettlementSite(world,...region);
  sites.push({seed,region,site,elapsedMs:performance.now()-t});
}
save(join(out,'survey.json'),sites);
const observed=input.forSeed(seed);
for(const {row,contract,first,shopScreen,forestVillage} of sources){
  const mask=lotOwners(seed,observed,rows,proposals);
  const ranked=[];
  if(forestVillage){
    fence();
    const observations=[],deadline=performance.now()+15000;
    // Keep the caller's bounded region list. Reuse the same deadline and skip set across batches.
    const skip=new Set(row.skip);
    for(let i=0;i<regions.length&&performance.now()<deadline;i+=12){
      const batch=regions.slice(i,i+12);
      ranked.push(...rankForestVillageSites(world,contract,batch,{firstSeed:first.seed,skip,
        occupied:mask.occupied,deadline,observations}));
      for(const region of batch)skip.add('civ:surface-v1:'+seed+':'+region.join(':'));
    }
    save(join(out,row.version+'.survey.json'),observations);
    fence();
  }else ranked.push(...orderFreshSites(sites,first,row.skip));
  for(const r of ranked){
    fence();
    const {site,region}=r,begin=performance.now()-r.elapsedMs,elapsed=()=>Math.ceil(performance.now()-begin);
    const siteArgs=forestVillage?[forestVillageSiteFlag(world,r)]:[];
    const trial={source:row.id,region:r,state:'no-window'};
    trials.push(trial);
    const hill=row.receiver==='institution';
    const forest=site.biome==='enchanted-forest'&&shopScreen&&forestPlanner;
    const pick=nominateFreshLot(world,site,contract,mask,{hill,reach:forest?192:105,step:5,deadline:begin+15000,
      ...(forest&&{forestPlanner,stats:trial.forest={}}),
      shopScreen:shopScreen&&(pose=>{
        const issue=shopScreen(pose);
        if(issue){
          trial.seatRefusals=(trial.seatRefusals??0)+1;
          trial.firstSeatRefusal??={...pose,...issue};
        }
        return issue;
      })});
    trial.init=elapsed();
    if(!pick||trial.init>=87500)continue;
    const dir=join(out,row.version+'_'+region.join(',')),reportPath=join(dir,'native-report.json');
    mkdirSync(dir);
    const bank=join(dir,'bank.json');
    if(!hill)save(bank,{seed,before,beforeSha256,site,siteSha256:hash(site),source:{
      canonicalId:row.id,sourceVersion:row.version,placementContractSha256:row.contractSha256}});
    const args=['--max-semi-space-size=64','tools/civilization/audit-original-city-service-terrain.mjs',
      builder,reportPath,String(seed),generator,region.join(','),row.id,
      hill?'--village-institution-probe':'--village-general-store-bank='+bank,
      ...siteArgs,'--capture-public-approach-course','--turn='+pick.turns,'--terrain-center='+pick.center.join(','),
      '--terrain-reach='+Math.max(32,Math.ceil(Math.max(...row.dimensions)/2)+12),'--geometry-directory='+geometry,...flags];
    Object.assign(trial,{args,pick,state:'timeout'});
    const log=join(dir,'log'),fd=openSync(log,'wx');
    let run;
    try{
      const timeout=87500-elapsed();
      if(timeout>0)run=spawnSync(process.execPath,args,{stdio:['ignore',fd,fd],timeout,killSignal:'SIGKILL'});
    }finally{closeSync(fd);}
    fence();
    trial.elapsed=elapsed();
    if(run?.status===0&&trial.elapsed<=90000){
      const bytes=readFileSync(reportPath),report=JSON.parse(bytes);
      trial.reportSha256=digest(bytes);
      trial.state=report.results[0].state;
      if(trial.state==='native-placement'){
        const files=readdirSync(dir).filter(f=>f.endsWith('.'+row.receiver+'.json'));
        assert.equal(files.length,1);
        const pairBytes=readFileSync(join(dir,files[0]));
        assert.deepEqual(report.site,site);
        assert.deepEqual([report.builderHead,report.builderTree],[request.builderHead,request.builderTree]);
        try{
          const grade=checkHillLog(readFileSync(log,'utf8'),report.results[0].accepted);
          const proof=verifyReplacement({pair:JSON.parse(pairBytes),report,contract,first,owners:mask,before,elapsedMs:elapsed()});
          trial.elapsed=elapsed();
          assert(trial.elapsed<=90000,'Lot deadline exceeded');
          trial.state='pending-root-reservation';
          const candidate={...proof.candidate,pairSha256:digest(pairBytes)};
          proposals.push(candidate);
          Object.assign(trial,{candidate,grade,review:proof.review});
        }catch(error){
          trial.state='held';
          trial.reason=error.message.slice(0,300);
        }
      }
    }else if(run?.status!=null)trial.state='process-failed';
    save(join(dir,'trial.json'),trial);
    console.log(row.id,site.id,trial.state,trial.elapsed);
    if(trial.state==='pending-root-reservation')break;
  }
}
assert.deepEqual(readSave(),before);
fence();
save(join(out,'handoff.json'),{commit,seed,requestSha256:pin,ownerObservation:input.stamp,stats,
  originals:sources.map(s=>s.old),setupMs,trials,proposals,grantsPlacementAuthority:false});
if(proposals.length!==sources.length)process.exitCode=2;
