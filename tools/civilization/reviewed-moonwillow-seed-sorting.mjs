// q1463 only. Preserve the distinction between a photographic union and a closed-session proof.
// The archived intake is immutable. No caller-supplied map or reviewer may backfill a missing observation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {seedSortingFor} from '../../src/civilization/original-seed-sorting.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody-observed.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {shopWarmFrameReady} from './shop-warm-exterior-plan.mjs';
import {nativeOwnerGeometry} from './prestige-owner-claims.mjs';

const eq=assert.deepStrictEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const candidate='r1:greenhouse:enchanted-forest:large:003',sourceVersion='0fb5b43a8e64cef4911fefc8a4f4b3666e397c115318db7e13304915f73226ed';
const source={path:'src/building-pool/builder-8/session08-services.mjs',blob:'16d49059d1de741de8a9b14c04d62edadd16196d'};
const head='50db024add3aa49f65a4ae6c3578d0b962979f4d';
const placementContractSha256='0905b624d7918cc1ed594ec9dbf60bca7dae64b8143a72c4e8b4a1b206bed594';
const manifest='bee12ea5b2cae2e13719ab0c769c2e819e0a4e58898fd038991681ce6af799ec';
// These stock audit digests anchor the complete original raw member lists. They are not approvals.
const audits={
  'A2-held':'6b69cb6fa7a01877b96136981e362b80db7bedd89fa23001340fe38b7a8a87e7',
  'A2-exterior':'cfb58d6b4e6bb9f8ef1aefd921ba057da489df9c288899fb5a438191c8fee5a5',
  'A2-occlusion-refusal':'5a1e3142fcd879b19a192a6ddf88313c2f2517233f510290048db92d769bbe9a',
  'A2-return':'6592632a0864c8653124ffdd17d1e35861079270852659ea2760bdd73f06a8cd',
  'B-complete':'7d6a4b8f77cd2206e45c12123ab27b7ee6bd7054c24765e2c8b7e627afb32258'
};
export function moonwillowSeedSortingArtifacts(){
  return {reservation:'604f8bf5faaba06201af2d0ee9e35749d421dbf8b6fb15f2a25eb10ed08d1cf4',
    role:'aa87b2fafc5ecf2193d6a2ef4b5628fc0fdfb83fa6d782c2a7814698fb4a381d',
    audits:{...audits},sites:[
      {label:'A2',site:'civ:surface-v1:22403:373:10',report:'adf49df302ae8dab9706217f02910e21b5332daf4c16650fccb48cccc914c9b1',
        pair:'b13e52be21502db42c117ff8c9f0803e866772dc87e91f66efbb4a650239edba',
        native:'0cd168a266bf868e7f0a210a28e6b7ab5d3798c5810598c37bf7b22289de67fd',
        returning:'7bf021522ef548c89c05a8df2104f24b01e8859e9fda8d980760dfa0ed8ef7fc'},
      {label:'B',site:'civ:surface-v1:32232:-474:-144',report:'9bc2704d8c116ce0ed9f1c7981fc6d56993f9eaa34e54e978725835be4542276',
        pair:'d31e6a9e93b22aee4a1eea61edfa44fd0ed7e8cba91ed9e4e6be240d206db8b2',
        native:'9a8971573996ecc39512e78311273f85aca930f14371225cdf1492c2d88c23fc'}
    ],independent:null,direct:null};
}
export function reviewedMoonwillowSeedSortingFor(e){
  if(e?.canonicalId!==candidate||e.sourceVersion!==sourceVersion||e.turns!==0||e.role!=='seed-sorter'||
      e.biome!=='enchanted-forest'||!Array.isArray(e.classes)||e.classes.length!==1||e.classes[0]!=='town'||
      !e.placement||hash(e.placement)!==placementContractSha256)return;
  const role=seedSortingFor(e);
  if(role?.placementContractSha256===placementContractSha256)return role;
}
async function openArchive(readArtifact){
  const data=new Map(),checks={},files={};
  async function load(pin){
    assert.match(pin,/^[0-9a-f]{64}$/);
    if(!data.has(pin)){
      const b=await readArtifact(pin);
      assert(b!=null,'Missing Moonwillow artifact '+pin);
      const bytes=Buffer.from(b);
      eq(sha(bytes),pin,'Changed Moonwillow artifact '+pin);
      data.set(pin,bytes);
    }
    return data.get(pin);
  }
  for(const [key,pin] of Object.entries(audits)){
    const check=checks[key]=JSON.parse(await load(pin));
    for(const [name,digest] of Object.entries(check.pinmap)){
      if(Object.hasOwn(files,name))eq(files[name],digest);
      files[name]=digest;
      const b=await load(digest);
      if(name.endsWith('.png'))assert(b.length>1000&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
    }
  }
  const json=f=>JSON.parse(data.get(files[f]));
  return {files,json,checks,pins:[...data.keys()]};
}
const world=origin=>at=>at.map((n,i)=>origin[i]+n);
function mounted(bp,plot){
  const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});
  eq(staticPlacements,bp.placements);eq(staticPlacements.length,18251);
  const blocks={'live:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD};
  return staticPlacements.map(c=>{
    const {asset,role}=c,at=world(plot.origin)(c.at);
    if(Object.hasOwn(blocks,asset))return {at,role,asset,manual:false,id:blocks[asset]};
    assert(/^pack[234]:/.test(asset));
    const {numericId:id,orientation,variant}=resolveHearthCell(c);
    return {at,role,asset,manual:asset.startsWith('pack4:'),id,orientation,...(variant!=null?{variant}:{})};
  });
}
function nativeProof({files,json},entry,role,a,p){
  const {scope,plot,key}=p;
  eq([scope.site,p.owner,p.version,p.leg,plot.turns,p.fresh,p.pairSha256,p.nativeSha256,p.roleSha256,p.placementContractSha256],
    [a.site,candidate,sourceVersion,a.label,0,true,a.pair,a.native,hash(role),placementContractSha256]);
  for(const [f,pin] of Object.entries(p.members))eq(files[key+'/'+f],pin);
  const read=f=>json(key+'/'+f+'.json'),pair=read('pair'),g=read('geometry'),native=read('native'),columns=read('columns');
  eq(read('contract'),entry.placement);eq(read('role'),role);eq(pair.scope,scope);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const base=openVillagePlacementStage(pair.placement,scope).stage,stage=openVillagePlacementStage(pair.paving,scope).stage;
  const [n]=native.results,w=n.accepted;
  eq([native.results.length,n.state,n.canonicalId,n.sourceVersion,w.origin,stage.plots,stage.road],
    [1,'native-placement',candidate,sourceVersion,plot.origin,[plot],p.nativePavers]);
  const placementSha256=sha(pair.placement),pavingSha256=sha(pair.paving);
  eq([w.stageSha256,w.pavedStageSha256],[placementSha256,pavingSha256]);
  eq(g.signed,nativeOwnerGeometry(pair,entry.placement,w.institutionRoad.course));eq(g.pavers,stage.road);
  eq([g.geometrySha256,g.extraPavers,columns.fullDistinctXZ],[p.geometrySha256,0,p.unionXZ]);
  for(const path of [w.publicApproachCourse.winner,g.access.customer,g.access.road.walk])assert(path.forward.ok&&path.reverse.ok);
  for(const walk of [g.access.worker.outward,g.access.worker.returning])assert(walk.grounded&&walk.ok&&walk.reached===role.routeOffset.length);
  eq([files[key+'/original-source.json'],read('original-source').id],[sourceVersion,candidate]);
  return {rows:mounted(read('original-source'),plot),scope:{...scope,classification:'town',biome:entry.biome,turns:0,origin:plot.origin,
    placementAuthority:'ordinary',servicePath:'ordinary',placementSha256,pavingSha256,runtimeDependenciesSha256:manifest,baselineSha256:hash(base.before)}};
}
function serviceProof({files,json,checks},role,a,p,scope,functional){
  const dir=p.key+'-service/',read=f=>json(dir+f+'.json'),r=read('report'),c=r.cold,day=read('workday');
  const position=world(p.plot.origin),route=role.routeOffset.map(position),point=position(role.publicCell),id=a.site+':'+role.key+':seed-sorter';
  const handoff={canonicalId:candidate,sourceVersion,point,cycle:1};
  const ledger=files[dir+'ledger.json'],workday=files[dir+'workday.json'],returning=a.label==='A2';
  eq([files[dir+'report.json'],r.scope,r.plot,r.role,r.sourceContractSha256,r.pairSha256,r.nativeReportSha256,r.manifestSha256,
    files[dir+'private-manifest.json'],r.placementSha256,r.pavingSha256,r.head,r.rootGoTranscriptionSha256],
    [a.report,p.scope,p.plot,role,placementContractSha256,a.pair,a.native,manifest,manifest,scope.placementSha256,scope.pavingSha256,head,files['GO.json']]);
  eq([r.workerId,r.nativeWorkers,r.handoff,r.trades,r.installed,r.verified,r.installedFunctional,r.admitted,r.poolCredit,r.errors],
    [id,[{contract:role,route,publicCell:point}],handoff,[],true,!returning,!returning,false,false,[]]);
  for(const station of role.seedStations){
    const hit=r.closestStations[station.waypoint];
    for(const k of Object.keys(station))eq(hit[k],station[k]);
    eq([hit.point,hit.mode],[route[station.waypoint],'grounded-actor']);
  }
  eq([r.warmTrace[0].completedCycles,r.warmTrace.at(-1).completedCycles,r.beforeHandoff.duty.handoff,r.beforeHandoff.duty.offer.point,
    r.beforeHandoff.duty.offer.service,r.beforeHandoff.confirmationVisible],[0,1,null,point,'seed-sorting',true]);
  for(const snapshot of [r.afterHandoff,c.snapshot]){
    eq([snapshot.acceptance.tradeAvailable,snapshot.acceptance.citizens,snapshot.duty,snapshot.confirmationVisible],
      [false,[id],{offer:null,handoff},false]);
  }
  for(const file of ['role-before-save','saved-before-cold','functional-cold-before-image']){
    const record=read(file);
    for(const key of ['scope','plot','pairSha256','handoff','beforeHandoff','afterHandoff','warmTrace','seedWorkday'])eq(record[key],r[key]);
  }
  eq(r.coldCache,r.warmCache);
  eq([r.coldCache.online,r.coldCache.controller],[false,r.custody.origin+'/sw-m5.js']);
  const privateManifest=read('private-manifest');
  for(const path of ['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs',
    './assets/civilization/ordinary-desert-production/services/'+sourceVersion+'.json.gz']){
    assert.match(r.coldCache.entries[path],/^[a-f0-9]{64}$/);
    eq(r.coldCache.entries[path],privateManifest.assets[path]);
  }
  eq([r.saved,r.settingsSave],Array(2).fill('World edits verified and saved'));
  eq([r.workdaySha256,c.workdaySha256,files[dir+'cold-workday.json']],Array(3).fill(workday));
  eq([r.ledgerBeforeSha256,r.ledgerSha256,c.ledgerSha256,files[dir+'cold-ledger.json']],Array(4).fill(ledger));
  eq(saveFingerprint(day.payload),day.checksum);
  eq(JSON.parse(day.payload),{version:1,id,placement:r.placementSha256,movement:r.savedMovement,handoff});
  assert(routePosition(r.savedMovement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
  eq([c.owners,c.handoff,c.worker,c.worker.id,c.worker.restored,c.worker.actor.grounded,c.worker.completedCycles],
    [r.warmOwners,handoff,c.snapshot.worker,id,true,true,1]);
  eq([r.originClosed,c.originState,c.offline,c.glError,c.contextLost,c.sameWorker,c.exactOwners,c.exactLedger,c.exactInitialWorkday],
    ['ECONNREFUSED','ECONNREFUSED',true,0,false,true,true,true,true]);
  eq(read('cold-recovery'),{worker:c.worker,stance:r.coldStance,readyMs:r.coldReadyMs,workerMs:r.coldWorkerMs,origin:'ECONNREFUSED'});
  const audit=read('visit-audit');eq(files[dir+'visit-audit.json'],r.visitAuditSha256);
  checkColdCustody(r.custody,audit);checkKnownColdCustody(r.custody,audit);
  eq([r.qualificationEnv,r.initialWarmHealth.sample.health,r.initialColdHealth.sample.health,c.finalHealth.health],['1',100,100,100]);
  assert(r.healthChecks.length>0&&r.healthChecks.every(x=>x.qualified&&x.lease&&!x.faults.length&&x.health===100&&x.mob.health===100&&x.mob.gpuSafe));
  function images(directory,shots){
    for(const [file,sha256] of Object.entries(shots)){
      eq(files[directory+file],sha256);functional.push({site:a.label,file,sha256,accepted:null});
    }
  }
  images(dir,r.screenshots);
  if(returning){
    const u=json(p.key+'-recovery/report.json'),held=checks['A2-held'].service;
    eq([held.reportSha256,held.stationaryGatePass,held.coldImagePass,held.movement.firstGrounded],[a.report,false,false,c.worker]);
    eq([r.savedMovement.shift,r.savedMovement.waypoint,r.savedMovement.wait,c.worker.intent],[1,0,0,role.intents.travel[1]]);
    assert(c.worker.actor.position[2]>r.savedMovement.position[2]&&!r.screenshots['cold-counter.png']);
    eq([u.originalFileSha256,u.initialColdSha256,u.initialWorkdaySha256,u.originalRefusal,u.archiveSha256,u.closedAuditSha256,u.workdaySha256],
      [a.report,files[dir+'cold-recovery.json'],workday,r.failure,files[p.key+'-closed.tar.zst'],files['typed/moonwillow-A2-custody.json'],
        files[p.key+'-recovery/closed-workday.json']]);
    eq([files[p.key+'-recovery/report.json'],u.workdayReplayed,u.saveInvoked,u.trades,u.officialWriterHold,u.beforeOrigin,u.afterOrigin],
      [a.returning,false,false,[],true,'ECONNREFUSED','ECONNREFUSED']);
    eq([u.scope,u.plot,u.handoff,u.ledgerSha256,u.workerId],[p.scope,p.plot,handoff,ledger,id]);
    eq([checks['A2-return'].stationaryPass,checks['A2-return'].proof.requiresRootReview],[false,true]);
    images(p.key+'-recovery/',u.screenshots);
  }else eq(c.worker.actor.position,r.savedMovement.position);
  return r;
}

// A matching ledger digest can occur at both visits. Require a raw post observation
// bound to this same launch, including its own owner, workday and occupancy snapshots.
function session({files,json},a,p,r,part,final,rows,union,visual){
  const folder=p.key+(final?'-final':'-visual'),dir=folder+'/';
  const keep=json(dir+'retained.json'),v=json(dir+'visual-only.json'),plan=json(dir+'bound-plan.json');
  eq([part.folder,part.retainedSha256,part.visualSha256,part.planPin,part.preLedger,part.postLedger],
    [folder,files[dir+'retained.json'],files[dir+'visual-only.json'],files[dir+'bound-plan.json'],files[dir+'before-ledger.json'],files[dir+'after-ledger.json']??null]);
  for(const obj of [keep,v]){
    eq([obj.head,obj.queueRevision,obj.scope,obj.plot,obj.serviceSha256,obj.pairSha256,obj.nativeSha256],
      [head,1463,p.scope,p.plot,a.report,a.pair,a.native]);
    eq([obj.visualOnly,obj.priorRoleReplayed,obj.saveInvoked,obj.tradeInvoked,obj.poolCredit],[true,false,false,false,false]);
  }
  eq([keep.boundPlanSha256,keep.manifestPin,keep.originClosed,keep.qualificationEnv,keep.profileReuse,keep.workdayWrites,keep.errors],
    [part.planPin,manifest,'ECONNREFUSED','1',false,[],[]]);
  eq([keep.before.ledger,keep.before.workday,part.preLedger],[r.ledgerSha256,null,r.ledgerSha256]);
  for(const key of ['receipt','banks','road'])eq(keep.before.owners[key],r.warmOwners[key]);
  eq([v.owners,v.rowsSha256,v.coverageMode,v.occupancy.count,v.occupancy.ok],[sourceOwnerKeys(rows),hash(rows),'complete-union',rows.length,true]);
  const missing=[];
  if(!Object.hasOwn(files,dir+'after-ledger.json'))missing.push(dir+'after-ledger.json');
  if(!keep.after)missing.push(dir+'retained.json#/after');
  if(!v.finalOccupancy)missing.push(dir+'visual-only.json#/finalOccupancy');
  const closed=!missing.length;
  eq([closed,part.completeSession,part.postOccupancyRecorded,keep.success],[final,final,final,final]);
  if(closed){
    eq(keep.after,keep.before);eq(v.finalOccupancy,v.occupancy);eq(part.postLedger,part.preLedger);
    eq(keep.visualSha256,part.visualSha256);eq(keep.images,Object.entries(part.images));
    eq(v.priorExterior.priorSessionComplete,false);eq(v.priorExterior.priorPostLedger,null);
    eq(v.priorExterior.retainedSha256,files[p.key+'-visual/retained.json']);
    eq(v.priorExterior.visualSha256,files[p.key+'-visual/visual-only.json']);
  }else{
    eq([part.postLedger,keep.after,v.finalOccupancy,keep.visualSha256,v.failure.message],[null,undefined,undefined,undefined,keep.failure]);
    assert(v.loads.at(-1).throughFrameMs>18000&&v.loads.at(-1).budgetMs===18000);
  }
  const captures=a.label==='A2'?(final?[4]:[0,1,2,3]):(final?[1,2]:[0]);
  eq(Object.keys(part.images),captures.map(i=>'segment-'+i+'.png'));eq(v.captured.length,captures.length);
  for(const [slot,i] of captures.entries()){
    const shot=v.captured[slot],load=v.loads[slot],target=plan.views[i],file='segment-'+i+'.png',pin=part.images[file];
    eq([shot.imageName,shot.imageSha256,files[dir+file],shot.target,shot.seat,shot.sustained.length,shot.samples.length,shot.faults],
      [file,pin,pin,target.target,target.seat,4,4,[]]);
    assert(load.throughFrameMs>0&&load.throughFrameMs<=18000&&load.budgetMs===18000);
    let prev=shot.priorFrame+8;
    if(final){
      assert(load.loadFrame.frame>prev&&load.credit===false);
      prev=load.loadFrame.frame;
    }
    for(const [idx,frame] of [...shot.sustained,shot.preFrame,shot.postFrame].entries()){
      assert(Number.isSafeInteger(frame.frame)&&(idx===4?frame.frame>=prev:frame.frame>prev));
      prev=frame.frame;
      const witness=visualFrameHandoff(rows,frame,{target:target.target,priorFrame:shot.priorFrame});
      assert(shopWarmFrameReady(witness,'complete-union')&&witness.expected.length&&!witness.notDrawn.length&&!witness.missing.length);
      assert(target.countable.every(id=>witness.expected.includes(id)));
      if(idx>=3)eq(witness,[shot.witness,shot.pre.witness,shot.post.witness][idx-3]);
      for(const id of witness.expected)union[idx].add(id);
    }
    for(const s of [...shot.samples,shot.before,shot.after]){
      eq([s.health.health,s.mob.health,s.monitor.minHealth,s.monitor.maxHealth,s.faults,s.lease,s.pose.onGround,s.pose.creative],
        [100,100,100,100,[],true,true,false]);
    }
    visual.push({site:a.label,file,sha256:pin,accepted:null});
  }
  return {folder,retained:part.retainedSha256,visual:part.visualSha256,plan:part.planPin,images:part.images,
    preLedger:part.preLedger,postLedger:part.postLedger,completeSession:closed,missing,
    refusedMs:closed?null:v.loads.at(-1).throughFrameMs};
}
const definition=(subject,kind,scope,claims)=>({schema:'mythwrought.production-qualification-receipt.v1',kind,subject,...(scope&&{scope}),
  evidence:Object.fromEntries(Object.entries(claims).map(([assertion,artifactSha256])=>[assertion,{assertion,artifactSha256}]))});

// Offline forensic intake only. No publication, authorisation, or approval here.
export async function inspectMoonwillowSeedSorting({entry,readArtifact}){
  entry=structuredClone(entry);
  const role=reviewedMoonwillowSeedSortingFor(entry);
  assert(role,'Exact Moonwillow seed-sorter entry required');
  eq(entry.source,source,'Frozen Moonwillow builder origin required');
  const archive=await openArchive(readArtifact),{files,checks,json,pins}=archive,go=json('GO.json');
  const artifacts=moonwillowSeedSortingArtifacts();
  eq([files['GO.json'],go.head,go.revision,go.localCurrentSnapshot],[artifacts.reservation,head,1463,false]);
  const deps=Object.entries(json('moonwillow-A2-service/private-manifest.json').assets)
    .filter(([k])=>k.startsWith('./src/')||k==='./assets/civilization/alpha-1515-scope.mjs').sort(([a],[b])=>a.localeCompare(b));
  eq(entry.prefabDependenciesSha256,hash(deps));
  const subject={canonicalId:candidate,sourceVersion,role:'seed-sorter',placementContractSha256,prefabDependenciesSha256:hash(deps)};
  const sites=[],holds=[],visual=[],functional=[],observations=[];
  for(const a of artifacts.sites){
    const p=go.reservations.find(x=>x.key==='moonwillow-'+a.label);
    eq(files[p.key+'/role.json'],artifacts.role);
    const {rows,scope}=nativeProof(archive,entry,role,a,p),r=serviceProof(archive,role,a,p,scope,functional);
    const exterior=a.label==='A2'?checks['A2-exterior'].exterior:checks['B-complete'].sites[0].exterior;
    const union=Array.from({length:6},()=>new Set());
    eq([exterior.parts.length,exterior.completeSession,exterior.priorPostLedger],[2,false,null]);
    const parts=exterior.parts.map((part,i)=>session(archive,a,p,r,part,i===1,rows,union,visual));
    const owners=sourceOwnerKeys(rows);
    eq(owners.length,a.label==='A2'?46:50);
    for(const captured of union)eq([...captured].sort(),[...owners].sort());
    for(const part of parts)if(!part.completeSession)holds.push({label:a.label,reason:'missing same-session exterior post-ledger, owners and occupancy',missing:part.missing});
    if(a.label==='A2')holds.push({label:a.label,reason:'Original cold interior refused. Returning worker supplement has no stationary pass or independent approval.'});
    observations.push({label:a.label,site:a.site,worker:r.workerId,cycle:r.handoff.cycle,handoff:r.handoff,minimumHP:100,
      workday:r.workdaySha256,ledger:r.ledgerSha256,coldRecovery:files[p.key+'-service/cold-recovery.json'],coldOrigin:r.originClosed,
      originalFunctional:r.installedFunctional,originalColdImage:r.screenshots['cold-counter.png']??null,
      returningVisual:a.returning??null,unionCounts:union.map(s=>s.size),closedSessionCoverage:false,parts});
    sites.push(definition(subject,'site',scope,{bearing:a.pair,road:a.pair,gameplay:a.report,settingsSave:a.report,offlineRecovery:a.report}));
  }
  eq(new Set([...visual,...functional].map(x=>x.sha256)).size,visual.length+functional.length);
  holds.push({reason:'Root direct image and independent review pending. q1463 GO is a transcription, no current owner snapshot.'});
  const common={candidate,sourceVersion,reservationSha256:artifacts.reservation,draft:true,approved:false,reviewer:null,reviewedUtc:null};
  const independent={schema:'mythwrought.root-seed-sorting-independent.v1',...common,sites:artifacts.sites};
  artifacts.independent=hash(independent);
  const direct={schema:'mythwrought.root-seed-sorting-direct.v1',...common,independentReviewSha256:artifacts.independent,visual,functional};
  artifacts.direct=hash(direct);
  artifacts.files=files;
  const b=artifacts.sites[1];
  const prefab=definition(subject,'prefab',null,{structure:b.native,collision:b.native,entrance:b.native,foundationContract:b.native,
    renderBudget:audits['B-complete'],visual:artifacts.direct,authoredRole:artifacts.role});
  return {schema:'mythwrought.moonwillow-seed-sorting-held-intake.v1',head,subject,prefab,sites,artifacts,observations,
    independent,direct,holds,pins,approved:false,writerHold:true,poolCredit:false};
}
function bindReceipt(receipt,expected){
  const {sha256,...record}=receipt;
  eq(record,expected);
  // openProductionQualificationReceipt supplies this property on an opened receipt.
  if(sha256!==undefined)assert.match(sha256,/^[a-f0-9]{64}$/);
}
export async function verifyReviewedMoonwillowSeedSorting(ports){
  const {entry,prefab,sites,artifacts}=structuredClone({entry:ports.entry,prefab:ports.prefab,sites:ports.sites,artifacts:ports.artifacts});
  const scoped=moonwillowSeedSortingArtifacts();
  for(const key of ['reservation','role','audits','sites'])eq(artifacts?.[key],scoped[key],'Wrong Moonwillow '+key);
  eq(sites?.length,2);
  for(const key of ['moonwillow-A2-visual/after-ledger.json','moonwillow-B-visual/after-ledger.json']){
    assert(!Object.hasOwn(artifacts.files??{},key),'Synthetic post-ledger on refused launch');
  }
  for(const [i,a] of scoped.sites.entries()){
    for(const name of ['gameplay','settingsSave','offlineRecovery'])eq(sites[i].evidence[name].artifactSha256,a.report,name);
    for(const name of ['bearing','road'])eq(sites[i].evidence[name].artifactSha256,a.pair,name);
  }
  const audit=await inspectMoonwillowSeedSorting({entry,readArtifact:ports.readArtifact});
  eq(artifacts,audit.artifacts,'Changed Moonwillow intake or synthetic review');
  bindReceipt(prefab,audit.prefab);
  for(const [i,site] of sites.entries())bindReceipt(site,audit.sites[i]);
  for(const name of ['independent','direct']){
    const pin=artifacts[name],raw=Buffer.from(await ports.readArtifact(pin));
    eq(sha(raw),pin);eq(JSON.parse(raw),audit[name]);
  }
  // No positive release path exists for these exact archived launches. A later
  // session's identical initial ledger is not the missing post-state.
  assert.fail('Moonwillow writer HOLD: '+audit.holds.map(h=>(h.label??'pair')+' '+h.reason).join(' | '));
}
