// Read-only observations from completed bakery jobs. Never starts a browser.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const digest=b=>createHash('sha256').update(b).digest('hex');
export const reviews=[
  ['rimegrain-bakery-catalog-559','eb905c3937e0640cf4d83a9ca0f6f1226d6f824c7e8b672683c8a0eaea8139dc'],
  ['saffronflint-bakery-catalog-560','274c5f6311a041a912f595893a4b039cc8ed2f970d1f77d951095223d261dba8']
];
export function archive([folder,pin]){
  const dir=join('docs/developer-checkpoints/evidence/2026-12-26',folder);
  const bytes=read(join(dir,'review.json'));
  assert.equal(digest(bytes),pin);
  const review=JSON.parse(bytes);
  function artifact(key){
    assert.match(key,/^[a-f0-9]{64}$/);
    const bytes=read(join(dir,'artifacts',key));
    assert.equal(digest(bytes),key);
    return bytes;
  }
  function input(index){
    const site=review.sites[index], a=review.artifacts.find(v=>v.site===site.scope.site);
    const raw={native:artifact(site.evidence.bearing.artifactSha256),pair:artifact(a.pair),
      report:artifact(site.evidence.gameplay.artifactSha256),manifest:artifact(site.scope.runtimeDependenciesSha256),
      screenshots:Object.fromEntries(Object.entries(a.screenshots).map(([k,v])=>[k,artifact(v)]))};
    for(const k of ['ledger','coldLedger','workday','coldWorkday','visitAudit'])raw[k]=artifact(a[k]);
    return raw;
  }
  return {review,artifact,input};
}

const seconds=n=>Math.round(n*1000)/1000;
export function measure(bytes){
  const r=JSON.parse(bytes), trace=r.warmTrace;
  assert(r.verified&&r.jobReady&&r.installed&&!r.failure&&!r.errors.length);
  assert.equal(r.saved,'World edits verified and saved');
  assert.equal(r.cold.origin,'ECONNREFUSED');
  assert.equal(r.cold.ledgerSha256,r.warm.ledgerSha256);
  assert.equal(r.cold.workdaySha256,r.warm.workdaySha256);
  assert(r.cold.worker.restored&&r.cold.fromServiceWorker&&r.cold.exactOwners);
  assert.equal(r.customerWalk.completed,r.customerWalk.stops);
  assert(r.customerWalk.completed>=2 && !r.customerWalk.blocked);
  assert.deepEqual(r.trades.map(x=>[x.actual.side,x.actual.totalUnits]),[['buy',120],['sell',80],['buy',120]]);
  assert.deepEqual(r.refill.after,{...r.refill.before,stock:r.refill.before.stock+1,cycle:2});
  assert.deepEqual(r.restocks.map(x=>[x.cycle,x.quantity]),[[1,1],[2,1]]);
  assert.equal(r.restockMovement.off.tradeAvailable,false);
  assert.equal(r.restockMovement.off.worker.completedCycles,2);
  for(const leg of ['out','back']){
    const path=r.restockMovement[leg];assert(!path.blocked&&path.completed.length===1&&path.completed[0].reached.onGround);
  }
  // Only the ten-transition 0 -> 1 -> 2 trace is comparable for this study.
  for(let i=0;i<trace.length;i++){
    assert(Number.isSafeInteger(trace[i].elapsedMs)&&trace[i].elapsedMs>(trace[i-1]?.elapsedMs??-1));
  }
  const moves=trace.filter((p,i)=>!i||p.intent!==trace[i-1].intent||p.completedCycles!==trace[i-1].completedCycles);
  const duties=['walk-to-bakery-counter','attend-bakery-counter','return-to-oven','bake-bread'];
  assert.deepEqual(moves.map(p=>[p.intent,p.completedCycles]),Array.from({length:10},(_,i)=>[duties[i%4],Math.floor(i/4)]));
  for(const p of moves)assert(p.grounded&&p.position.length===3&&p.position.every(Number.isFinite));
  const dt=(a,b)=>(moves[b].elapsedMs-moves[a].elapsedMs)/1000;
  const marks=r.steps.map(s=>s.seconds);
  assert.equal(marks.length,9);assert(marks.every((s,i)=>s>(marks[i-1]??0)));
  const wall=(a,b)=>seconds(marks[b]-marks[a]);
  return {id:r.canonicalId,source:r.sourceVersion,site:r.scope.site,seed:r.scope.seed,report:digest(bytes),
    pair:r.pairSha256,seal:r.manifestSha256,runner:r.runnerSha256,chromium:r.browserVersion,playwright:r.browser.version,
    routePoints:r.route.length,customerStops:r.customerWalk.stops,firstDuty:wall(3,4),paid:wall(4,5),refill:wall(5,6),
    counterThroughRefill:wall(3,6),save:wall(6,7),cold:wall(7,8),total:r.wallSeconds,
    traceSeconds:{firstWalkThroughStaffed:dt(0,5),staffedThroughDeparture:dt(5,6),
      returnToOven:dt(6,7),bake:dt(7,8),backToCounter:dt(8,9),refillMovementAndBake:dt(6,9)},
    transitionMs:moves.map(p=>p.elapsedMs),...(r.serviceTiming&&{serviceTiming:r.serviceTiming})};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const {verifyReviewedVillageBakery}=await import(pathToFileURL(resolve('tools/civilization/reviewed-village-bakery.mjs')));
  const rows=[];
  for(const ref of reviews){
    const {review,artifact,input}=archive(ref);
    assert.deepEqual(await verifyReviewedVillageBakery({...review,readArtifact:artifact}),review.pins);
    for(const index of [0,1])rows.push({catalog:ref[0].slice(-3),siteIndex:index,...measure(input(index).report)});
  }
  for(const file of process.argv.slice(2))rows.push({local:file,...measure(read(file))});
  console.log(JSON.stringify(rows,null,2));
}
