// Run with node tests/civ-palace-public-access-packet.mjs BUILDER PACKET_ROOT [TRACKED_TREE]
// Use disposable inputs and the stock projection in memory. There are no queue or approval writes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
import { checkPalaceVisit } from '../tools/civilization/verify-palace-access.mjs';
import { projectVerifiedPool } from '../tools/civilization/verified-pool-projection.mjs';
import { readTrackedPoolReceipt, verifyCompanionPins } from '../tools/civilization/read-tracked-pool-receipt.mjs';

const [builder, root, tree] = process.argv.slice(2);
assert(builder && root, 'Pass BUILDER PACKET_ROOT [TRACKED_TREE]');
const bytes = name => readFileSync(join(root,name));
const read = name => JSON.parse(bytes(name));
const rows = read('index.json');
assert(rows.length > 0);
const { createPlacementContract } = await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const { admissions } = JSON.parse(gunzipSync(readFileSync('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
const candidate = ({folder,id,version,reportSha256,nativePairSha256,manifestSha256}) => ({
  id, version, stage:'verified-ready', verifiedReady:true, eligibility:'worker-free',
  evidence:{ sourceSeal:version, jobReportSha256:reportSha256, nativePairSha256, manifestSha256,
    receiptPath:'docs/developer-checkpoints/evidence/2026-12-25/business-pool-10-palace/'+folder+'/job-ready-receipt.json' }
});
const data = rows.map(candidate);
const queue = {revision:'one-site-private-test',registry:{approvedCount:admissions.length,alphaTarget:1515},
  rows:data,eligibilityPool:{workingJobCandidates:[],workerFreeCandidates:data}};
const packets = new Map();
for (const [i,row] of rows.entries()) {
  const {folder,receiptSha256,...receipt}=row;
  const relative = name=>join(folder,name);
  const pin = bytes(relative('job-ready-receipt.json'));
  assert.equal(createHash('sha256').update(pin).digest('hex'),receiptSha256);
  assert.deepEqual(JSON.parse(pin),receipt);
  const path=data[i].evidence.receiptPath;
  if (tree) assert.deepEqual(readTrackedPoolReceipt(tree,path),receipt);
  packets.set(path,receipt);
  test(receipt.id+' accepts its exact companions and rejects changes to each one',()=>{
    const load = name=>bytes(relative(name));
    assert(verifyCompanionPins(receipt,load));
    for (const name of ['report.json','pair.json','nonblock-stage-assets.json']) {
      assert(!verifyCompanionPins(receipt,key=>key===name?Buffer.concat([load(key),Buffer.from('\n')]):load(key)));
    }
  });
}

test('exact worker-free rows pass the private stock projection only with matching functional proof',()=>{
  const run = change=>projectVerifiedPool(queue,admissions,key=>({...packets.get(key),...change}));
  assert.equal(run({}).count,rows.length);
  for (const bad of [{workerFree:false},{verifiedFunctional:false},{version:'0'.repeat(64)},
    {ordinarySitesVerified:0},{admitted:true},{reportSha256:'0'.repeat(64)}]) {
    assert.equal(run(bad).count,0);
  }
});

const first = rows[0];
const get = name=>read(join(first.folder,name+'.json'));
const source=get('source'), report=get('report');
const inputs = {source,native:get('native'),pair:get('pair'),audit:get('cold-audit'),
  manifest:read('nonblock-stage-assets.json'),
  contract:createPlacementContract({...originalInstitutionPlacement(source,first.version).placement,orientations:[0]})};
test('the unchanged visit is accepted before running rejection controls',()=>checkPalaceVisit(report,inputs));
for (const [reason,change] of [
  ['invented worker', r=>{r.role.worker=true;}],
  ['invented fee', r=>{r.role.priceCoins=1;}],
  ['missing return', r=>{r.reverse=[];}],
  ['creative traversal', r=>{r.forward[0].reached.creative=true;}],
  ['unrendered region', r=>{r.exterior.witness.notDrawn.push('missing');}],
  ['substituted roof count', r=>{r.sourceCells.roof=0;r.coldCells.roof=0;}],
  ['invalid save confirmation', r=>{r.settingsSave='';}],
  ['changed cold save bank', r=>{r.cold.banks.base='';}],
  ['origin running', r=>{r.originClosed='online';}],
  ['network reload', r=>{r.coldBoot.fromServiceWorker=false;}],
  ['wrong cold document', r=>{r.coldBoot.documentSha256='';}],
  ['missing cold history', (r,i)=>{i.audit.documentHistory=[];}],
  ['substituted paving stage', (r,i)=>{i.pair.paving=i.pair.placement;}]
]) test('refuses '+reason,()=>{
  const copy=structuredClone(report), args=structuredClone(inputs);
  change(copy,args);
  assert.throws(()=>checkPalaceVisit(copy,args));
});
