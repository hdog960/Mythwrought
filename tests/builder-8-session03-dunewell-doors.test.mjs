import test from 'node:test';
import assert from 'node:assert/strict';
import {dunewellDoorSidecar,inspectDunewellDoorEndpoints} from '../src/building-pool/builder-8/session03-dunewell-doors.mjs';
import * as producer from '../src/block-packs/pack-2/joinery.mjs';
test('Dunewell seven optional paired endpoint assemblies are isolated, restored and open/closed distinguishable',()=>{const s=dunewellDoorSidecar();assert.equal(s.pairs.length,7);assert.equal(s.pairs.flatMap(p=>p.panels).length,28);assert.equal(s.worldPlacement,false);const r=inspectDunewellDoorEndpoints(s,producer);assert.equal(r.results.length,7);assert.equal(r.states,56);assert.equal(r.meshes,56);for(const p of r.results){assert.ok(p.closedHits>0);assert.equal(p.openHits,0);}});

