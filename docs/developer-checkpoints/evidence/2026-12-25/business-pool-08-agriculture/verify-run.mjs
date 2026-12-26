// Offline cross-check of the raw, one-site Agriculture job bundle. No catalog writes.
import assert, { deepEqual as eq } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [folder, manifestPath] = process.argv.slice(2);
assert(folder && manifestPath, 'Usage: node verify-run.mjs EVIDENCE_DIR PRIVATE_MANIFEST');
const digest = x => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)).digest('hex');
const hashes = {};
function read(file, pin, path = join(folder, file)) {
  const bytes = readFileSync(path);
  hashes[file] = digest(bytes);
  if (pin !== undefined) eq(hashes[file], pin, file);
  return bytes;
}
const json = (...args) => JSON.parse(read(...args));
function unpack(bytes, field) {
  const envelope = JSON.parse(bytes), raw = envelope[field];
  assert.equal(typeof raw, 'string');
  let h = 2166136261;
  for (let i = 0; i < raw.length; ++i) h = Math.imul(h ^ raw.charCodeAt(i), 16777619);
  eq((h >>> 0).toString(16).padStart(8,'0'), envelope.checksum);
  return JSON.parse(raw);
}

const r = json('report.json'), {scope, plot, role, source, sourceVersion, placementSha256, pavingSha256, warmOwners, cold} = r;
const {assets} = json('private-manifest.json', r.manifestSha256, manifestPath);
const n = json('native-report.json', r.nativeReportSha256), s = json('summary.json', r.nativeSummarySha256);
const pair = json('pair.json', r.pairSha256), contract = r.sourceContractSha256;
for (const pin of [r.manifestSha256,r.nativeReportSha256,r.nativeSummarySha256,r.pairSha256,r.runnerSha256,
  sourceVersion,contract,assets['./'],assets['./src/civilization/original-grain-barns.mjs']]) assert.match(pin,/^[a-f0-9]{64}$/);
eq([n.builderHead,n.builderTree],['adcdef7351e4c18a0129c50624cad4f7889e828b','37724a4ae58188243c8482dc97f36ba1cdc39b37']);
eq(json('role-source.json'), {source,version:sourceVersion,contract,role});
eq(s.source,{canonicalId:source,sourceVersion,placementContractSha256:contract});
eq([source,sourceVersion,contract,role.occupation,role.settlement],[role.canonicalId,role.sourceVersion,role.placementContractSha256,'barn-worker','town']);
assert.match(source,/^r1:farm-barn:[a-z-]+:large:\d+$/);
eq([n.site,n.seed,n.generator,n.productionQualified,n.saveUnchanged],[s.site,scope.seed,scope.generator,false,true]);
eq([s.site.id,s.site.biome,s.site.classification],[scope.site,r.biome,'town']);
eq([s.ok,s.admitted,s.authority,s.saveUnchanged,s.scope,pair.scope],[true,false,'detached-only',true,scope,scope]);
eq([s.nativeReportSha256,s.pairSha256,s.placementSha256,s.pavingSha256],[r.nativeReportSha256,r.pairSha256,digest(pair.placement),digest(pair.paving)]);
eq(plot,{canonicalId:source,sourceVersion,origin:s.pose.origin,turns:0});
const result = n.results.find(x => x.canonicalId === source && x.sourceVersion === sourceVersion);
const a = result.accepted, world = p => p.map((x,i) => x + plot.origin[i]);
eq([result.state,a.origin,a.turns,a.stageSha256,a.pavedStageSha256],['native-placement',plot.origin,0,placementSha256,pavingSha256]);
const approach = a.publicApproachCourse;
eq([approach.scope,approach.classification,approach.plot,approach.contractSha256,approach.placementSha256,approach.companionPavingSha256],
  [scope,'town',plot,contract,placementSha256,pavingSha256]);
for (const leg of [approach.winner.forward,approach.winner.reverse]) assert(leg.ok && leg.frames > 0 && leg.reached === approach.winner.course.length);
const route = role.routeOffset.map(world), publicCell = world(role.publicCell);
eq(a.interiors,{occupation:role.occupation,route,publicCell});
eq(r.nativeWorkers,[{contract:role,route,publicCell}]);

// Reconstruct compact base images and check that paving follows this placement.
function stage(bytes, format) {
  const x = unpack(bytes,'raw'), ref = x.before.base[0];
  eq([x.format,x.site,x.seed,x.generator,x.plots],[format,scope.site,scope.seed,scope.generator,[plot]]);
  for (const bank of [x.before,x.staged]) {
    const b = bank.base;
    for (const i of [0,2]) if (Array.isArray(b[i])) {
      const [prefix,suffix,insert] = b[i];
      b[i] = ref.slice(0,prefix) + insert + ref.slice(ref.length-suffix);
    }
    if (b[2] === false) b[2] = ref;
    if (b[1] && typeof b[1] === 'object') b[1] = JSON.stringify({...b[1],raw:b[0]});
  }
  return x;
}
const p = stage(pair.placement,1), q = stage(pair.paving,2);
eq(digest(p.before),s.beforeSha256);
eq(p.staged,q.before);
eq(warmOwners.receipt,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
assert(q.road.length > 0 && q.road.length === s.roadCells && q.road.every(v => v.state.id === 71));
eq(warmOwners.road,q.road.map(() => 71));
const base = JSON.parse(q.staged.base[0]);
base.edits.sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[3]-b[3]);
eq(warmOwners.banks,Object.fromEntries(Object.entries(q.staged).map(([k,v]) => [k,digest(k === 'base' ? base : v)])));
assert(role.fixtures.length > 0 && warmOwners.fixtures.every(x => Number.isInteger(x.id) && x.id === x.expected));
for (const f of role.fixtures) {
  const x = warmOwners.fixtures.find(x => x.at.join() === world(f.at).join());
  eq(x.id,f.block ?? f.numericId);
  if (f.asset) eq(x.asset,f.asset);
}

