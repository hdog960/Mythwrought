import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const equals=(a,b,why)=>assert.deepEqual(a,b,why);
const pin=s=>{assert.match(s,/^[a-f0-9]{64}$/);return s};
const stamp=s=>{const t=Date.parse(s);assert(Number.isFinite(t));return t};
export const continuationAuditSchema='mythwrought.prestige-installed-continuation-evidence.v1';

// Read-only evidence. The outer review must independently pin launch.Bytes.
// Never make a synthetic stock report or replace a historical refusal.
export function inspectInstalledContinuation(audit,r,artifact,{stockLauncher,reportPin,sealPin,overlayPin}){
 assert.equal(audit.schema,continuationAuditSchema);
 const b=(key)=>{const h=pin(audit[key]),raw=artifact(h);assert.equal(sha(raw),h,key);return raw};
 const j=key=>JSON.parse(b(key));
 const original=j('originalReport'),start=j('originalNavigation'),custody=j('custody'),preserved=j('preserved'),
       navigation=j('navigation'),targets=j('targets'),cache=j('cache'),manifest=j('manifest');
 b('continuationLauncher');
 assert.equal(audit.report,reportPin);
 assert.equal(audit.manifest,sealPin);
 assert.equal(r.sourceReport,audit.originalReport);
 assert.equal(r.continuationSha256,audit.continuationLauncher);
 assert.equal(r.originalLauncherSha256,stockLauncher);
 assert.equal(r.originalStockReport,false);
 assert.equal(r.catalogApproval,false);
 assert.equal(r.settlementApproval,false);
 assert.equal(original.ok,false);
 assert(original.frontResidency.before.ok===false&&original.frontResidency.before.consecutive===0&&original.frontResidency.before.last.missing.length>0);
 assert(!original.inward&&!original.outward&&!original.settingsSave&&!original.cold);
 for(const key of ['scope','identity','plot','expected','pairPin','manifestPin','release','planSha256','beforeSha256','expectedBanks','route','before'])
   equals(r[key],original[key],key);
 assert.equal(original.mounted.walk.forward.ok,true);
 assert.equal(original.mounted.walk.reverse.ok,true);
 equals(r.threshold,targets.threshold);
 equals(r.threshold,{at:original.mounted.walk.entrance.at,facing:original.mounted.walk.entrance.facing});
 equals(r.route,targets.inward);
 equals(r.route.toReversed(),targets.outward);
 equals(targets.scope,r.scope);
 equals(targets.pose,{origin:r.plot.origin,turns:r.plot.turns});
 assert.equal(targets.canonicalId,r.plot.canonicalId);
 assert.equal(targets.sourceVersion,r.plot.sourceVersion);
 assert.equal(targets.nativeBothWays,true);
 assert.equal(targets.pairPin,r.pairPin);
 assert.equal(targets.planSha256,r.planSha256);
 assert.equal(r.overlaySha256,overlayPin);
 assert.equal(targets.overlaySha256,overlayPin);
 assert.equal(r.targetsPin,audit.targets);
 assert.equal(r.originalRefusal,custody.refusalSha256);
 assert.equal(r.originalRefusal,preserved.refusalSha256);
 assert.equal(custody.pins.head,r.head);
 assert.equal(custody.pins.pairPin,r.pairPin);
 assert.equal(custody.pins.manifestPin,sealPin);
 assert.equal(custody.pins.launcherSha256,stockLauncher);
 assert.equal(custody.pins.routePin,audit.targets);
 assert.equal(custody.pins.overlaySha256,overlayPin);
 pin(custody.historicalSessionSha256);
 pin(custody.copy.treeSha256);
 assert(custody.copy.files>0&&custody.copy.bytes>0);
 assert.equal(custody.separateInodes,true);
 assert.equal(preserved.historicalProfileUnchanged,true);
 equals(custody.copy,custody.source);
 equals(r.profileCopy,custody.source);
 equals(preserved.source,custody.source);
 assert.match(r.origin,/^http:\/\/127\.0\.0\.1:\d+$/);
 assert.equal(navigation.origin,r.origin);
 const url=r.origin+'/?alpha-preview', worker=r.origin+'/sw-m5.js';
 const earlierVisits=start.events.filter(e=>e.method==='Page.navigate').map(e=>e.url);
 equals(earlierVisits,[r.origin+'/preboot',url]);
 assert(start.events.some(e=>e.method==='Network.responseReceived'&&e.url===url&&e.fromServiceWorker===true&&e.status===200));
 equals(navigation.instances,r.contexts);
 equals(navigation.originProbes,r.connections);
 const [warm,cold]=r.contexts;
 assert.equal(r.contexts.length,2);
 assert.equal(warm.label,'resume');assert.equal(cold.label,'cold');
 assert(Number.isSafeInteger(warm.pid)&&warm.pid>0&&Number.isSafeInteger(cold.pid)&&cold.pid>0&&warm.pid!==cold.pid);
 assert.equal(warm.restored,false);assert.equal(cold.restored,true);
 assert(warm.navigations.length===2&&warm.navigations[0].url===url&&warm.navigations[0].method==='GET'&&
   warm.navigations[1].url===url&&warm.navigations[1].status===200&&warm.navigations[1].serviceWorker===true&&
   warm.navigations[0].requestId===warm.navigations[1].requestId);
 equals(cold.navigations,[]);equals(warm.failed,[]);equals(cold.failed,[]);
 equals(cold.priorPages.filter(p=>p!=='about:blank'),[url]);
 assert.equal(cold.timing.name,url);assert.equal(cold.timing.transferSize,0);
 assert.equal(cold.timing.responseStatus,200);assert(cold.timing.workerStart>0);
 for(const c of r.contexts){
   assert.equal(c.page.online,false);assert.equal(c.page.document,url);assert.equal(c.page.worker,worker);
   assert.equal(c.page.workerState,'activated');assert.equal(c.page.release,r.release);
 }
 const html=manifest.assets['./'];
 assert.equal(warm.htmlSha256,html);assert.equal(cold.cachedHtmlSha256,html);
 const stagingOnly=['./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js'];
 assert(stagingOnly.every(key=>Object.hasOwn(manifest.assets,key)));
 const expected=Object.keys(manifest.assets).filter(key=>!stagingOnly.includes(key)).sort();
 assert.equal(warm.page.count,expected.length);
 equals(cache.map(c=>c.key).sort(),expected);
 assert.equal(cold.page.count,warm.page.count);
 assert.equal(cache.length,warm.page.count);
 assert.equal(new Set(cache.map(c=>c.key)).size,cache.length);
 for(const c of cache){assert(c.status===200&&c.bytes>0);assert.equal(c.sha256,manifest.assets[c.key]);}
 for(const label of ['resume','cold']){
   const net=navigation.network[label];pin(net.netlogInputSha256);assert.equal(net.preboot,0);
   assert(net.localJobs.length>0&&net.localJobs.every(job=>
     [url,worker].includes(job.url)&&job.method==='GET'&&job.outcomes.length>0&&job.outcomes.every(out=>out.netError===-102)));
 }
 assert.notEqual(navigation.network.resume.netlogInputSha256,navigation.network.cold.netlogInputSha256);
 const saved=r.timeLog.find(t=>t.key==='saved'),readback=r.timeLog.find(t=>t.key==='cold');
 const lo=stamp(warm.closed.utc),hi=stamp(readback.utc);
 assert(stamp(custody.at)<stamp(warm.utc)&&stamp(warm.utc)<stamp(saved.utc)&&stamp(saved.utc)<lo);
 assert(lo<stamp(cold.utc)&&stamp(cold.utc)<hi&&hi<stamp(cold.closed.utc)&&stamp(cold.closed.utc)<stamp(preserved.at));
 assert(r.connections.every(c=>c.result==='ECONNREFUSED'));
 for(const tag of ['after-save','before-cold','ready-cold','after-cold-readback'])assert(r.connections.some(c=>c.when===tag&&stamp(c.utc)>lo));
 const coldGet=navigation.network.cold.localJobs.find(j=>j.url===url);
 assert(coldGet&&stamp(coldGet.utc)>lo&&stamp(coldGet.utc)<hi);
 const refusalAt=Math.min(...coldGet.outcomes.map(o=>stamp(o.utc)));
 assert(navigation.protocol.some(e=>e.event==='Network.responseReceived'&&e.url===url&&e.fromServiceWorker===true&&
      e.status===200&&stamp(e.utc)>refusalAt&&stamp(e.utc)<hi));
 assert(navigation.protocol.filter(e=>stamp(e.utc)>lo).every(e=>e.event!=='Page.navigate'&&e.url!==r.origin+'/preboot'));
 // Same normal visual/readback predicates stay in installed(); this extra check
 // distinguishes the bounded resumed stationary observation from original failure.
 for(const [sample,minimum] of [[r.frontResidency.before,4],[r.frontResidency.after,1]]){
   assert.equal(sample.budget,32000);assert(sample.last.stationary&&sample.last.shaderReady&&!sample.last.lost);
   assert(sample.ok&&sample.consecutive>=minimum&&sample.last.ms<=sample.budget);
   assert(sample.samples.every(p=>p.stationary&&p.ms<=sample.budget));
 }
 assert(stamp(r.timeLog.find(t=>t.key==='front').utc)<stamp(r.timeLog.find(t=>t.key==='returned').utc));
 return {walk:original.mounted.walk,launcher:stockLauncher};
}
