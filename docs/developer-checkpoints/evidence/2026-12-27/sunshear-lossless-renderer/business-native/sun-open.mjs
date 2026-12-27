// Sunshear detached supervisor. The default checks pins, worker, pristine archive and request only.
// A single explicit --lot invocation starts one stock-supervised Town attempt.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
const start = performance.now(), self = fileURLToPath(import.meta.url);
const [mode='--check', token, out, ...rest] = process.argv.slice(2);
const [kind,slot]=token.split(":");
const dry = mode === '--check';
assert((dry && !out || mode === '--lot' && out) && !rest.length);
const env = JSON.parse(await readFile(new URL('./sun-pins.json',import.meta.url)));
const pin = env[kind];
assert(pin && kind==='sunshear');
const hints=await readFile('../sun-fresh.json');
assert.equal(createHash('sha256').update(hints).digest('hex'),pin.hints);
const choices=Object.fromEntries(JSON.parse(hints).candidates.map(({coords},i)=>[i+1,coords]));
assert(Object.hasOwn(choices, slot));
const [rx,rz,x,z] = choices[slot];
const load = f => import(pathToFileURL(resolve(f+'.mjs')));
if (!process.send && !dry) {
  const {runSupervisedInitialPrestige} = await load('tools/civilization/prestige-lot-supervisor');
  const result = await runSupervisedInitialPrestige([mode,token,out], { file:self, dispatchStart:start,
    onPhase:e=>console.error(e.phase,e.atMs) });
  if (result.stderr) console.error(result.stderr);
  console.log(result.stdout || JSON.stringify(result));
  process.exitCode = result.code;
} else {
  const phase = name => process.send?.({phase:name});
  const sha = b => createHash('sha256').update(b).digest('hex'), hash = o => sha(JSON.stringify(o));
  const git = (...args) => execFileSync('git',args,{maxBuffer:32*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
  const tip = 'be6c9e21c9441481bcc7a52cbd68af9ee7e0b7e7';
  const blob = path => git('show',tip+':'+path);
  const {id,v:sourceVersion,p:placementContractSha256}=pin, biome=id.split(':')[2];
  const source={canonicalId:id,sourceVersion,placementContractSha256};
  const seed=1417612859, generator='mythwrought-world-ascension-v120';
  const scope={site:'civ:surface-v1:'+ [seed,rx,rz].join(':'), seed, generator};
  const height=JSON.parse(hints).candidates[slot-1].pad+1;
  assert(Number.isSafeInteger(height));
  const request = {scope,source,biome,height,terrainCenter:[x,z],terrainReach:JSON.parse(hints).terrainReach,alternate:0};
  const save = (name,data) => writeFile(join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  const summary={source,scope,admitted:false,authority:'detached-only',ok:false,jobReady:false,installed:false,
    scriptSha256:sha(await readFile(self)), checkedTip:tip};
  if (!dry) await mkdir(out);
  try {
    phase('verify-frozen-source');
    summary.rendererSha256=sha(await readFile('src/terrain-mesh-composition.mjs'));
    assert.equal(summary.rendererSha256,'5554e76ca735e0a74a0f8567710bcd95ad19731525cb14049e9e447927f018e2');
    summary.stockRendererSha256=sha(blob('src/terrain-mesh-composition.mjs'));
    assert.equal(summary.stockRendererSha256,'f435edc6ea86215800098488f172da9bdb53fb11ea2fe1c9b235d9745b3f4448');
    summary.approvalsSha256='3b92225b7cf90d5ee75ec54b7f49b81eb85759a47be1bb47e5dd24c67dfe0f65';
    assert.equal(git('rev-parse','origin/development').toString().trim(),tip,'Update exclusion review for a new tip');
    const manifest='assets/civilization/alpha-1515-scope.mjs';
    summary.alphaSha256=sha(blob(manifest));
    assert.equal(summary.alphaSha256,'ff853ff96e3eae37975ca63785f20cfe7b054d313e56d0263cc08bfa27db9563');
    assert.equal(sha(await readFile(manifest)),summary.alphaSha256);
    const approvals=blob('assets/civilization/ordinary-desert-production/production-approvals.json.gz');
    assert.equal(sha(approvals),'3b92225b7cf90d5ee75ec54b7f49b81eb85759a47be1bb47e5dd24c67dfe0f65');
    const {admissions}=JSON.parse(gunzipSync(approvals));
    assert.equal(admissions.length,613);
    assert(!admissions.some(r=>r.canonicalId===id||r.sourceVersion===sourceVersion));
    const {requireNewAlphaBuilding}=await load('src/civilization/alpha-building-scope');
    requireNewAlphaBuilding(source);
    const file=resolve('../sun1168-'+kind+'.json'), builder=resolve('../builder');
    const bytes=await readFile(file), report=JSON.parse(bytes);
    summary.intrinsicSha256=sha(bytes);
    assert.equal(summary.intrinsicSha256,pin.intrinsic);
    const {assessIntrinsicReuse,builderIdentity}=await load('tools/civilization/prefab-intrinsic-reuse');
    const {pins}=await load('assets/civilization/ordinary-desert-production/catalog-pins');
    const check=await assessIntrinsicReuse({root:process.cwd(),builder:await builderIdentity(builder),approvedBuilderHead:pins.expectedBuilderHead,
      reportBytes:bytes,reportSha256:summary.intrinsicSha256,request:{...source,turns:0,allowCompactPack1:true,mode:'--selected-hearth-services'}});
    assert.equal(check.decision,'reuse',JSON.stringify(check.reasons));
    const [row]=report.results, {placement,workday:w}=row;
    assert.deepEqual([report.results.length,row.state,row.turns,row.biome,row.category,w.occupation,w.derivedFromOriginalRooms],
      [1,'native-compatible',0,biome,id.split(':')[1],'inventory-clerk',true]);
    assert.equal(hash(placement),source.placementContractSha256);
    assert.deepEqual(w.verifiedMovementTicks,pin.ticks);
    const {inventoryInspectionFor}=await load('src/civilization/original-inventory-inspection');
    const role=inventoryInspectionFor({...source,turns:0});
    assert.deepEqual(w.nativeBinding,role);
    assert.deepEqual([role.settlement,role.placementContractSha256],['town',source.placementContractSha256]);
    const geometry=gunzipSync(await readFile(join(file+'.geometry',sourceVersion+'.json.gz')));
    assert.equal(sha(geometry),sourceVersion);
    const original=JSON.parse(geometry);
    assert.equal(original.placements.length,pin.n);
    assert.equal(role.fixtures.length,original.placements.filter(f=>f.role==='furnishing').length);
    assert.deepEqual(new Set(role.inspectionStations.map(f=>role.fixtures[f.fixture].numericId)),new Set([172]));
    const mounted=structuredClone(original.placements);
    const swaps={glimmerroot:[4103,4106],skyterrace:[5115,5117],bridgefrost:[3424,3427]}[kind]??[];
    assert.deepEqual(row.fixtureOverrides,swaps.map(i=>[i,{asset:'pack4:059',numericId:172}]));
    for(const [i,patch] of row.fixtureOverrides){
      assert.equal(mounted[i].asset,'live:wood');
      Object.assign(mounted[i],patch);
    }
    for(const fixture of role.fixtures)assert(mounted.some(p=>p.role==='furnishing'&&
      (fixture.block!==undefined?p.asset.startsWith('live:'):p.asset===fixture.asset)&&p.at.join()===fixture.at.join()));
    const {settlementClassAtRegion,matchesPrimarySettlementBiome,settlementBiomeAt}=await load('src/civilization/site-discovery');
    assert.equal(settlementClassAtRegion(seed,rx,rz),'town');
    assert(matchesPrimarySettlementBiome(seed,rx,rz,biome));
    assert.equal(settlementBiomeAt(x,z,seed),biome);
    const historic=blob('docs/developer-checkpoints/evidence/2026-12-25/prestige-owner-preflight/owners953.json');
    assert.equal(sha(historic),'cc5683d7613c9c1b026019545bcd508506c68879eb175a02e64a155ac77e313b');
    assert(!JSON.parse(historic).rows.some(r=>r.owner===id||r.version===sourceVersion||r.seed===seed&&r.region.join()===[rx,rz].join()));
    const extra=await readFile('../sun-owner.json');
    assert.equal(sha(extra),'e0f6e52268a87b196f1325e7ee0af46ab2a857a6b8530d3e5b12c5ce93af9475');
    const evidence=JSON.parse(extra);
    assert.equal(evidence.head,tip);
    assert(!evidence.previousSites.includes(scope.site));
    const path='docs/developer-checkpoints/evidence/2026-12-24/snowbarley-grain-job-ready/native-pair.json';
    const raw=blob(path), donor=JSON.parse(raw);
    assert.equal(sha(raw),'a621e1d9d8eba08b7be3ab75798a9eec3fd11307575790b76fdae41bccef0981');
    const {openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope}=await load('src/civilization/placement-stage');
    const {isUntouchedTownSave}=await load('tools/civilization/desert-town-passive-receiver');
    assert.deepEqual(donor.scope,{site:'civ:surface-v1:1417612859:-4:-3',seed,generator});
    assert(consecutiveVillageRoadStages(donor.placement,donor.paving,donor.scope));
    const before=openVillagePlacementStage(donor.placement,donor.scope).stage.before;
    assert(isUntouchedTownSave(before,seed));
    assert.equal(hash(before),'7989f6716eb86f56426712a69e843e888c556b70fc411fb49fc452f1e11cafae');
    request.bank={path,sha256:sha(raw),beforeSha256:hash(before)};
    const audit='tools/civilization/audit-original-city-service-terrain.mjs',auditUrl=pathToFileURL(resolve(audit)).href;
    const text=await readFile(audit,'utf8');
    const stock=blob(audit);
    assert.equal(sha(stock),'68e20d8e8feb4887069c11039e502fc46300693789622dfaa710a117d1b33d08');
    assert.equal(sha(text),'fa7d3b4d92470eb1d3e52e72bde0e5fa0ac05d854d008bb96386000b3eda4c20');
    summary.audit={path:audit,original:sha(stock),candidate:sha(text)};
    if (dry) {
      console.log(JSON.stringify({...summary,request,sourceCheck:check.decision,verifiedMovementTicks:w.verifiedMovementTicks,
        detachedPreflight:true,worldOpened:false,lotAttempted:false,reservation:false,checkedHistoricalRegionsOnly:true}));
    } else {
      const bank=join(out,'source-bank.json'), outfile=join(out,'native-report.json');
      await writeFile(bank,raw,{flag:'wx'});
      await save('request.json',request);
      await save('role-source.json',{source:id,version:sourceVersion,contract:source.placementContractSha256,role});
      await save('contract.json',placement);
      summary.requestSha256=sha(await readFile(join(out,'request.json')));
      process.argv=[process.execPath,resolve(audit),builder,outfile,String(seed),generator,rx+','+rz,id,
        '--town-hearth-workplaces='+file,'--turn=0','--pave-hearth-workplaces','--capture-public-approach-course',
        '--terrain-center='+x+','+z,'--terrain-reach='+request.terrainReach,'--town-site=0','--min-base-y='+height,'--max-base-y='+height,'--geometry-directory='+file+'.geometry','--source-stage='+bank];
      phase('discover-and-audit-ordinary-town');
      const events=[],log=console.log;
      console.log=(...args)=>{try{const r=JSON.parse(args[0]);if(r.ordinaryHillSurvey)phase(r.ordinaryHillSurvey.poses?.length?"ranked-hill-poses":"no-ranked-hill-poses");if(r.seedParcelRefusal)phase(r.seedParcelRefusal);if(r.institutionHillHeightPick)phase("evaluate-hill-pose");if(r.canonicalId===id)phase("finished-source");if(r.ordinaryHillSurvey||r.institutionHillHeightPick||r.gatehouseApproaches||r.seedParcelRefusal||r.gatehouseApproachRefusal)events.push(r);}catch{}log(...args);};
      try {await import(auditUrl);} finally {console.log=log;await save('rank.json',events);}
      phase('verify-and-seal-detached-result');
      const reportBytes=await readFile(outfile), native=JSON.parse(reportBytes);
      summary.nativeReportSha256=sha(reportBytes);
      assert.deepEqual([native.site.id,native.site.classification,native.site.biome,native.saveUnchanged,native.hearthEvidenceSha256],
        [scope.site,'town',biome,true,summary.intrinsicSha256]);
      assert.deepEqual(native.sourcePlacementStage,{scope:donor.scope,archiveSha256:sha(raw),slot:'before'});
      const [r]=native.results;
      assert.equal(native.results.length,1);
      assert.equal(r.state,'native-placement',JSON.stringify([r.refusals,r.mountedRefusals,r.institutionHillRefusals]).slice(0,1400));
      const a=r.accepted;
      assert.equal(a.origin[1],height);
      assert(a.pavedStageSha256 && a.interiors.occupation==='inventory-clerk');
      const {placement:built,paving}=JSON.parse(await readFile(outfile+'.'+id.replaceAll(':','-')+'.workplace.json'));
      assert.deepEqual(villagePlacementStageScope(built),scope);
      assert(consecutiveVillageRoadStages(built,paving,scope));
      assert.deepEqual([sha(built),sha(paving)],[a.stageSha256,a.pavedStageSha256]);
      const p=openVillagePlacementStage(built,scope).stage,q=openVillagePlacementStage(paving,scope).stage;
      assert.deepEqual(p.before,p.before.constructionFence?{...before,constructionFence:[null]}:before);
      assert(p.staged.manual14[0]);
      assert.deepEqual(q.staged.constructionFence,p.staged.constructionFence);
      assert.deepEqual(q.staged.manual14,p.staged.manual14);
      assert.deepEqual(p.plots,[{canonicalId:id,sourceVersion,origin:a.origin,turns:0}]);
      assert.deepEqual(q.plots,p.plots);
      assert.deepEqual(p.staged,q.before);
      assert(q.road.length>0);
      const course=a.publicApproachCourse;
      assert.deepEqual([course.contractSha256,course.placementSha256,course.companionPavingSha256],[source.placementContractSha256,sha(built),sha(paving)]);
      for(const leg of [course.winner.forward,course.winner.reverse])assert(leg.ok&&leg.frames>0&&leg.reached===course.winner.course.length);
      const world=point=>point.map((v,i)=>v+a.origin[i]);
      assert.deepEqual(a.interiors,{occupation:role.occupation,route:role.routeOffset.map(world),publicCell:world(role.publicCell)});
      const pairBytes=JSON.stringify({scope,placement:built,paving})+'\n';
      await writeFile(join(out,'pair.json'),pairBytes,{flag:'wx'});
      const {nativeOwnerGeometry}=await load('tools/civilization/prestige-owner-claims');
      const geom=nativeOwnerGeometry(JSON.parse(pairBytes),{canonicalId:id,sourceVersion,dimensions:placement.dimensions,orientations:[0]},a.institutionRoad?.course);
      assert.deepEqual([geom.site,geom.origin,geom.turns],[scope.site,a.origin,0]);
      await save('historical-geometry.json',{candidate:geom,screen:{indexSha256:sha(extra),checked:evidence.previousSites.length,queueInputSupplied:false,reservation:false},authority:false});
      Object.assign(summary,{ok:true,saveUnchanged:true,site:native.site,pose:{origin:a.origin,turns:0},
        pairSha256:sha(pairBytes),placementSha256:sha(built),pavingSha256:sha(paving),beforeSha256:hash(p.before),roadCells:q.road.length});
    }
  } catch(e) {
    if (dry) throw e;
    summary.failure=String(e.stack).slice(0,2500);
    process.exitCode=1;
  }
  if(!dry) {
    summary.milliseconds=Math.round(performance.now()-start);
    await save('summary.json',summary);
  }
}
