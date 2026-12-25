// Verify and emit local one-site Defense pool handoffs. This never writes a registry, catalog or queue.
// node verify.mjs CHECKOUT SITE_DIR...    or    node verify.mjs CHECKOUT --check-existing ADMITTED_FIXTURE_DIR
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const [checkout,...args]=process.argv.slice(2),existing=args[0]==='--check-existing';
if(existing)args.shift();
assert(checkout&&args.length,'Pass CHECKOUT [--check-existing] EVIDENCE_DIR...');
const root=resolve(checkout);
const get=p=>import(pathToFileURL(resolve(root,p)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>JSON.stringify(value,null,2)+'\n';
const checker='tools/civilization/reviewed-ordinary-gatehouse-one-site-job.mjs';
const {verifyReviewedOrdinaryGatehouseJobSite}=await get(checker);
const {verifyCompanionPins}=await get('tools/civilization/read-tracked-pool-receipt.mjs');
const {projectVerifiedPool}=await get('tools/civilization/verified-pool-projection.mjs');
const {saveFingerprint}=await get('src/persistence.mjs');
const {FIXED_STEP}=await get('src/mobs/engine.mjs');
const {requireNewAlphaBuilding}=await get('src/civilization/alpha-building-scope.mjs');
const {deriveGatehouseGuardPosts}=await get('src/civilization/original-gatehouse-guard.mjs');
const {originalPlacedGatehouseGateGroups,deriveOriginalGatehouseGate}=await get('src/civilization/original-gatehouse-gate.mjs');
const {openVillagePlacementStage,villagePlacementStageScope}=await get('src/civilization/placement-stage.mjs');
const {describeProceduralSettlement}=await get('src/civilization/settlement-identity.mjs');
const {VILLAGE_ROAD_PAVING_ID}=await get('src/civilization/village-road.mjs');
const {NATIVE_WALL_GATE_PANEL}=await get('src/civilization/wall-gate-actuator.mjs');
const {pins}=await get('assets/civilization/ordinary-desert-production/catalog-pins.mjs');
const approvalBytes=gunzipSync(readFileSync(resolve(root,'assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
assert.equal(sha(approvalBytes),pins.expectedApprovalSha256);
const {admissions}=JSON.parse(approvalBytes);
const alphaSha=sha(readFileSync(resolve(root,'assets/civilization/alpha-1515-scope.mjs')));
const checkerSha256=sha(readFileSync(resolve(root,checker)));
const results=[];
for(const dir of args.map(p=>resolve(p))){
  const read=f=>readFileSync(resolve(dir,f));
  const report=read('actual-job-report.json'),pair=read('native-pair.json'),manifest=read('private-manifest.json'),
    native=read('native-report.json'),original=read('original-source.json'),runner=existsSync(resolve(dir,'actual-runner.mjs'))?read('actual-runner.mjs'):gunzipSync(read('actual-runner.mjs.gz'));
  const r=JSON.parse(report),{placement,paving}=JSON.parse(pair),m=JSON.parse(manifest),n=JSON.parse(native),blueprint=JSON.parse(original);
  const reportSha256=sha(report),nativePairSha256=sha(pair),manifestSha256=sha(manifest);
  const scope=villagePlacementStageScope(placement),stage=openVillagePlacementStage(paving,scope).stage;
  assert.equal(stage.plots.length,1);
  const [plot]=stage.plots, {canonicalId:id,sourceVersion:version,origin,turns}=plot;
  const biome=id.split(':')[2],role='gatehouse-guard',classification='village';
  requireNewAlphaBuilding(plot);
  assert.deepEqual([sha(original),blueprint.id,blueprint.biome,blueprint.type],[version,id,biome,'gatehouse']);
  const admitted=admissions.some(a=>a.canonicalId===id||a.sourceVersion===version);
  assert.equal(admitted,existing,existing?'Regression expects an already admitted source':'Already cataloged, refusing duplicate '+id);
  assert(!results.some(x=>x.receipt.id===id||x.receipt.version===version),'Duplicate original');
  const settlement=describeProceduralSettlement({id:scope.site,biome,classification});
  assert(settlement);
  assert.deepEqual([n.builderHead,n.saveUnchanged,n.productionQualified,n.site.id,n.site.biome,n.site.classification,n.generator,n.seed],
    [pins.expectedBuilderHead,true,false,scope.site,biome,classification,scope.generator,scope.seed]);
  const rows=n.results.filter(x=>x.canonicalId===id&&x.sourceVersion===version&&x.role===role&&x.state==='native-placement');
  assert.equal(rows.length,1);
  const {accepted}=rows[0],placementSha256=sha(placement),pavingSha256=sha(paving);
  assert.deepEqual([accepted.origin,accepted.turns,accepted.stageSha256,accepted.pavedStageSha256],[origin,turns,placementSha256,pavingSha256]);
  assert.deepEqual(accepted.mountedEntrances,blueprint.openings.map(({x,y,z,facing})=>({at:[x+origin[0],y+origin[1],z+origin[2]],facing,road:true})));
  assert.equal(accepted.mountedEntrances.length,2);
  const {courses}=accepted.interiors;
  assert(courses.some(c=>c.from==='south'&&c.to==='north'));
  assert(courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(t=>Number.isInteger(t)&&t>0)));
  assert.equal(m.version,r.version);
  assert.equal(r.manifest,manifestSha256);
  assert.equal(m.assets['./assets/civilization/alpha-1515-scope.mjs'],alphaSha);
  for(const path of ['services/'+version+'.json.gz','catalog-pins.mjs','production-approvals.json.gz','catalog.json.gz'])
    assert.match(m.assets['./assets/civilization/ordinary-desert-production/'+path],/^[0-9a-f]{64}$/);
  const entry={canonicalId:id,sourceVersion:version,role,biome,classes:[classification]};
  const verify=bytes=>{
    const artifactSha256=sha(bytes),gameplay={artifactSha256},bearing={artifactSha256:nativePairSha256};
    const evidence={bearing,road:bearing,gameplay,settingsSave:gameplay,offlineRecovery:gameplay};
    const q={...scope,classification,biome,origin,turns,placementAuthority:'ordinary',servicePath:'ordinary',placementSha256,pavingSha256,runtimeDependenciesSha256:manifestSha256};
    return verifyReviewedOrdinaryGatehouseJobSite({entry,sites:[{scope:q,evidence}],readArtifact:pin=>pin===nativePairSha256?pair:pin===artifactSha256?bytes:null});
  };
  const typedPins=await verify(report);
  assert.deepEqual(typedPins,[nativePairSha256,reportSha256]);
  // Re-pin the mutated bytes so a rejection proves semantics and not just file integrity.
  await assert.rejects(verify(Buffer.from(json({...r,cold:{...r.cold,open:true}}))),{code:'ERR_ASSERTION'});
  const gate=deriveOriginalGatehouseGate(blueprint,version),[{cells,rotation}]=originalPlacedGatehouseGateGroups(blueprint,plot);
  const installed=JSON.parse(stage.staged.pack2[0]).cells.filter(c=>c[3]===NATIVE_WALL_GATE_PANEL);
  assert.deepEqual(installed.map(c=>c.slice(0,3).join()).sort(),cells.map(c=>c.join()).sort());
  assert(installed.every(c=>c[4]?.open===true&&c[4]?.rotation===rotation));
  assert.equal(gate.facing,'south');
  assert.deepEqual([r.close.open,r.reopen.open],[false,true]);
  assert(r.steps.some(s=>s.phase==='normal stock Place closed all '+cells.length+' panels'));
  assert(r.steps.some(s=>s.phase==='normal stock Place reopened all '+cells.length+' panels with origin stopped'));
  assert([r.close.pose,r.reopen.pose].every(p=>p.onGround&&p.creative===false&&p.seed===scope.seed));
  for(const sample of [r.held,r.closed,r.saved,r.cold,r.coldOpenedGate]){
    assert.deepEqual(sample.receipts,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
    assert.deepEqual(sample.road,stage.road.map(()=>VILLAGE_ROAD_PAVING_ID));
    for(const k of ['profile','manual14','pack3','pack5',...(stage.staged.constructionFence?['constructionFence']:[])])
      assert.equal(sample.owners[k],sha(JSON.stringify(stage.staged[k])),k);
  }
  assert.notEqual(r.closed.owners.pack2,r.held.owners.pack2);
  assert.notEqual(r.coldOpenedGate.owners.pack2,r.cold.owners.pack2);
  const posts=deriveGatehouseGuardPosts(blueprint);
  assert.equal(r.guardRoom.actor.id,r.guardGateway.actor.id);
  for(const [observed,[x,z]] of [[r.guardRoom,posts.cells.at(-1)],[r.guardGateway,posts.cells[0]]]){
    const [px,py,pz]=observed.actor.position;
    assert(Math.hypot(px-origin[0]-x-.5,pz-origin[2]-z-.5)<.18&&[0,-.5].some(delta=>Math.abs(py-origin[1]-posts.level-delta)<.18),'Guard outside post');
  }
  const dayRecord=bytes=>{
    const {payload,checksum}=JSON.parse(bytes);
    assert.equal(saveFingerprint(payload),checksum);
    const day=JSON.parse(payload);
    assert.deepEqual([day.version,day.id,day.placement],[1,r.guardGateway.id,placementSha256]);
    return day;
  };
  const workday=dayRecord(r.day);
  let warmup;
  if(r.warmup){
    const w=r.warmup, savedDay=dayRecord(w.workday);
    assert.equal(sha(read('warmup.mjs')),r.warmupSourceSha256);
    assert.deepEqual([w.scope,w.plot,w.pair,w.placementSha256,w.pavingSha256,w.guardId,w.source,w.ordinaryLocationVerified],
      [scope,plot,nativePairSha256,placementSha256,pavingSha256,r.guardRoom.id,'primary',true]);
    assert.equal(w.workdaySha256,sha(w.workday));
    assert(r.guardRoom.restored&&r.guardGateway.restored,'No genuine workday restore after native guard preparation');
    assert.deepEqual([w.fixedStep,w.trace.length,w.postSeconds],[FIXED_STEP,w.steps,(w.steps-w.postTick)*FIXED_STEP]);
    assert(w.postSeconds>0&&w.postSeconds<60&&w.postTick>1);
    assert.deepEqual(w.columns,['tick','intent','state','grounded','x','feet','z','duty']);
    assert.deepEqual(w.course.map(([x,y,z])=>[x,z]),posts.cells.map(([a,b])=>[origin[0]+a+.5,origin[2]+b+.5]));
    for(const [i,t] of w.trace.entries()){
      const [tick,intent,state,grounded,x,y,z,duty]=t;
      assert(tick===i+1&&grounded&&['idle','active'].includes(state)&&[x,y,z].every(Number.isFinite));
      assert.equal(intent,tick<w.postTick?'walk-to-guard-room':'staff-guard-room');
      assert.equal(duty,tick<w.postTick?null:'staff-guard-room');
      const prev=i?w.trace[i-1].slice(4,7):w.course[0];
      assert(Math.hypot(x-prev[0],y-prev[1],z-prev[2])<.18,'Discontinuous guard route');
      if(duty)assert(Math.hypot(...[x,y,z].map((v,j)=>v-w.course.at(-1)[j]))<.18,'Guard off duty point');
    }
    assert(w.course.every(p=>w.trace.some(t=>Math.hypot(...p.map((v,j)=>v-t[4+j]))<.18)),'Skipped authored post course cell');
    assert.deepEqual(savedDay.movement.position,w.trace.at(-1).slice(4,7));
    assert.equal(savedDay.movement.shift,0);
    assert.notEqual(w.workday,r.day);
    warmup={sourceSha256:r.warmupSourceSha256,method:w.method,steps:w.steps,dt:w.fixedStep,postSeconds:w.postSeconds,
      workdaySha256:w.workdaySha256,restoredBeforeGateDuty:true,placementAndPavingRechecked:true,traceVerified:true};
  }
  assert.equal(workday.movement.shift,1);
  const images=Object.fromEntries(readdirSync(dir).filter(f=>/\.png$/i.test(f)).sort().map(f=>[f,sha(read(f))]));
  const shotPins=['gateImage','guardImage','watchImage','saveImage','reopenImage','visual'].flatMap(k=>r[k]?.pngSha256?[r[k].pngSha256]:[]);
  assert(shotPins.every(pin=>Object.values(images).includes(pin)),'Missing or changed screenshot');
  const receipt={schema:'mythwrought.business-defense-job-ready.v1',id,version,title:blueprint.architecture.kind,role,
    scope:{...scope,region:scope.site.split(':').slice(-2).map(Number),biome,classification,name:settlement.name,origin,turns},
    worker:{id:r.guardGateway.id,room:posts.room,gateway:posts.gateway,courseCells:posts.cells.length,duties:[r.guardRoom.intent,r.guardGateway.intent],workdaySha256:sha(r.day)},
    fixture:{openingId:gate.openingId,asset:gate.asset,rotation,panels:cells.length,entrances:accepted.mountedEntrances,pavers:stage.road.length},
    job:'The same grounded guard staffed the guard room and watched the gateway. Stock Place closed the grouped gate. Settings Save preserved the closed gate and workday. The guard restored and Place reopened the full gate offline with the origin stopped.',
    verifiedFunctional:true,ordinarySitesVerified:1,catalogSitesRequired:2,admitted:false,cataloged:false,agent:'Business Pool 09 Defense',
    sourceHead:r.officialBase,builderHead:n.builderHead,builderTree:n.builderTree,alphaScopeSha256:alphaSha,reportSha256,nativePairSha256,manifestSha256,
    nativeReportSha256:sha(native),runnerSha256:sha(runner),...(warmup&&{warmup}),placementSha256,pavingSha256,stage:m.version,screenshots:images};
  assert(verifyCompanionPins(receipt,read));
  for(const path of ['actual-job-report.json','native-pair.json','private-manifest.json'])
    assert.equal(verifyCompanionPins(receipt,name=>name===path?Buffer.from('changed'):read(name)),false);
  const receiptPath=basename(dir)+'/job-ready-receipt.json';
  const candidate={id,version,stage:'job-ready',eligibility:'job-verified',verifiedReady:true,
    evidence:{sourceSeal:version,jobReportSha256:reportSha256,nativePairSha256,manifestSha256,receiptPath}};
  const checked={checker,checkerSha256,typedPins,oneSiteChecker:'pass',changedColdGateRefused:true,companionPinsVerified:true,
    changedCompanionsRefused:true,confirmedRegistrySha256:pins.expectedApprovalSha256,localProjectionOnly:true,alreadyAdmitted:admitted,
    actualSourceSha256:version,placementSha256,pavingSha256,manifestSha256,reportSha256,nativePairSha256,stockRoutes:courses.length,
    actualSettingsSave:r.steps.find(s=>s.phase==='normal Settings Save verified'),coldOrigin:r.originClosed,coldResponses:r.custody.launches[1].responses.length,
    guardRestored:r.restored.restored,workerId:r.restored.id,fullGatePanels:cells.length,wallMs:r.steps.at(-1).ms};
  results.push({dir,checked,receipt,candidate,receiptPath});
}
// Feed only this local batch to the repository's strict projection with the actual canonical exclusions.
// This does not measure, replace, or edit the shared queue.
const entries=results.map(x=>x.candidate);
const queue={revision:'private-one-site-check',registry:{approvedCount:admissions.length,alphaTarget:1515},
  rows:entries,eligibilityPool:{workingJobCandidates:entries,workerFreeCandidates:[]}};
const projected=projectVerifiedPool(queue,admissions,path=>results.find(r=>r.receiptPath===path)?.receipt);
assert.equal(projected.count,existing?0:entries.length);
if(!existing){
  assert.equal(projectVerifiedPool(queue,admissions,path=>({...results.find(r=>r.receiptPath===path)?.receipt,manifestSha256:'0'.repeat(64)})).count,0);
  for(const {dir,receipt,checked,candidate} of results){
    const entry=projected.entries.find(e=>e.id===receipt.id);
    assert.deepEqual(entry.evidence,candidate.evidence);
    checked.localProjection={status:'accepted',entry,alteredManifestPinRefused:true,sharedQueueChanged:false};
    for(const [file,body] of [['job-ready-receipt.json',receipt],['typed-checked.json',checked]]){
      const path=resolve(dir,file),content=json(body);
      if(existsSync(path))assert.equal(readFileSync(path,'utf8'),content,'Refusing to overwrite differing '+path);
      else writeFileSync(path,content,{flag:'wx'});
    }
  }
}
console.log(json({mode:existing?'admitted regression, no receipts written':'private one-site batch',canonicalCount:admissions.length,localVerifiedCount:projected.count,
  sources:results.map(({receipt})=>({id:receipt.id,report:receipt.reportSha256,pair:receipt.nativePairSha256,manifest:receipt.manifestSha256}))}));
