// Existing source and owner data only. No renderer, settlement generation or live profile.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {fixtureOverlays} from '../assets/civilization/ordinary-desert-production/residential-receiving.mjs';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {deriveHearthVariants} from '../tools/civilization/prestige-hearth-variants.mjs';
import {openPrefabVisualSource} from '../tools/civilization/prepare-pending-prefab-visual-fixture.mjs';

const builder=process.env.BUILDER;
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=o=>sha(JSON.stringify(o));

test('Windshade assignments must match the exact successor indices and frozen placement',{skip:!builder},async()=>{
  const bytes=gunzipSync(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-desert-v1172-residential-cohort-native.json.gz',import.meta.url)));
  assert.equal(sha(bytes),'b72b6482de5f06ec3baadaab10d4e940bce764bc4aec92873a6ec592476613a0');
  const id='r1:house:desert:small:002';
  const row=JSON.parse(bytes).results.find(r=>r.canonicalId===id);
  assert.deepEqual({sourceVersion:row.sourceVersion,overrides:row.fixtureOverrides},fixtureOverlays[id]);
  const bound=await openPrefabVisualSource(builder,row);
  assert.equal(bound.overlaySha256,'126f15f831fcb0244c99a222a83c23c27aaa1d715106cb5ad1e00c5ae3937588');
  for(const change of [
    r=>{r.fixtureOverrides[0][1].variant='kiln-soldier-course';},
    r=>{r.fixtureOverrides[0][0]++;},
    r=>{r.fixtureOverrides[0][1].at=[1,1,1];},
    r=>{r.placement.maxFoundationDepth++;},
    r=>{r.fixtureOverrides=[];},
  ]){
    const changed=structuredClone(row);
    change(changed);
    changed.overlaySha256=bound.overlaySha256;
    await assert.rejects(openPrefabVisualSource(builder,changed),{code:'ERR_ASSERTION'});
  }
});

test('Snowbud stays unchanged when the source has no assignments',{skip:!builder},async()=>{
  const f=await openPinnedBuilderSources(builder);
  const {auditM1PhysicalSources}=await import(pathToFileURL(resolve(builder,'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
  const id='r1:greenhouse:snow:small:001',v='8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd';
  const blueprint=await f.inherited.inspectBlueprint(id,v);
  const d=deriveHearthVariants(blueprint,v,auditM1PhysicalSources);
  assert.deepEqual(d.binding.overrides,[]);
  assert.equal(d.pack5.checked,0);
  assert.equal(d.overlaySha256,hash({original:blueprint,staticPlacements:blueprint.placements,doors:[]}));
});
test('Saffron Passway exact original independently derives its mounted lamp and brick variant binding',{skip:!builder},async()=>{
 const f=await openPinnedBuilderSources(builder),id='r1:inn:desert:small:001',v='da648ee251566013f274d118ad25dd599da339a12207e563362658dd958c47f6';
 const {auditM1PhysicalSources}=await import(pathToFileURL(resolve(builder,'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));const {readPinnedBlueprint}=await import('../tools/civilization/pinned-builder-sources.mjs');const {blueprint}=await readPinnedBlueprint(f.inherited,f.sources.get(id));assert.equal(hash(blueprint),v);
 const d=deriveHearthVariants(blueprint,v,auditM1PhysicalSources);assert.deepEqual(d.binding.overrides.find(([i])=>i===1785),[1785,{at:[5,1,8],orientation:'south'}]);assert.equal(d.pack5.state,'verified');assert.equal(d.mounted.staticPlacements[1785].asset,'pack4:064');assert.deepEqual(d.mounted.staticPlacements[1785].at,[5,1,8]);
});

test('Compiled Fablebend version retains an independently authenticated exact payload pin',{skip:!builder},async()=>{
 const f=await openPinnedBuilderSources(builder),id='r1:inn:temperate:small:005',v='64a017f73ee5f9a6f04b00185fed1c5971991d4c99b3dc66ea970cee9a821a28';
 const {readPinnedBlueprint,authenticatePinnedBlueprint}=await import('../tools/civilization/pinned-builder-sources.mjs');
 const original=f.sources.get(id),{blueprint}=await readPinnedBlueprint(f.inherited,original);
 const pin=authenticatePinnedBlueprint(blueprint,original);assert.equal(original.version,v);assert.notEqual(pin,v);assert.equal(pin,'345fa84fef95f725d554289e82afa3ce89478af3cefdb8136f4a14579960f7af');
 const {auditM1PhysicalSources}=await import(pathToFileURL(resolve(builder,'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
 const d=deriveHearthVariants(blueprint,v,auditM1PhysicalSources,undefined,pin);assert.equal(d.pack5.state,'verified');
 const altered=structuredClone(blueprint);altered.placements[0].asset='pack4:064';assert.throws(()=>deriveHearthVariants(altered,v,auditM1PhysicalSources,undefined,pin));
 assert.throws(()=>deriveHearthVariants(blueprint,v,auditM1PhysicalSources));
});
