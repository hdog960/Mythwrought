import assert from 'node:assert/strict';
import test from 'node:test';
import {createBuildingCatalog} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {openBoundedBuildingCatalog} from '../src/civilization/bounded-building-source.mjs';
import {originalModulePlacement} from '../tools/civilization/original-module-placement.mjs';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { preparePendingSources } from '../tools/civilization/prestige-qualification-flow.mjs';
import { preparePrefabReviewPacket } from '../tools/civilization/prepare-prefab-review-packet.mjs';
import { openOriginalServiceProduction, writeQualifiedOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)), builder=process.env.BUILDER;
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=o=>sha(JSON.stringify(o));
const desert={canonicalId:'r3:watchtower:desert:small:1',sourceVersion:'878153b009a3f815f4ed002f87629ed28b47ca2e9fb618b9d603019cf09d42b8'};
const snow={canonicalId:'r3:watchtower:snow:small:1',sourceVersion:'16aa45cfd6cc9350bc40826f70c9907d072d25edbca2ac2bbceb2b8d94a6c3f6'};

test('frozen module binding survives source, unsigned prefab and guarded intake without granting a site',{skip:!builder},async()=>{
  const batch=await preparePendingSources({root,builder,ids:[desert.canonicalId,snow.canonicalId,'r1:stable:mountain:large:001']});
  for(const [i,original,pin,contacts] of [
    [0,desert,'6e718dd6eef820c10464f749b52f0c989348a711b4fba07075d8a81fcada90dd',323],
    [1,snow,'942363a12cd324def1a6266b128244d39ece51424b7d675ab4d0630d2cb05248',352]
  ]){
    const r=batch.records[i];
    assert.equal(r.state,'source-bound-only',r.reason);
    assert.equal(r.sourceVersion,original.sourceVersion);
    assert.equal(r.contractSha256,pin);
    assert.equal(hash(r.writerSource.placement),pin);
    assert.equal(r.writerSource.placement.foundations.length,contacts);
    assert.equal(r.grantsPlacementAuthority,false);
    assert(!r.candidate && !r.admitted && !r.proofRefs);
  }
  // Independent Hearth fixture with a pinned prior candidate, without rerunning any placement.
  const third=batch.records[2];
  assert.equal(third.state,'pending-source-derived');
  const {canonicalId,sourceVersion,category,biome,size,writerSource}=third;
  assert.equal(hash({canonicalId,sourceVersion,category,biome,size,settlements:['town'],placement:writerSource.placement}),
    '34281bf3bb79bd8f92e96f1d6ff22b18cbebf063a6f93e1762809c0fc102a2fa');
  const role='original public lookout';
  const manifest={schema:'mythwrought.prefab-review-manifest.v1',candidates:[{...desert,role}]};
  const [row]=(await preparePrefabReviewPacket({root,manifest,pendingBuilder:builder})).results;
  assert.equal(row.subject.placementContractSha256,batch.records[0].contractSha256);
  assert.equal(row.status,'refused');
  assert(row.missing.some(x=>x.reason==='missing-artifact'));
  assert(!row.unsignedReceipt && !row.missing.some(x=>x.reason==='missing-or-foreign-contract'));
  const ports=await openOriginalServiceProduction(root+'assets/civilization/ordinary-desert-production',batch);
  const {packet}=ports,baseline=hash(packet),index=hash(ports.catalog),geometry=hash(ports.geometry);
  const {bindPendingWriterSources}=await import('../tools/civilization/prestige-qualification-flow.mjs');
  const pending=await bindPendingWriterSources({root,builder,entries:[desert,snow]});
  const transferred=pending.prepareTransfer(ports);
  assert.deepEqual(transferred.catalog.sources.slice(0,-2),ports.catalog.sources);
  assert.deepEqual(transferred.catalog.geometry.records.slice(0,-2),ports.catalog.geometry.records);
  const bytesIndex=Buffer.from(JSON.stringify(transferred.catalog));
  const stock=await openBoundedBuildingCatalog('http://localhost/unsigned/',{
    createBuildingCatalog,expectedBuilderHead:batch.builderHead,
    expectedIndexBytes:bytesIndex.length,expectedIndexSha256:sha(bytesIndex),
    fetchGeometry(url){
      const name=url.pathname.split('/').at(-1);
      return new Response(name==='catalog.json'?bytesIndex:transferred.payloads.get(name.slice(0,-5)));
    }});
  for(const {canonicalId:id,sourceVersion:version} of [desert,snow]){
    const inspected=await stock.inspectPlacementSource(id,version);
    assert.equal(hash(inspected.blueprint),version);
    assert.deepEqual(inspected.entry.settlements,[]);
    assert.equal(inspected.entry.placement,null);
    const record=transferred.catalog.geometry.records.find(r=>r.version===version);
    const bytes=transferred.payloads.get(version);
    assert.equal(sha(bytes),version);
    assert.deepEqual([record.producerId,record.canonicalId,record.bytes],[id,id,bytes.length]);
    assert.equal(transferred.geometry[version],'ordinary-desert-production/services');
  }
  assert.throws(()=>pending.prepareTransfer({...ports,payloads:new Map([[desert.sourceVersion,
    transferred.payloads.get(snow.sourceVersion)]])}),/foreign-pending-payload/);
  assert.throws(()=>pending.prepareTransfer(transferred),/pending-catalog-mismatch/);
  assert.deepEqual([hash(ports.catalog),hash(ports.geometry)],[index,geometry]);
  const attempt=entry=>writeQualifiedOriginalServiceProduction({root,pendingBuilder:builder,packet,
    builderHead:batch.builderHead,builderTree:batch.builderTree,expectedApprovalSha256:hash(packet),
    reviewedEntries:[{entry:{...desert,classes:['village'],role,...entry}}]});
  await assert.rejects(attempt({}),/needs-prefab-receipt/);
  await assert.rejects(attempt({sourceVersion:snow.sourceVersion}),/pending-source-mismatch/);
  await assert.rejects(attempt({contractSha256:batch.records[1].contractSha256}),/pending-contract-mismatch/);
  const frozen=await openPinnedBuilderSources(builder);
  const raw=originalModulePlacement(await frozen.inherited.inspectBlueprint(desert.canonicalId,desert.sourceVersion),
    desert.sourceVersion,'desert');
  assert.deepEqual(raw,batch.records[0].writerSource.placement);
  assert.equal(hash(raw),'75fb07fccc8c7e13d2a7dc5a6edea5fda4c781e3a385d54ccbdff75bec31a618');
  await assert.rejects(attempt({placement:raw}),/pending-contract-mismatch/);
  assert.equal(hash(packet),baseline);
});

