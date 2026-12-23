import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {generalStoreSources,prepareReviewedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {villagePlacementStageScope,openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=x=>sha(JSON.stringify(x)),pin=/^[a-f0-9]{64}$/;
const baseCanonical=raw=>{const v=JSON.parse(raw);return {...v,edits:[...v.edits].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])};};
export async function verifyReviewedGeneralStore({entry,prefab,sites,artifacts,readArtifact}){
 const source=generalStoreSources.find(s=>s.canonicalId===entry.canonicalId&&s.sourceVersion===entry.sourceVersion);assert(source);assert.deepEqual([entry.biome,entry.role,entry.classes],[source.biome,'shopkeeper',['village']]);assert.equal(hash(entry.placement),source.placementSha256);
 assert.equal(prefab.subject.role,'shopkeeper');assert.equal(prefab.evidence.authoredRole.artifactSha256,source.sourceVersion);
 assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&artifacts?.length===2);
 const read=async k=>{assert.match(k??'',pin);const b=await readArtifact(k);assert(b&&sha(b)===k,'wrong merchant evidence '+k);return Buffer.from(b);},open=async k=>JSON.parse(await read(k));
 const bp=await open(source.sourceVersion),prepared=await prepareReviewedGeneralStore(bp,source.sourceVersion);assert(prepared);const role=prepared.role,result=[];
 for(const site of sites){
  const {scope:s,evidence:e}=site,a=artifacts.find(x=>x.site===s.site);assert(a);assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],['village',source.biome,0,'ordinary','ordinary']);
  const native=await open(e.bearing.artifactSha256),n=native.results.find(x=>x.canonicalId===source.canonicalId);assert.equal(e.road.artifactSha256,e.bearing.artifactSha256);assert(native.saveUnchanged&&n.state==='native-placement'&&n.accepted.interiors.publicCourse.forward.ok&&n.accepted.interiors.publicCourse.reverse.ok);assert.deepEqual([native.site.id,native.seed,native.generator,n.sourceVersion,n.accepted.origin,n.accepted.turns,n.accepted.stageSha256,n.accepted.pavedStageSha256],[s.site,s.seed,s.generator,source.sourceVersion,s.origin,s.turns,s.placementSha256,s.pavingSha256]);
  const pair=await open(a.pairSha256),scope=villagePlacementStageScope(pair.placement);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const P=openVillagePlacementStage(pair.placement,scope).stage,R=openVillagePlacementStage(pair.paving,scope).stage,plot=P.plots[0];assert.deepEqual([P.plots,R.plots,scope.site,scope.seed,scope.generator,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[ [plot],[plot],s.site,s.seed,s.generator,source.canonicalId,source.sourceVersion,s.origin,s.turns]);assert.deepEqual([sha(pair.placement),sha(pair.paving)],[s.placementSha256,s.pavingSha256]);
  const reportPin=e.gameplay.artifactSha256,r=await open(reportPin);assert.deepEqual([e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[reportPin,reportPin]);assert.deepEqual([r.scope,r.plot,r.pairSha256,r.reportPin,r.manifestSha256,r.candidateOnly,r.installed,r.verified,r.admitted,r.errors],[scope,plot,a.pairSha256,e.bearing.artifactSha256,s.runtimeDependenciesSha256,true,true,true,false,[]]);await read(s.runtimeDependenciesSha256);
  const offset=([x,y,z])=>[x+plot.origin[0],y+plot.origin[1],z+plot.origin[2]],route=role.route.map(p=>offset(p).map((n,i)=>n+(i===1?0:.5))),counter=offset(role.publicCell),station=route.at(-1),workerId=scope.site+':'+role.key+':'+role.occupation;
  assert.deepEqual([n.accepted.interiors.nativeWorkday.route,n.accepted.interiors.nativeWorkday.publicCell,n.accepted.interiors.nativeWorkday.fixtures],[route,counter,role.fixtures]);
  const fixtures=role.fixtures.map(f=>{const at=offset(f.at);return f.block!==undefined?{at,block:f.block}:f.asset.startsWith('pack5:')?{at,asset:f.asset,variant:f.variant,orientation:f.orientation,anchor:at}:{at,numericId:f.numericId,orientation:f.orientation};});
  assert.deepEqual(r.held,{receipt:{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256,plots:[plot]},physical:R.road.map(()=>71),fixtures,owners:{base:hash(baseCanonical(R.staged.base[0])),...Object.fromEntries(Object.entries(R.staged).filter(([k])=>k!=='base').map(([k,v])=>[k,hash(v)]))}});
  function worker(w){assert.equal(w.id,workerId);assert.deepEqual([w.registrationRevision,w.placementRevision,w.intent,w.actor?.grounded],[1,1,role.intents.rest[0],true]);assert(w.completedCycles>=1&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18&&Math.abs(w.actor.position[1]-station[1])<=.025);}
  function customer(p){assert(p.onGround&&!p.creative&&p.seed===scope.seed&&Math.floor(p.x)===counter[0]&&Math.floor(p.z)===counter[2]&&Math.abs(p.feet-counter[1])<=.025);}
  for(const w of [...r.warm.workers,...r.cold.workers]){worker(w.w);customer(w.p);}
  const ledgerRaw=await read(a.ledgerSha256),doc=JSON.parse(ledgerRaw),state=JSON.parse(doc.state),receipts=doc.receipts;
  assert.deepEqual(receipts.map(({request})=>request.source),['civ:placement','civ:road','civ:merchant-offer','civ:commerce:restock',...Array(3).fill(['civ:commerce:reserve','civ:commerce:action','civ:commerce:clear']).flat(),'civ:commerce:restock']);
  const trades=receipts.filter(x=>x.request.source==='civ:commerce:action').map(x=>JSON.parse(x.outcome)),restocks=receipts.filter(x=>x.request.source==='civ:commerce:restock').map(x=>JSON.parse(x.outcome));
  assert.deepEqual(trades.map(t=>[t.kind,t.merchantId,t.itemId,t.side,t.quantity,t.totalUnits]),[['adventure-trade',source.canonicalId,source.itemId,'buy',1,120],['adventure-trade',source.canonicalId,source.itemId,'sell',1,80],['adventure-trade',source.canonicalId,source.itemId,'buy',1,120]]);
  assert.deepEqual(r.trades.map(t=>t.actual),trades);for(const t of r.trades)worker(t.worker);
  assert.equal(restocks.length,2);assert.deepEqual(restocks.map(t=>[t.kind,t.merchantId,t.itemId,t.quantity]),[['adventure-merchant-restock',source.canonicalId,source.itemId,8],['adventure-merchant-restock',source.canonicalId,source.itemId,1]]);
  const refill=r.refills[0],movement=r.restockMovement;assert.equal(r.refills.length,1);worker(refill.worker);assert.deepEqual([refill.merchantId,refill.priorCycle,refill.cycle,refill.stock,refill.worker.completedCycles],[source.canonicalId,restocks[0].cycle,restocks[1].cycle,8,restocks[1].cycle]);assert(refill.cycle>refill.priorCycle);
  assert.deepEqual([state.merchantAccount.wallet,state.merchantAccount.funds,state.merchantAccount.stock,state.merchantAccount.revision,state.merchantAccount.lastSupplyCycle,state.inventory.stock],[840,1160,8,5,refill.cycle,{[source.itemId]:1}]);
  assert(movement.walk.completed.length===2&&movement.back.completed.length===2&&movement.off.available===false&&movement.off.w.id===workerId&&movement.off.w.completedCycles>=refill.cycle&&movement.off.p.onGround&&!movement.off.p.creative);
  const departure=movement.walk.completed.at(-1).reached;assert(Math.floor(departure.x)!==counter[0]&&departure.onGround&&!departure.creative);customer(movement.back.completed.at(-1).reached);
  assert.deepEqual([r.saved,r.originClosed,r.warm.ledgerSha256,r.cold.ledgerSha256,r.cold.fromServiceWorker,r.cold.glError,r.cold.contextLost],[ 'World edits verified and saved','ECONNREFUSED',a.ledgerSha256,a.ledgerSha256,true,0,false]);assert(r.cold.startedMs>r.warm.closedMs);
  const workdays=await open(a.workdaysSha256);assert.equal(workdays.length,1);assert.deepEqual([r.warm.workdaySha256,r.cold.workdaySha256],[[sha(workdays[0])],[sha(workdays[0])]]);const work=JSON.parse(JSON.parse(workdays[0]).payload);assert.deepEqual([work.id,work.placement,work.movement.completedCycles],[workerId,s.placementSha256,refill.cycle]);assert(r.cold.workers[0].w.restored);
  const front=r.frontage;assert.equal(front.sha256,a.frontSha256);const keys=[...new Set(bp.voxels.map(v=>physicalRegionAt(plot.origin[0]+v.x,plot.origin[1]+v.y,plot.origin[2]+v.z).key))].sort();assert.deepEqual(front.required,keys);assert(front.witness.ready&&front.witness.n>=4&&!front.witness.missing.length&&!front.witness.pending.length&&!front.witness.faults.length);
  await read(a.frontSha256);await read(a.counterSha256);await read(a.coldCounterSha256);
  const audit=await open(a.coldAuditSha256);
  if(r.continuation){
    const c=r.continuation,prior=await open(c.priorReportSha256),priorBytes=await read(c.priorLedgerSha256),priorDoc=JSON.parse(priorBytes);
    assert.deepEqual([prior.scope,prior.plot,prior.manifestSha256,prior.pairSha256,prior.verified,prior.held],[scope,plot,r.manifestSha256,r.pairSha256,false,r.held]);
    assert.deepEqual(prior.trades,r.trades);assert.deepEqual(priorDoc.receipts,receipts.slice(0,-1));assert.equal(JSON.parse(priorDoc.state).merchantAccount.stock,7);
    assert(c.retainedProfile&&c.noDuplicatePaidTrades&&c.recovered.ledgerSha256===c.priorLedgerSha256&&c.recovered.workday.movement.completedCycles===refill.priorCycle);
    assert(c.warmStartedMs>prior.custody.launches[0].closedMs&&c.coldStartedMs>c.warmClosedMs&&c.coldClosedMs>c.coldStartedMs);
    assert.deepEqual([audit.sessions,audit.historySha256],[c.finalSessions,c.finalHistorySha256]);assert(audit.sessions.length===2&&audit.sessions[0].sha256!==audit.sessions[1].sha256);
    assert(audit.history.length>=4&&audit.history.every(x=>[prior.custody.origin+'/preboot',prior.custody.origin+'/?alpha-preview'].includes(x.url)));
  }else checkColdCustody(r.custody,audit);
  result.push(reportPin,a.ledgerSha256,a.workdaysSha256,a.coldAuditSha256);
 }
 assert.equal(new Set(result).size,8);return result;
}