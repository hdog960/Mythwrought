// Completeness check and unsigned review inputs only. The receiving owner must independently
// authenticate the evidence, two sites and scope before using the qualified writer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { preparePrefabReviewPacket } from './prepare-prefab-review-packet.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [directory, indexSha, out] = process.argv.slice(2);
assert(out, 'EVIDENCE_DIRECTORY INPUTS_SHA256 NEW_DRAFT_DIRECTORY');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = obj => sha(JSON.stringify(obj));
const input = name => readFile(join(directory, name));
const index = await input('inputs.json');
assert.equal(sha(index), indexSha);
const { references, producer, builderTree, approvalsSha256 } = JSON.parse(index);
assert.equal(approvalsSha256, pins.expectedApprovalSha256);
assert(/^[a-z0-9-]+$/.test(producer));
async function checked(name) {
  const raw = await input(name);
  assert.equal(sha(raw), references[name], 'Changed evidence '+name);
  return JSON.parse(raw);
}
const manifest = await checked('manifest.json');
assert.equal(manifest.candidates.length, 1);
const [candidate] = manifest.candidates;
const { placement:contract, canonicalId, sourceVersion } = candidate;
const artifacts = resolve(directory,'artifacts');
assert.match(candidate.artifactSha256, /^[0-9a-f]{64}$/);
candidate.artifact = join(artifacts,candidate.artifactSha256);
assert.equal(candidate.payload, 'assets/civilization/'+producer+'/'+sourceVersion+'.json.gz');
const packet = await preparePrefabReviewPacket({root:process.cwd(),manifest,builderEvidence:artifacts});
const [review] = packet.results;
assert.deepEqual([review.status,review.builder,packet.approvalsSha256],
  ['ready-for-owner-review','reverified',approvalsSha256], JSON.stringify(review.missing));
const { subject, unsignedReceipt, unsignedReceiptSha256:prefabReceiptSha256 } = review;
const raw = await readFile(join(artifacts,sourceVersion)), source = JSON.parse(raw);
assert.equal(sha(raw), sourceVersion);
assert.deepEqual(JSON.parse(gunzipSync(await readFile(candidate.payload))),source);
assert.equal(subject.role, 'passive-public-access');
assert.match(canonicalId, /^r1:greenhouse:[a-z-]+:(small|medium):\d+$/);
assert.deepEqual([source.id,source.category,source.architecturalIdentity.actualGrowing],[canonicalId,'greenhouse',false]);
assert(source.placements.every(p => ['live:stone','live:wood','live:dirt','pack4:030'].includes(p.asset) &&
  !p.operational && (!p.purpose || (p.operational === false &&
    ['raised-growing-tray','decorative-potting-soil','potting-table'].includes(p.purpose)))));
assert(source.walkable.length && source.walkable.every(at=>at[1]===1));
const doors = source.portals.filter(p => p.from === 'outside');
assert.equal(doors.length, 1);
assert(source.portals.every(p => p.opening === 'passage' && p.passable === true && p.at[1] === 1));
assert.deepEqual(contract.entrances,[{at:doors[0].at,facing:'north',road:true}]);

