// The two independent role records are inseparable from the real shared bytes.
// Do not project a two-merchant journal into made-up single-merchant ledgers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {alphaBuildingScope} from '../../assets/civilization/alpha-1515-scope.mjs';
import {openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {verifyShopNative,shopOwnerPair,forestRows,checkForestTarget} from './shop-cohort-native.mjs';
import {verifyForestLedger,verifyForestPrefixes} from './forest-pair-commerce.mjs';
import {verifyShopLedger,verifyShopPrefixes} from './shop-cohort-commerce.mjs';
import {sha,mountShopRoles,expectedOwners,verifyRoleVisit,planExterior} from './shop-cohort-roles.mjs';

const same=assert.deepStrictEqual;
export const shopRunner='tests/civ-mixed-shop-cohort-browser.mjs';
export const production='assets/civilization/ordinary-desert-production/';
export const assetName=plot=>production+'services/'+plot.sourceVersion+'.json.gz';
export function checkShopBuild(n,assets,decisionBytes,approvalBytes,sourceArchives){
  const decision=JSON.parse(decisionBytes), approvals=JSON.parse(gunzipSync(approvalBytes)).admissions;
  same([decision.schema,decision.status,decision.builderHead,decision.builderTree,decision.candidateVersions,decision.entries.length],
    ['mythwrought.original-service-production.v1','pending-canonical-review',alphaBuildingScope.builderHead,alphaBuildingScope.builderTree,2,2]);
  assert.equal(sha(approvalBytes),assets['./'+production+'production-approvals.json.gz']);
  const pending='sha256:'+'0'.repeat(64)+'#pending-installed-run';
  return n.plots.map((plot,i)=>{
    const {canonicalId:id,sourceVersion:v}=plot, a=approvals.filter(x=>x.canonicalId===id);
    assert.equal(a.length,1);
    const native='sha256:'+n.members[i].nativeSha256+'#'+id, e=decision.entries.find(x=>x.canonicalId===id);
    same([e.sourceVersion,e.biome,e.role,e.classes,e.turns,e.native,e.functional,e.originalVisual,e.placementContractSha256],
      [v,n.rows[i].biome,n.rows[i].occupation,['village'],0,native,pending,pending,n.members[i].contractSha256]);
    same([a[0].sourceVersion,a[0].settlements,a[0].placement],[v,['village'],n.members[i].contract]);
    same(a[0].receipts,{structural:native,functional:pending,visual:pending,placement:native,approval:'sha256:'+sha(decisionBytes)+'#'+id});
    const raw=gunzipSync(sourceArchives[i]);
    same([sha(sourceArchives[i]),sha(raw),JSON.parse(raw).id],[assets['./'+assetName(plot)],v,n.rows[i].producerId??id]);
    return raw;
  });
}

export function bScope(n,proof,index){
  const {origin,turns}=n.plots[index];
  return {...n.scope,origin,turns,biome:n.rows[index].biome,classification:'village',placementAuthority:'ordinary',servicePath:'ordinary',
    baselineSha256:sha(openVillagePlacementStage(n.placement,n.scope).stage.before),
    placementSha256:n.expected[0],pavingSha256:n.expected[1],runtimeDependenciesSha256:proof.manifestSha256,
    cohortNativeSha256:proof.nativeSha256,cohortOwnerPairSha256:proof.ownerPairSha256,cohortReportSha256:proof.reportSha256};
}
export function checkShopSession(r,n,assets){
  same([r.schema,r.candidateOnly,r.admitted,r.installed,r.completed,r.errors,r.failure],
    ['mythwrought.installed-shop-cohort.v1',true,false,true,true,[],undefined]);
  same([r.scope,r.nativeSha256,r.pairSha256,r.ownerStamp,r.expected],[n.scope,n.nativeSha256,n.pairSha256,n.ownerStamp,n.expected]);
  same([r.saved,r.originClosed],['World edits verified and saved','ECONNREFUSED']);
  same(r.boots.map(b=>[b.phase,b.fromServiceWorker,b.offline,b.originStopped,b.htmlSha256]),
    [['warm',true,true,false,assets['./']],['cold',true,true,true,assets['./']]]);
  assert(Number.isFinite(r.coldReadyMs)&&r.coldReadyMs>=0&&r.coldReadyMs<30000);
  same(r.qualifications.map(q=>[q.active,q.naturalBirthAllowed,q.site,q.seed,q.generator,q.placementSha256,q.pavedStageSha256]),
    [0,1].map(()=>[true,false,n.scope.site,n.scope.seed,n.scope.generator,...n.expected]));
  same([r.glError,r.contextLost,r.faults],[0,false,[]]);
  assert.equal(r.roles.length,2);
  for(const k of ['workerId','canonicalId','occupation','workdayKey','sourceVersion','workdaySha256','itemId','visualSha256']){
    assert(r.roles.every(row=>typeof row[k]==='string'&&row[k].length>0)&&new Set(r.roles.map(row=>row[k])).size===2,'Missing or duplicate '+k);
  }
  assert(r.roles[0].firstShift.actor.id && r.roles[1].firstShift.actor.id &&
    r.roles[0].firstShift.actor.id!==r.roles[1].firstShift.actor.id,'Actor alias');
}

import {exactForestAspectReceipt,exactOriginalForestVerifier,checkObservedAspect,checkOriginalForestForgeCapture,verifyForestSharedSupplement} from './forest-shared-b-supplement.mjs';
import {checkForgeDispatch,checkForgeCapture} from './forest-pair-forge.mjs';
async function verifyScenes(open,role,scene,run,sourceBytes,exactHistoricalAspect=false){
  const {identity,checked:{plan,rows,owners}}=scene;
  const v=JSON.parse(await open(run.visualSha256));
  for(const [k,x] of Object.entries(identity))same(v[k],x);
  same([v.schema,v.installed,v.visualOnly,v.admitted,v.candidateOnly,v.workdayReplayed,v.tradeInvoked,v.saveInvoked],
    ['mythwrought.'+(role.baker?'bakery':'shop')+'-warm-exterior-candidate.v1',true,true,false,true,false,false,false]);
  const union=v.visualUnion,seen=new Set();
  same([v.verified,v.jobReady,v.imageReviewPending,union.ok],[false,false,true,true]);
  if(!role.baker)same(v.engine,{seed:role.scope.seed,generator:role.scope.generator,saveLease:true,online:false});
  same(union.owners,owners);same(union.uncovered,[]);assert.equal(union.captured.length,plan.views.length);
  const images=[];
  for(const [i,c] of union.captured.entries()){
    const view=plan.views[i];
    same([c.seat,c.target,c.label,c.faults],[view.seat,view.target,view.label,[]]);
    assert(c.ready===true && Number.isSafeInteger(c.priorFrame) && c.priorFrame>=0);
    const image=await png(open,c.imageSha256);images.push(c.imageSha256);
    const w=image.readUInt32BE(16),h=image.readUInt32BE(20);
    if(exactHistoricalAspect)checkObservedAspect(image,c.frame,plan.aspect);
    else assert(Math.abs(w/h-plan.aspect)<=1/w+1/h && c.frame.camera.aspect===plan.aspect);
    const f=visualFrameHandoff(rows,c.frame,{target:c.target,priorFrame:c.priorFrame});
    same(c.witness,f);
    if(role.forge){if(exactHistoricalAspect)checkOriginalForestForgeCapture(scene,c,image);else checkForgeCapture(scene,c,image,sourceBytes);}
    assert(f.legal&&f.fresh&&f.aimed&&f.healthy&&f.expected.length&&!f.missing.length&&!f.pending.length&&!f.notDrawn.length);
    assert(f.ready||f.reason==='camera-selection');
    for(const owner of f.expected)seen.add(owner);
  }
  assert(owners.every(o=>seen.has(o)),'Missing actual scene owner');
  // Completeness only. The candidate images still require independent review.
  return images;
}
async function png(open,pin){
  const bytes=await open(pin);
  assert(bytes.length>1000&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
  for(const p of [16,20])assert(bytes.readUInt32BE(p)>=16 && bytes.readUInt32BE(p)<=8192);
  return bytes;
}

// A gameplay certificate names exactly one authenticated worker. A pin binds the
// entire observation plus its native member, Save, profile audit and reservation.
export function forestCertificate(n,p,r,i){
  assert(i===0||i===1);
  checkForestTarget(n.scope,n.plots);
  const {canonicalId,sourceVersion,occupation,key}=forestRows[i],run=r.roles[i],m=n.members[i];
  const workerId=n.scope.site+':'+(i?key+':butcher':'blacksmith');
  const workdayKey='mythwrought-civ-'+n.scope.site+':'+key+'-workday-v1:'+n.scope.seed;
  same([run.canonicalId,run.sourceVersion,run.occupation,run.plot,run.workerId,run.workdayKey,
    run.placementContractSha256,run.firstShift.id,run.refill.worker.id,run.cold.worker.id],
    [canonicalId,sourceVersion,occupation,n.plots[i],workerId,workdayKey,m.contractSha256,workerId,workerId,workerId]);
  same([r.scope,r.expected,r.nativeSha256,r.pairSha256,r.manifestSha256,r.saved,r.originClosed,r.ledgerSha256,
    run.coldWorkdaySha256,run.cold.worker.restored,run.cold.health,run.health],
    [n.scope,n.expected,p.nativeSha256,n.pairSha256,p.manifestSha256,'World edits verified and saved','ECONNREFUSED',
      r.coldLedgerSha256,run.workdaySha256,true,100,100]);
  const {site,ownerPairSha256,nativeSha256,reportSha256,manifestSha256,reservationSha256,queueRevision,coldAuditSha256}=p;
  return {schema:'mythwrought.forest-merchant-gameplay.v1',candidateOnly:true,admitted:false,
    site,ownerPairSha256,nativeSha256,reportSha256,manifestSha256,reservationSha256,queueRevision,coldAuditSha256,
    member:i,memberNativeSha256:m.nativeSha256,memberPairSha256:m.pairSha256,expected:n.expected,
    ledgerSha256:r.ledgerSha256,observation:run};
}

export async function checkForestCertificates(n,p,r,open){
  assert(Array.isArray(p.roleProofSha256)&&p.roleProofSha256.length===2&&new Set(p.roleProofSha256).size===2);
  for(const [i,pin] of p.roleProofSha256.entries()){
    const raw=await open(pin);
    assert.equal(sha(raw),pin);
    same(JSON.parse(raw),forestCertificate(n,p,r,i),'Different Forest role proof '+i);
  }
}

export async function verifyShopCohort({scope,proof:p,readArtifact,reservationSha256,queueRevision}){
  const pins=new Set(),open=async pin=>{
    assert.match(pin??'',/^[0-9a-f]{64}$/);
    const raw=Buffer.from(await readArtifact(pin));assert.equal(sha(raw),pin,'Changed shop artifact');
    pins.add(pin);return raw;
  };
  same([p.site,p.reservationSha256,p.queueRevision],[scope.site,reservationSha256,queueRevision]);
  const reservationBytes=await open(reservationSha256),reserve=JSON.parse(reservationBytes);
  const owner={reservationBytes,snapshotBytes:await open(reserve.snapshotSha256),archiveBytes:await open(reserve.archiveSha256)};
  const nativeBytes=await open(p.nativeSha256),pairBytes=await open(reserve.pairSha256);
  const n=verifyShopNative({nativeBytes,pairBytes,owner,reservationSha256,queueRevision});
  same(JSON.parse(await open(p.ownerPairSha256)),shopOwnerPair(nativeBytes,pairBytes,p.reportSha256));
  const exact=bScope(n,p,0);
  for(const [k,value] of Object.entries(exact))same(scope[k],value,'Wrong B scope '+k);
  const r=JSON.parse(await open(p.reportSha256)), {assets}=JSON.parse(await open(p.manifestSha256));
  assert.equal(r.manifestSha256,p.manifestSha256);
  checkShopSession(r,n,assets);
  const forest=n.rows===forestRows;
  const historicalAspect=forest&&p.reportSha256===exactForestAspectReceipt;
  if(historicalAspect){assert(p.supplementalVisualSha256&&p.supplementalStrictComplementSha256&&p.supplementalDirectReviewSha256,'Exact historical aspect requires independent full-shell supplemental evidence');}
  else assert(!p.supplementalVisualSha256&&!p.supplementalStrictComplementSha256&&!p.supplementalDirectReviewSha256,'Unexpected supplemental historical exception');
  if(forest)await checkForestCertificates(n,p,r,open);
  else assert(!Object.hasOwn(p,'roleProofSha256'));
  checkKnownColdCustody(r.custody,JSON.parse(await open(p.coldAuditSha256)));
  const dispatch=JSON.parse(await open(r.dispatchSha256));
  same([dispatch.runner,dispatch.runnerSha256,dispatch.manifestSha256,dispatch.dependencies.playwright,dispatch.ready],
    [shopRunner,sha(readFileSync(new URL('../../'+shopRunner,import.meta.url))),p.manifestSha256,r.browser.version,true]);
  const forestFiles=forest?['tools/civilization/require-broad-forge-preflight.mjs','tools/civilization/material-balanced-shell-plan.mjs',
    'tools/civilization/source-composition-screen.mjs',
    'tools/civilization/forest-pair-forge.mjs','tools/civilization/forest-pair-commerce.mjs',
    'tools/civilization/reviewed-registered-small-forge-job.mjs','tests/helpers/civ-forest-forge-service.mjs']:[];
  for(const path of [shopRunner,...forestFiles,'tools/civilization/shop-cohort-roles.mjs','tools/civilization/shop-cohort-native.mjs',
      'tools/civilization/reviewed-shop-cohort.mjs','tools/civilization/workday-observer.mjs',
      'tools/civilization/bakery-duty-watch.mjs','tools/civilization/shop-survival.mjs',
      'tools/civilization/reviewed-general-store.mjs','tools/civilization/reviewed-village-bakery-job.mjs',
      'tools/civilization/bakery-warm-exterior-plan.mjs','tools/civilization/shop-warm-exterior-plan.mjs',
      'tests/helpers/civ-prestige-cold-custody-observed.mjs','tests/helpers/civ-prestige-install.mjs',
      'tests/helpers/civ-reviewed-offline-stage.mjs','tests/helpers/civ-ordinary-service-ledger.mjs',
      'tools/civilization/shop-cohort-commerce.mjs','tests/helpers/civ-mixed-shop-service.mjs']){
    const raw=await open(dispatch.pins[path]);
    if(historicalAspect&&path==='tools/civilization/reviewed-shop-cohort.mjs')assert.equal(sha(raw),exactOriginalForestVerifier);
    else same(raw,readFileSync(new URL('../../'+path,import.meta.url)));
  }
  const forgeAssets=forest?['src/civilization/original-blacksmith-workplace.mjs',
    'src/civilization/original-blacksmith-family-candidates.mjs','src/civilization/original-blacksmith-later-layout-candidates.mjs',
    'src/civilization/original-blacksmith-hearth.mjs','src/civilization/workplace-citizen.mjs',
    'src/civilization/settlement-materializer.mjs','src/civilization/original-material-workshops.mjs',
    'src/civilization/hearth-materializer.mjs','src/civilization/placement-stage.mjs',
    'src/persistence.mjs','src/physics.mjs','src/voxel.mjs']:[];
  for(const path of [...forgeAssets,'src/main.mjs','src/civilization/ordinary-desert-village.mjs',
    'src/civilization/ordinary-reviewed-general-store.mjs','src/civilization/ordinary-village-bakery.mjs',
    'src/civilization/desert-village-workplaces.mjs','src/civilization/original-village-bakeries.mjs','src/civilization/original-general-store.mjs',
    'src/civilization/original-shop-wares.mjs','src/civilization/stock-settlement-commerce.mjs',
    'src/age-of-integration/private-roster-adoption.mjs','src/age-of-discovery/commerce-settlement.mjs'])
    assert.equal(assets['./'+path],sha(readFileSync(new URL('../../'+path,import.meta.url))),'Changed installed '+path);
  const sources=checkShopBuild(n,assets,await open(r.decisionSha256),await open(assets['./'+production+'production-approvals.json.gz']),
    await Promise.all(n.plots.map(plot=>open(assets['./'+assetName(plot)]))));
  const ledger=await open(r.ledgerSha256);
  assert.equal(r.coldLedgerSha256,r.ledgerSha256);
  await (forest?verifyForestLedger:verifyShopLedger)({...n,ledger,roles:r.roles});
  await (forest?verifyForestPrefixes:verifyShopPrefixes)({scope:n.scope,ledger,roles:r.roles,open});
  const {world,roles}=await mountShopRoles(n,sources);
  const owners=expectedOwners(n,roles);
  for(const held of [r.warmOwners,r.savedOwners,r.coldOwners])same(held,owners);
  await png(open,r.saveImage);
  const supplemental=historicalAspect?await verifyForestSharedSupplement({n,p,r,roles,open}):null;
  const members=[],allImages=new Set([r.saveImage]);
  for(const [i,role] of roles.entries()){
    const run=r.roles[i],workday=await open(run.workdaySha256);
    same(run.coldWorkdaySha256,run.workdaySha256);
    verifyRoleVisit(role,run,n.placement,workday);
    const scene=planExterior(world,role,n,p.manifestSha256,run.visualPlan);
    if(role.forge){
      checkForgeDispatch(n,scene.broad,await open(run.forgePreflightSha256),run.forgePreflightSha256,await open(p.manifestSha256),sources[i]);
    }
    const images=await verifyScenes(open,role,scene,run,sources[i],historicalAspect);
    if(supplemental)images.push(...supplemental[i]);
    for(const name of ['counter','buy','sell','paid','restock','cold']){
      const pin=run.images[name];await png(open,pin);images.push(pin);
    }
    for(const pin of images){assert(!allImages.has(pin),'Reused image');allImages.add(pin);}
    const {canonicalId,sourceVersion,occupation,placementContractSha256,plot}=role.identity;
    same(await open(sourceVersion),sources[i]);
    members.push({canonicalId,sourceVersion,role:occupation,placementContractSha256,origin:plot.origin,turns:plot.turns,
      pins:[...(forest?[p.roleProofSha256[i]]:[]),sourceVersion,run.workdaySha256,run.visualSha256,...images]});
  }
  return {members,pins:[...pins],candidateOnly:true,admitted:false,authority:false};
}