// Repository fixture, independent of the optional checkpoint evidence tree.
// The authenticated direct typed pair has a separate pinned archive replay.
const file='tests/fixtures/civ-road-ready-v120-desert-village-5-2.json.gz';
const pin='90a1bc328d9ac8f2a8bdd0601efcf315b6e6e024c1126f2de3f2a5d82d9036e5';
const house={canonicalId:'r1:house:desert:small:012',
  sourceVersion:'215f985769bf82253eee01497b30eaf9b7128a139a78c52af6d0be8adfbd0e33'};

test('ordinary pair checks the actual staged original and never establishes authority',async()=>{
  const {inspectPrestigeCandidatePair}=await import('../tools/civilization/prestige-candidate-pair.mjs');
  const bytes=await readFile(root+file);
  const result=inspectPrestigeCandidatePair(bytes,pin,house);
  assert.equal(result.state,'cohort-match-only');
  assert.equal(result.scope.site,'civ:surface-v1:2131249359:5:2');
  assert.deepEqual(result.plot,{...house,origin:[4295,9,1905],turns:3});
  assert.equal(result.provesSite,false);
  assert(!result.placementAuthority && !result.prestigePlanSha256);
  assert.throws(()=>inspectPrestigeCandidatePair(bytes,pin,desert),/candidate-not-in-placement-cohort/);
  assert.throws(()=>inspectPrestigeCandidatePair(bytes,pin,{...house,sourceVersion:snow.sourceVersion}),/candidate-not-in-placement-cohort/);
  assert.throws(()=>inspectPrestigeCandidatePair(bytes,pin,{...house,placement:{orientations:[0]}}),/unbound-candidate-turn/);
  assert.throws(()=>inspectPrestigeCandidatePair(bytes,snow.sourceVersion,house),/stale-candidate-pair/);
});

test('adding a proposal or extension to an ordinary pair cannot manufacture an initial placement',async()=>{
  const {inspectPrestigeCandidatePair}=await import('../tools/civilization/prestige-candidate-pair.mjs');
  const {gunzipSync}=await import('node:zlib');
  const bytes=await readFile(root+file);
  assert.equal(sha(bytes),pin);
  const ordinary=JSON.parse(gunzipSync(bytes));
  for(const [field,reason] of [['proposal',/missing-typed-plan/],['extension',/extension-is-not-initial-placement/],
    ['next',/extension-is-not-initial-placement/]]){
    const invalid=JSON.stringify({...ordinary,[field]:null});
    assert.throws(()=>inspectPrestigeCandidatePair(invalid,sha(invalid),house),reason);
  }
});