const sessionHashes = new Set();
async function verifySite(prefix) {
  const native = await checked(prefix+'native.json'), pair = await checked(prefix+'pair.json'), report = await checked(prefix+'report.json');
  const { scope, placement, paving, planBytes, proposal } = pair, plan = JSON.parse(planBytes);
  const request = await checked(prefix+'request.json');
  assert.equal(references[prefix+'request.json'],native.inputSha256);
  assert.equal(hash(request.site),native.siteSha256);
  assert.equal(request.site.id,scope.site);
  assert.equal(request.seed,scope.seed);
  assert.equal(request.site.biome,source.biome);
  assert.equal(request.producer,producer);
  assert.deepEqual(request.source,native.source);
  assert(native.ok && native.sourceUnchanged && !native.admitted && native.authority==='detached-only');
  assert.deepEqual(native.proposal, proposal);
  assert.equal(native.pairSha256, references[prefix+'pair.json']);
  assert.equal(report.pairPin, native.pairSha256);
  assert.equal(sha(planBytes), native.planSha256);
  assert.equal(report.planSha256, native.planSha256);
  assert.equal(plan.kind, 'mythwrought.settlement-prestige.v1');
  assert.equal(settlementClassForSite(scope.site),'village');
  assert.equal(scope.generator,'mythwrought-world-ascension-v120');
  assert.deepEqual(plan.scope, scope);
  const [dx,dy,dz] = doors[0].at;
  assert([0,1].includes(dz));
  const [ox,oy,oz] = plan.pose.origin;
  // A recessed entrance prepends the original authored porch to the exterior proposal.
  if (dz===1) assert.deepEqual(plan.approaches[0][0],[ox+dx,oy+dy,oz]);
  assert.deepEqual(proposal, { kind:plan.kind, scope, beforeSha256:plan.beforeSha256, original:plan.original,
    pose:plan.pose, road:plan.road, approach:plan.approaches[0].slice(dz) });
  assert.deepEqual(report.scope, scope);
  assert.deepEqual(plan.original, { canonicalId, sourceVersion });
  assert.deepEqual(native.source, { ...plan.original, placementContractSha256:hash(contract) });
  assert.equal(plan.pose.turns, 0);
  assert.equal(plan.approaches.length, 1);
  assert.deepEqual(plan.approaches[0].at(-1),plan.road.route[0]);
  assert(!Object.keys(plan).some(k => !['kind','scope','beforeSha256','original','pose','approaches','volumeSha256',
    'volumeCells','cuts','foundation','road'].includes(k)), 'Special support or access needs separate review');
  assert(plan.volumeCells > 0 && plan.road.cells.length && consecutiveVillageRoadStages(placement,paving,scope));
  const placed = openVillagePlacementStage(placement,scope).stage, paved = openVillagePlacementStage(paving,scope).stage;
  assert.equal(hash(placed.before),plan.beforeSha256);
  assert.equal(report.beforeSha256,plan.beforeSha256);
  assert.equal(native.beforeSha256,plan.beforeSha256);
  assert.deepEqual(Object.keys(placed.before).sort(), ['base','manual14','pack2','pack3','pack5','profile']);
  assert.deepEqual(JSON.parse(placed.before.base[0]).edits,[]);
  assert(['pack2','manual14','pack5','pack3'].every(k=>placed.before[k].every(v=>v===null)));
  assert(!placed.extension && !paved.extension);
  assert.deepEqual(request.before,placed.before);
  assert.deepEqual(placed.staged,paved.before);
  assert.deepEqual(placed.plots,[{...plan.original,...plan.pose}]);
  assert.deepEqual(placed.plots,paved.plots);
  assert.deepEqual(paved.road,plan.road.cells);
  assert.deepEqual(report.plot,placed.plots[0]);
  assert(!report.settlementApproval && !report.catalogApproval);
  const { origin, turns } = plan.pose;
  const worldAt = at => at.map((v,i)=>v+origin[i]);
  assert.deepEqual(report.mounted.walk.entrance.at,worldAt(doors[0].at));
  assert(report.mounted.walk.forward.ok && report.mounted.walk.reverse.ok);
  assert.deepEqual([report.identity.biome,report.identity.classification,report.identity.id],[source.biome,'village',scope.site]);
  const seal = await readFile('nonblock-stage-assets.json');
  assert.equal(sha(seal),report.manifestPin);
  const shell = await readFile('sw-m5.js','utf8');
  assert.equal(report.release,shell.match(/const ASSET_RELEASE='([^']+)'/)[1]);
  assert.equal(report.worker.release, report.release);
  assert.equal(report.worker.count,Object.keys(JSON.parse(seal).assets).length-2);
  const stages = [sha(placement),sha(paving)];
  assert.deepEqual(report.expected,stages);
  assert.deepEqual(report.errors,[]);
  assert(report.ok && report.settingsSave==='World edits verified and saved' && report.originClosed==='ECONNREFUSED');
  // Preserve corroboration from Chromium itself alongside the original unchanged report.
  const launch = await checked(prefix+'launch.json');
  assert.equal(launch.reportSha256,references[prefix+'report.json']);
  assert.equal(launch.launcherSha256,sha(await readFile('tests/civ-prestige-initial-road-browser.mjs')));
  assert.equal(launch.sessions.length,2);
  const [warm,cold] = launch.sessions;
  assert.match(warm.visits[0],/^http:\/\/127\.0\.0\.1:\d+\/preboot$/);
  const preview = new URL('/?alpha-preview',warm.visits[0]).href;
  assert.deepEqual(warm.visits,[warm.visits[0],preview]);
  assert.deepEqual(cold.visits,[preview]);
  assert(launch.launcherModifiedMs <= warm.createdMs && warm.createdMs <= launch.frontMs &&
    launch.frontMs < launch.returnMs && launch.returnMs < cold.createdMs && warm.modifiedMs < cold.createdMs &&
    cold.createdMs <= launch.reportMs && warm.name !== cold.name);
  for (const session of launch.sessions) {
    assert.match(session.sha256,/^[0-9a-f]{64}$/);
    assert(!sessionHashes.has(session.sha256) && session.bytes>0);
    sessionHashes.add(session.sha256);
  }
  const banks = Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)]));
  assert.equal(Object.keys(banks).length,6);
  const features = source.placements.filter(p=>p.purpose).map(p=>({at:worldAt(p.at),purpose:p.purpose,
    id:p.asset==='live:dirt'?BLOCK.DIRT:BLOCK.WOOD}));
  assert(features.some(f=>f.purpose==='potting-table') && features.some(f=>f.purpose==='decorative-potting-soil'));
  for (const readback of [report.before,report.saved,report.cold]) {
    assert.deepEqual(readback,{revisions:[1,2,2],expected:stages,name:report.identity.name,
      roads:paved.road.map(c=>c.at.join(',')),blocks:paved.road.map(()=>71),features,faults:[],banks});
  }
  const { route } = report;
  const covers = ([x,y,z]) => route.some(([u,v,w])=>Math.floor(u)===x && Math.floor(w)===z && Math.abs(y-v)<.18);
  assert(paved.road.every(({at:[x,y,z]})=>covers([x,y+1,z])));
  assert(plan.road.route.every(covers) && plan.approaches[0].every(covers));
  assert(source.portals.every(p=>covers(worldAt(p.at))));
  const room = source.rooms.find(r=>r.id==='potting-workroom');
  assert(room && route.at(-1).every((v,i)=>v>=room.min[i]+origin[i] && v<room.max[i]+origin[i]));
  for (const [trip,points] of [[report.inward,route],[report.outward,route.toReversed()]]) {
    assert.deepEqual(trip.completed.map(c=>c.point),points);
    for (const {point:[x,y,z],reached:p} of trip.completed) assert(p.seed===scope.seed && p.onGround &&
      p.creative===false && Math.abs(p.feet-y)<=.025 && Math.hypot(p.x-x,p.z-z)<=.18);
  }
  for (const [file,key] of [['front','front'],['inside','inside'],['returned','returnView']])
    assert.equal(sha(await input(prefix+file+'.png')),report[key]);

  const siteScope = { ...scope, biome:source.biome, classification:'village', origin, turns,
    placementAuthority:'prestige', servicePath:'ordinary', placementSha256:stages[0], pavingSha256:stages[1],
    baselineSha256:plan.beforeSha256, runtimeDependenciesSha256:report.manifestPin,
    prestigePlanSha256:report.planSha256, prestigeBeforeSha256:plan.beforeSha256 };
  const evidence = {};
  for (const check of ['bearing','road','gameplay','settingsSave','offlineRecovery']) {
    const artifactSha256 = references[prefix+(['bearing','road'].includes(check)?'pair.json':'report.json')];
    evidence[check] = {artifactSha256, assertion:check};
  }
  return {schema:'mythwrought.production-qualification-receipt.v1',kind:'site',subject,scope:siteScope,evidence};
}

