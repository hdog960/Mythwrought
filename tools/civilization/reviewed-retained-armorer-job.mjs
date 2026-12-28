import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=x=>sha(JSON.stringify(x)), eq=assert.deepEqual, pin=x=>/^[a-f0-9]{64}$/.test(x??''), doc=JSON.parse;
export function verifyRetainedArmorerRole({expected,receiptBytes,reportBytes,pairBytes,artifactBytes,registered,supply,scope,plot}){
 const q=doc(receiptBytes),r=doc(reportBytes),pair=doc(pairBytes);
 assert(registered&&supply&&registered.occupation==='armorer'&&registered.classification==='town');
 const {id,version,site,seed,origin,turns,contractSha256}=expected;
 eq([registered.canonicalId,registered.sourceVersion,registered.placementContractSha256,registered.turns,supply.canonicalId,supply.itemId,supply.crafting.id,supply.foundingLots],[id,version,contractSha256,turns,id,registered.itemId,registered.recipeId,4]);
 eq([q.schema,q.id,q.version,q.role,q.verifiedFunctional,q.installedFunctional,q.ordinarySitesVerified,q.catalogSitesRequired,q.admitted,q.cataloged],[registered.stockAsset?'mythwrought.business-pool05-armorer-paired.v1':'mythwrought.business-pool05-armorer.v1',id,version,'armorer',true,true,1,2,false,false]);
 eq([scope.site,scope.seed,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[site,seed,id,version,origin,turns]);
 const keys={source:'original-source.json',native:'native-report.json',manifest:'private-manifest.json',ledger:'ledger.json',workday:'workday.json',coldAudit:'cold-audit.json',verification:'verified.json'};
 eq(Object.keys(artifactBytes).sort(),Object.keys(keys).sort());
 const linked={source:version,native:q.nativeReportSha256,manifest:q.manifestSha256,ledger:q.ledgerSha256,workday:q.workdaySha256,coldAudit:q.coldAuditSha256,verification:q.verificationSha256};
 for(const k of Object.keys(keys))assert(pin(linked[k])&&sha(artifactBytes[k])===linked[k],'Exact archived armorer artifact changed: '+k);
 eq([sha(receiptBytes),sha(reportBytes),sha(pairBytes),q.reportSha256,q.nativePairSha256],[expected.receiptSha256,expected.reportSha256,expected.pairSha256,expected.reportSha256,expected.pairSha256]);
 const get=k=>doc(artifactBytes[k]), n=get('native'), v=get('verification'), l=get('ledger'), w=doc(get('workday').payload), c=get('coldAudit'), s=get('source'), m=get('manifest');
 const worker=site+':'+registered.key+':armorer', seals=[sha(pair.placement),sha(pair.paving)];
 eq([q.scope.site,q.scope.seed,q.scope.classification,q.scope.biome,q.scope.origin,q.scope.turns,q.placementContractSha256,q.workerId],[site,seed,'town',registered.biome,origin,turns,contractSha256,worker]);
 eq([s.id,s.type,s.biome,s.size],[registered.producerId??id,'armorer',registered.biome,registered.size]);
 eq([r.schema,r.role,r.workerId,r.sourceSha256,r.producerId,r.placementContractSha256,r.stockPolicyRevision,r.scope,r.plot,r.expected,r.pairSha256,r.nativeSha256,r.manifestSha256],[ 'mythwrought.town-armorer-job.v1','armorer',worker,version,s.id,contractSha256,registered.stockPolicyRevision,scope,plot,seals,expected.pairSha256,linked.native,linked.manifest]);
 eq([n.site.id,n.seed,n.site.classification,n.site.biome,n.saveUnchanged,n.productionQualified],[site,seed,'town',registered.biome,true,false]);
 assert.equal(n.results.length,1);const a=n.results[0].accepted;eq([n.results[0].canonicalId,n.results[0].sourceVersion,a.origin,a.turns,a.stageSha256,a.pavedStageSha256],[id,version,origin,turns,...seals]);
 const road=a.publicApproachCourse;eq([road.scope,road.plot,road.contractSha256,road.placementSha256,road.companionPavingSha256,road.winner.forward.ok,road.winner.reverse.ok],[scope,plot,contractSha256,...seals,true,true]);
 const world=p=>p.map((x,i)=>x+origin[i]+(i===1?0:.5)), route=registered.route.map(world);
 eq(v.route,route);eq(v.worker,worker);
 eq(q.fixtures,registered.fixtures);assert(v.checkedCells.cells>0);eq(v.checkedCells.checkedStages,['placement','paving']);
 if(registered.stockAsset){const anchors=[registered.anvil,registered.stock];assert.equal(v.bearings.length,2);eq(v.bearings.map(b=>[b.anchor,b.at,b.supportAt,b.variant]),anchors.map(([x,y,z])=>[[x,y,z],[x,y-1,z],[x,y-2,z],'paired-stone-slab']));eq(v.checkedCells.paired,anchors.map(([x,y,z])=>[origin[0]+x,origin[1]+y-1,origin[2]+z]));eq(q.pairedSupports,v.bearings);}
 else eq(v.checkedCells.paired,[]);
 eq([q.recipe,q.inputs,q.output,q.foundingLots,q.capacity,q.initialStock],[supply.crafting.id,supply.crafting.ingredients,supply.crafting.outputs[0],4,supply.capacity,0]);
 eq([r.supply,r.candidateOnly,r.admitted,r.installed,r.verified,r.jobReady,r.awaitingIndependentReview,r.errors],[supply,true,false,true,true,false,true,[]]);
 eq([v.verified,v.admitted,v.plot,v.scope,v.placementSha256,v.pavingSha256,v.coldRestored],[true,false,plot,scope,...seals,true]);
 for(const [k,f] of Object.entries(keys)){if(k!=='verification')assert.equal(v.hashes[f],linked[k]);}
 eq([v.hashes['report.json'],v.hashes['native-pair.json'],v.hashes['actual-installed-runner.mjs']],[expected.reportSha256,expected.pairSha256,q.runnerSha256]);
 assert(Object.entries(q.screenshots).every(([k,x])=>pin(x)&&v.hashes[k.endsWith('.png')?k:k+'.png']===x));
 const intents=[...registered.intents.travel,...registered.intents.rest];for(const intent of intents)assert(r.samples.some(x=>x.intent===intent&&x.grounded===true),'Missing actual work intent '+intent);
 for(const z of [r.warm.serving.w,r.cold.restored]){eq([z.id,z.completedCycles,z.actor.grounded],[worker,1,true]);assert(z.actor.position.every(Number.isFinite));}
 assert(r.cold.restored.restored===true);eq([w.id,w.movement.completedCycles,r.before.priorPayments,r.before.priorRestocks],[worker,1,0,0]);
 const outcomes=l.receipts.map(x=>doc(x.outcome)), trades=outcomes.filter(x=>x.kind==='adventure-trade'), restocks=outcomes.filter(x=>x.kind==='adventure-merchant-restock'),qty=supply.crafting.outputs[0].quantity;
 eq(trades.map(x=>[x.merchantId,x.itemId,x.side,x.quantity,x.totalUnits,x.currencyRef]),[[id,supply.itemId,'buy',1,120,'adventure:coin'],[id,supply.itemId,'sell',1,80,'adventure:coin']]);eq(restocks.map(x=>[x.merchantId,x.itemId,x.recipeId,x.cycle,x.quantity,x.consumed]),[[id,supply.itemId,supply.crafting.id,1,qty,supply.crafting.ingredients]]);
 const account=doc(l.state).merchantAccount;eq([account.wallet,account.funds,account.stock],[960,1040,qty]);eq(r.account,q.account);eq([q.account.wallet,q.account.funds,q.account.stock],[960,1040,qty]);
 eq([r.settingsSave,r.originClosed,r.cold.exactLedger,r.cold.exactWorkday,r.cold.fromServiceWorker,r.saved.ledgerSha256,r.saved.workdaySha256,r.cold.ledgerSha256,r.cold.workdaySha256,r.saved.ownership,r.cold.ownership],['World edits verified and saved','ECONNREFUSED',true,true,true,linked.ledger,linked.workday,linked.ledger,linked.workday,seals,seals]);assert(r.warm.closedMs<r.cold.startedMs);
 assert(c.sessions.length===2&&c.sessions.every(x=>pin(x.sha256)&&x.bytes>0)&&pin(c.documentHistory.sha256));const visits=c.documentHistory.rows;assert(visits.length===3&&visits[0].url.endsWith('/preboot')&&visits[1].url===visits[2].url&&visits[1].url.endsWith('/?alpha-preview')&&visits[2].visitUs>r.warm.closedMs*1000);
 assert(pin(m.assets['./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz']));
 return {id,version,site,seed,origin,reportSha256:expected.reportSha256,pairSha256:expected.pairSha256,verifiedFunctional:true,admitted:false,rolePins:[expected.receiptSha256,expected.reportSha256,expected.pairSha256,...Object.values(linked)],actualNewHealth:false};
}

/** Actual native/installed public walk: never add these columns as paved cells. */
export function retainedArmorerAccess(report,native,pavers=[]){
 const a=native.results[0].accepted.publicApproachCourse;assert(a?.winner?.forward?.ok===true&&a.winner.reverse.ok===true&&Array.isArray(a.winner.course)&&a.winner.course.length>=2&&Array.isArray(report.footpath)&&report.footpath.length>=2&&report.errors.length===0);
 const result=[],seen=new Set(pavers.map(p=>[p[0],p[2]].join(',')));
 for(const xyz of [...a.winner.course.map(p=>[p.x,p.feet,p.z]),...report.footpath]){assert(xyz.length===3&&xyz.every(Number.isFinite));const p=[Math.floor(xyz[0]),Math.round(xyz[1]),Math.floor(xyz[2])],k=[p[0],p[2]].join(',');if(!seen.has(k)){seen.add(k);result.push(p);}}
 return result;
}
