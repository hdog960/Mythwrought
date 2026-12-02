import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession05} from '../src/building-pool/builder-a/session05-commerce.mjs';
import {getBuilderASession06} from '../src/building-pool/builder-a/session06-commerce.mjs';
import {getBuilderASession07} from '../src/building-pool/builder-a/session07-commerce.mjs';
import {getBuilderASession10RoofRepairs} from '../src/building-pool/builder-a/session10-roof-repairs.mjs';
test('S10 same-ID repairs preserve effective lower architecture',()=>{const old=[...getBuilderASession05(),...getBuilderASession06(),...getBuilderASession07()],next=getBuilderASession10RoofRepairs();assert.equal(next.length,6);for(let i=0;i<old.length;i++){const a=old[i],b=next[i];assert.equal(a.id,b.id);assert.deepEqual(a.rooms,b.rooms);assert.deepEqual(a.openings,b.openings);assert.deepEqual(a.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]),b.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]));assert.deepEqual(a.voxels.filter(v=>v.y===7).map(v=>[v.x,v.z]),b.voxels.filter(v=>v.material==='pack3:029').map(v=>[v.x,v.z]));}});