const first = await verifySite('site-1/'), second = await verifySite('site-2/');
for (const field of ['site','seed','placementSha256','pavingSha256','prestigePlanSha256','prestigeBeforeSha256'])
  assert.notEqual(first.scope[field],second.scope[field], 'Two independent Prestige sites required: '+field);
assert.notEqual(first.evidence.gameplay.artifactSha256,second.evidence.gameplay.artifactSha256);
const sites = [first,second], sitePins = sites.map(hash);
const entry = {...subject,biome:source.biome,classes:['village'],placement:contract};
const builderHead = pins.expectedBuilderHead;
const ports = await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',{builderHead,builderTree});
assert(!ports.packet.admissions.some(r=>r.canonicalId===canonicalId));
const producerCatalog = JSON.parse(gunzipSync(await readFile('assets/civilization/'+producer+'/catalog.json.gz')));
assert.equal(producerCatalog.geometry.builderTree,builderTree);
for (const [from,to] of [[producerCatalog.sources,ports.catalog.sources],
    [producerCatalog.geometry.records,ports.catalog.geometry.records]]) {
  const matches = from.filter(r=>r.canonicalId===canonicalId && r.version===sourceVersion);
  assert.equal(matches.length,1);
  assert(!to.some(r=>r.canonicalId===canonicalId));
  to.push(matches[0]);
}
ports.geometry[sourceVersion] = producer;
const ref = pin => 'sha256:'+pin+'#'+canonicalId;
await mkdir(out);
const status = await writeOriginalServiceProduction({...ports,output:join(out,'pending-only'),builderHead,builderTree,
  payloads:new Map([[sourceVersion,raw]]), candidateOnly:true, entries:[{...entry, native:ref(candidate.artifactSha256),
    originalVisual:ref(candidate.artifactSha256), functional:ref(first.evidence.gameplay.artifactSha256), placementReceipt:ref(sitePins[0]),
    prefabQualificationReceiptSha256:prefabReceiptSha256, siteQualificationReceiptsSha256:sitePins}]});
for (const [name,value] of Object.entries({prefab:JSON.parse(unsignedReceipt),site1:first,site2:second,entry}))
  await writeFile(join(out,name+'.unsigned.json'),JSON.stringify(value),{flag:'wx'});
const summary = {status:'pending-independent-review', ...status, prefabReceiptSha256,sitePins,
  baselineApprovalsSha256:approvalsSha256,
  approvalGranted:false, newlyAdmitted:0};
await writeFile(join(out,'review.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log(summary);
