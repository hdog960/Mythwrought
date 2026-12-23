import test from 'node:test';import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{resolve}from'node:path';import{pathToFileURL}from'node:url';
import{openPinnedBuilderSources,readPinnedBlueprint,readPinnedHearthDoors}from'../tools/civilization/pinned-builder-sources.mjs';
import{preparePendingSources}from'../tools/civilization/prestige-qualification-flow.mjs';
const builder=process.env.BUILDER,hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sources=[
 ['r1:stable:desert:medium:001','586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d','ae976e62fb0a073c2d4d4b97cad5de99f32c08a321371fd9e7cd797531ab1e78',8,'efe223fab96000faa1338516134e6c76413477625db5bd5987746a7f9b4ba16e','c6b4292fce28de67eedb842362dc86ad01b4f03d04ba67f5d34495c95c808f93'],
 ['r1:harbor-office:enchanted-forest:small:004','eaa356131cfd5200dac0218f2884b5e8f4b9cd12510a72df77b1fa97568ed5d5','0cbce9372a94f751a45fd4a68d229f16eb95ab83d4878a6d1f25bd6126225547',7,'fc9dee02c165a1ed9490d95178d6c078e76dcb937cd3e20937f952249c3d0bd0','c142b38eaf671499d85e79e05d46c2a871916fce67a8016413178491308a125e']];
test('exact original-specific repair family preserves actual authored paired panels and rejects mismatched hash, source, count and exporter',{skip:!builder},async()=>{
 const f=await openPinnedBuilderSources(builder),load=name=>import(pathToFileURL(resolve(builder,name))),cache=new Map();
 for(const [id,v,doorPin,count] of sources){const o=f.sources.get(id),{blueprint}=await readPinnedBlueprint(f.inherited,o);assert.equal(o.version,v);const doors=await readPinnedHearthDoors(o,blueprint,load,cache);assert.equal(doors.length,count);assert.equal(hash(doors),doorPin);
  const bad=(delta)=>({...o,pairedDoorOverlay:{...o.pairedDoorOverlay,...delta}});
  await assert.rejects(()=>readPinnedHearthDoors(bad({doorCount:count-1}),blueprint,load,cache),/foreign-paired-doors/);
  await assert.rejects(()=>readPinnedHearthDoors(bad({version:'a'.repeat(64)}),blueprint,load,cache),/foreign-paired-doors/);
  await assert.rejects(()=>readPinnedHearthDoors(bad({sourceExport:'buildMissing'}),blueprint,load,cache),/missing-pinned-door-producer/);
  const other=f.sources.get(sources.find(t=>t[0]!==id)[0]);await assert.rejects(()=>readPinnedHearthDoors(bad({sourceExport:other.pairedDoorOverlay.sourceExport}),blueprint,load,cache),/ambiguous-door-source/);
  const changed=structuredClone(blueprint);changed.title+=' altered';await assert.rejects(()=>readPinnedHearthDoors(o,changed,load,cache));
 }
 const prior=[...f.sources.values()].find(s=>s.pairedDoorOverlay&&s.sourcePath==='src/building-pool/unified/woodland-and-highland-services.mjs');assert(prior);const {blueprint}=await readPinnedBlueprint(f.inherited,prior);assert.equal(hash(await readPinnedHearthDoors(prior,blueprint,load,cache)),prior.pairedDoorOverlay.version);
});
test('actual pending stock binder preflights both exact repaired contracts and catches missing paired receiving before any site',{skip:!builder},async()=>{
 const result=await preparePendingSources({root:process.cwd(),builder,ids:sources.map(s=>s[0])});for(const [i,r] of result.records.entries()){const [id,v,doorPin,count,contract,overlay]=sources[i];assert.deepEqual([r.canonicalId,r.sourceVersion,r.doorSha256,r.doorCount,r.contractSha256,r.overlaySha256,r.state],[id,v,doorPin,count,contract,overlay,'pending-source-derived']);assert.equal(r.receivingParity.state,'receiving-registration-required');assert.equal(hash(r.receivingParity.requiredRegistration.pairedDoors),doorPin);assert.deepEqual(r.receivingParity.requiredRegistration.overrides,[]);assert.equal(r.receivingParity.authority,false);}
});
