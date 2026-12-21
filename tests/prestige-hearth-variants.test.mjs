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
