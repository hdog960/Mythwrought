// Run from the detached patched checkout with one or more evidence directories.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const load = name => import(pathToFileURL(resolve(name)));
const { verifyReviewedGeneralStoreJob } = await load('tools/civilization/reviewed-general-store.mjs');
const { petShopSources } = await load('src/civilization/original-pet-shops.mjs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert(process.argv.length > 2, 'Provide the path of the evidence directory');
const seen = new Set();
for (const root of process.argv.slice(2)) {
  const read = file => readFile(resolve(root, file));
  const receiptBytes = await read('job-ready-receipt.json');
  const receipt = JSON.parse(receiptBytes), { source, version, scope, pins } = receipt;
  const exact = petShopSources.find(shop => shop.canonicalId === source && shop.sourceVersion === version);
  assert(exact && !seen.has(source));
  seen.add(source);
  assert.equal(receipt.contract, exact.placementSha256);
  assert(receipt.installedFunctional && !receipt.admitted && receipt.ordinarySitesVerified === 1);
  const names = { pair:'native-pair.json', native:'native-report.json', manifest:'private-manifest.json',
    report:'actual-job-report.json', ledger:'shop/ledger.json', workdays:'shop/workdays.json',
    coldAudit:'shop/cold-audit.json', front:'front.png', counter:'counter.png', coldCounter:'cold-counter.png',
    source:'original-source.json' };
  const store = new Map();
  for (const [k, path] of Object.entries(names)) {
    const bytes = await read(path), hash = sha(bytes);
    assert.equal(hash, k === 'source' ? version : pins[k], path);
    store.set(hash, bytes);
  }
  const pair = JSON.parse(store.get(pins.pair)), report = JSON.parse(store.get(pins.report));
  const evidence = artifactSha256 => ({ artifactSha256 });
  const artifact = { site:scope.site, pairSha256:pins.pair, ledgerSha256:pins.ledger,
    workdaysSha256:pins.workdays, coldAuditSha256:pins.coldAudit, frontSha256:pins.front,
    counterSha256:pins.counter, coldCounterSha256:pins.coldCounter };
  await verifyReviewedGeneralStoreJob({ canonicalId:source, sourceVersion:version, artifact,
    readArtifact:key=>store.get(key), site:{
      scope:{...scope, classification:exact.settlement??'village', biome:exact.biome, turns:0, placementAuthority:'ordinary',
        servicePath:'ordinary', origin:report.plot.origin, placementSha256:sha(pair.placement),
        pavingSha256:sha(pair.paving), runtimeDependenciesSha256:pins.manifest },
      evidence:{ bearing:evidence(pins.native), road:evidence(pins.native), gameplay:evidence(pins.report),
        settingsSave:evidence(pins.report), offlineRecovery:evidence(pins.report) }
    }});
  assert.equal(report.warm.ledgerSha256, report.cold.ledgerSha256);
  assert.deepEqual(report.warm.workdaySha256, report.cold.workdaySha256);
  assert.equal(report.cold.fromServiceWorker, true);
  assert.equal(report.originClosed,'ECONNREFUSED');
  const result = {source, version, site:scope.site, receipt:sha(receiptBytes), report:pins.report, installed:true, admitted:false};
  if (process.env.ANIMAL_FEED_PROOF) {
    const feedBytes = await read('feeding/feed-report.json'), feed = JSON.parse(feedBytes);
    assert(feed.passed && !feed.admitted && !feed.naturalSpawn);
    assert.deepEqual(feed.errors, []);
    assert.equal(feed.jobReceiptSha256, result.receipt);
    assert.deepEqual(feed.pins,pins);
    for (const [name, hash] of Object.entries(feed.files)) {
      assert(!name.includes('/') && !name.includes('..'));
      assert.equal(sha(await read('feeding/' + name)), hash);
    }
    assert.equal(feed.feed.result, 'applied');
    assert.equal(feed.settingsSave,report.saved);
    assert(feed.launches.length===2 && feed.launches.every(l=>l.before==='ECONNREFUSED' && l.fromServiceWorker));
    const prior = JSON.parse(store.get(pins.ledger)), final = JSON.parse(await read('feeding/feed-ledger.json'));
    assert.deepEqual(prior.receipts,final.receipts.slice(0,-1));
    assert.equal(final.receipts.at(-1).request.source, 'livestock:feed-v1');
    assert.deepEqual(JSON.parse(prior.state).merchantAccount,JSON.parse(final.state).merchantAccount);
    const units = ledger => JSON.parse(ledger.state).inventory.stock[receipt.ware] ?? 0;
    assert.deepEqual([units(prior),units(final)],[1,0]);
    assert.equal(feed.fed.graze,120000);
    assert(feed.reopened.graze>0 && feed.reopened.graze<=feed.saved.graze);
    assert(feed.reopened.owner==='player' && feed.reopened.staying);
    assert.deepEqual(feed.reopened.feedReceipt,feed.fed.feedReceipt);
    assert(feed.launches.every(l=>l.after==='ECONNREFUSED' && l.offline && l.endedOffline));
    assert.deepEqual(feed.launches.map(l=>l.ledgerSha256), [pins.ledger,feed.files['feed-ledger.json']]);
    assert.deepEqual(feed.debit.receipt, final.receipts.at(-1));
    assert.equal(feed.hungry.graze,0);
    assert.equal(feed.fed.actor.id,feed.fixture.entityId);
    assert.equal(feed.cold.glError,0);
    assert(!feed.cold.contextLost && feed.cold.drawn>0);
    const outcome=JSON.parse(final.receipts.at(-1).outcome);
    assert.deepEqual([outcome.intent.animalId,outcome.units,outcome.itemId],[feed.fixture.entityId,1,receipt.ware]);
    for(const phase of ['hungry','fed','saved','reopened']){
      const state=JSON.parse(JSON.parse(await read('feeding/'+phase+'-roster.json')).payload);
      const id=feed.fixture.entityId,actor=state.engine.entities.find(e=>e.id===id);
      assert.equal(actor.species,'cow');assert(actor.health>0 && !state.creativeSpawnIds?.includes(id));
      assert.deepEqual(actor,feed[phase].actor);assert.deepEqual(actor.position,feed.target);
      assert(state.stayingTames.includes(id)&&state.tamed.some(([k,v])=>k===id&&v==='player'));
      assert.equal(state.livestockCare?.find(([k])=>k===id)?.[1]??0,feed[phase].graze);
      assert.deepEqual(state.livestockFeedReceipt,feed[phase].feedReceipt);
    }
    result.controlledCow = sha(feedBytes);
  }
  console.log(JSON.stringify(result));
}
