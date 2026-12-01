import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reinforceBuilder5S03} from '../src/building-pool/builder-5/session03-bearing.mjs';
import {getBuilder5Session03BearingVersions} from '../src/building-pool/builder-5/session03-bearing-frozen.mjs';
test('B5 S03 measured bounded reinforcement and exact frozen geometry',()=>{const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));const actual=reinforceBuilder5S03(read('../docs/building-pool/builder-c-bastions/session47-s46-door-shapes.json').results);assert.deepEqual(actual.map(x=>x.evidence),read('../docs/building-pool/builder-5/session03-bearing.json').results);assert.deepEqual(actual.map(x=>x.blueprint.voxels),getBuilder5Session03BearingVersions().map(x=>x.voxels));});