eq([r.verified,r.jobReady,r.candidateOnly,r.admitted,r.errors,r.failure,r.saved],[true,true,true,false,[],undefined,'World edits verified and saved']);
for (const pin of [r.workdaySha256,r.paidLedgerSha256,cold.ledgerSha256,cold.workdaySha256]) assert.match(pin,/^[a-f0-9]{64}$/);
const id = scope.site + ':' + role.key + ':barn-worker', w = r.barnWorkday;
eq([w.id,w.intent,w.restored,w.actor.grounded],[id,role.intents.rest[role.publicShift],false,true]);
assert(w.completedCycles >= 1 && Math.hypot(...w.actor.position.map((x,i) => x-route.at(-1)[i])) <= .19);
for (const pose of [r.barnStance,r.coldStance]) {
  assert(pose.onGround && !pose.creative && Math.abs(pose.feet-publicCell[1]) < .08);
  assert(Math.hypot(pose.x-publicCell[0]-.5,pose.z-publicCell[2]-.5) < .12);
}
const travel = role.intents.travel, rest = role.intents.rest;
const duties = r.warmTrace.filter(point=>point.grounded && point.position).map(point=>[point.intent,point.completedCycles]);
const observed = duties.filter((p,i,x) => i===0 || x[i-1].join() !== p.join());
eq(observed,[[travel[0],0],[rest[0],0],[travel[1],0],[rest[1],0],[travel[0],1],[rest[0],1]]);
eq([cold.worker.intent,cold.worker.completedCycles],[rest[0],w.completedCycles]);
const work = read('workday.json',r.workdaySha256), day = unpack(work,'payload');
eq([day.id,day.placement],[id,placementSha256]);
assert(day.movement.completedCycles >= w.completedCycles);
const ledger = read('ledger.json',r.paidLedgerSha256), l = JSON.parse(ledger);
const state = JSON.parse(l.state), item = 'artifice:material:threshed-grain';
const binding = state.merchantOffer.terms.merchantId === source ? {binding:state.merchantOffer,account:state.merchantAccount} :
  state.additionalMerchants.find(x => x.binding.terms.merchantId === source);
const {account,binding:{terms}} = binding;
eq(JSON.parse(l.scope),['world:'+scope.seed+':'+scope.site,scope.generator,'combined-civ-placement-v1']);
eq([terms.itemId,terms.placementVersion,terms.stockPolicyRevision,terms.stock],[item,sourceVersion,role.stockPolicyRevision,0]);
function receipt(kind) {
  const rows = l.receipts.filter(x => x.request.source === 'civ:' + kind);
  eq(rows.length,1,kind);
  return rows[0];
}
eq(JSON.parse(receipt('placement').request.evidence),{...scope,digest:placementSha256});
eq(JSON.parse(receipt('road').request.evidence),{...scope,digest:pavingSha256,kind:'road'});
const supply = receipt('commerce:restock'), sale = receipt('commerce:action');
const restock = JSON.parse(supply.outcome), paid = JSON.parse(sale.outcome);
eq([supply.revision < sale.revision,restock.kind,restock.merchantId,restock.itemId,restock.quantity],[true,'adventure-merchant-restock',source,item,1]);
assert(restock.cycle >= 1 && restock.cycle <= w.completedCycles);
eq([paid.kind,paid.merchantId,paid.itemId,paid.side,paid.currencyRef,paid.quantity,paid.totalUnits],['adventure-trade',source,item,'buy','adventure:coin',1,120]);
eq([account.stock,account.wallet,account.funds,state.inventory.stock[item]],[0,880,1120,1]);
eq([r.grain.restock,r.grain.purchase,r.grain.actual,r.grain.account,r.grain.inventory],[restock,sale,paid,account,state.inventory]);
assert.match(r.grain.quote,/\b120\s+coins\b/i);

assert(ledger.equals(read('cold-ledger.json',cold.ledgerSha256)) && work.equals(read('cold-workday.json',cold.workdaySha256)));
eq([cold.originState,cold.offline,cold.exactOwners,cold.owners,cold.sameWorker,cold.exactLedger,cold.exactInitialWorkday],['ECONNREFUSED',true,true,warmOwners,true,true,true]);
eq([cold.worker.id,cold.worker.actor.grounded,cold.worker.restored,cold.glError,cold.contextLost],[id,true,true,0,false]);
eq(r.boots,[false,true].map(originStopped => ({fromServiceWorker:true,offline:true,originStopped,htmlSha256:assets['./']})));
const [first,last] = r.custody.launches;
eq(r.custody.launches.map(x=>x.label),['warm','cold']);
assert(first.closedMs <= last.startedMs && last.startedMs <= last.closedMs);
eq(last.responses.map(x=>[x.url,x.status,x.serviceWorker]),[[r.custody.origin+'/?alpha-preview',200,true]]);
for (const file of ['counter.png','quote.png','confirmed.png','cold-counter.png']) {
  assert(r.screenshots[file]);
  eq(read(file,r.screenshots[file]).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
}
console.log(JSON.stringify({verified:true,candidateOnly:true,admitted:false,source,sourceVersion,scope,plot,worker:id,routePoints:route.length,
  fixtures:warmOwners.fixtures.length,roadCells:s.roadCells,cycle:restock.cycle,item,quantity:paid.quantity,coins:paid.totalUnits,hashes},null,2));
