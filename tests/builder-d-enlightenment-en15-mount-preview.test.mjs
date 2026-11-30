import test from 'node:test';
import assert from 'node:assert/strict';
import {auditEn15Enclosure,getEn15MountPreviews} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';
import {getEn15Buildings} from '../src/building-pool/builder-d-enlightenment/en15-buildings.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
test('EN15 actual paired states and bounded source-space seating',()=>{const a=auditEn15Enclosure();assert.equal(a.cells,24);assert.ok(a.comparisons>0);const b=getEn15MountPreviews();assert.equal(b.length,4);assert.equal(b.reduce((n,x)=>n+x.mounts.length,0),15);for(const x of b)for(const m of x.mounts){assert.ok(m.contacts>0);assert.equal(m.runtimePlacement,false);assert.ok(m.mesh.positions instanceof Float32Array);}const d=getEn15Buildings().flatMap(b=>auditEn13Pairs(b,{resolvePack2BuilderAsset}));assert.equal(d.length,11);for(const p of d){assert.equal(p.qualified,true);assert.equal(p.leaves.length,4);assert.ok(p.largestClosedProjectedGap<.56);}});
