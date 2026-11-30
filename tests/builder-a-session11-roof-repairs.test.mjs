import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession02} from '../src/building-pool/builder-a/session02-commerce.mjs';
import {getBuilderASession03} from '../src/building-pool/builder-a/session03-commerce.mjs';
import {getBuilderASession04} from '../src/building-pool/builder-a/session04-commerce.mjs';
import {getBuilderASession11RoofRepairs} from '../src/building-pool/builder-a/session11-roof-repairs.mjs';
test('S11 final five same-ID repairs preserve lower architecture',()=>{const old=[...getBuilderASession02(),...getBuilderASession03(),...getBuilderASession04()].filter(b=>b.id!=='r2:bookshop:desert:small:04'),next=getBuilderASession11RoofRepairs();assert.equal(next.length,5);for(let i=0;i<old.length;i++){const a=old[i],b=next[i];assert.equal(a.id,b.id);assert.deepEqual(a.rooms,b.rooms);assert.deepEqual(a.openings,b.openings);assert.deepEqual(a.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]),b.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]));assert.deepEqual(a.voxels.filter(v=>v.y===7).map(v=>[v.x,v.z]),b.voxels.filter(v=>v.material==='pack3:029').map(v=>[v.x,v.z]));}});
