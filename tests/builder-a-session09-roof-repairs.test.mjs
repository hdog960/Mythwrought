import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession08} from '../src/building-pool/builder-a/session08-commerce.mjs';
import {getBuilderASession09RoofRepairs} from '../src/building-pool/builder-a/session09-roof-repairs.mjs';
test('S09 preserves identities, lower architecture and original ridge coordinates',()=>{const old=getBuilderASession08(),next=getBuilderASession09RoofRepairs();for(let i=0;i<old.length;i++){const a=old[i],b=next[i];assert.equal(a.id,b.id);assert.deepEqual(a.rooms,b.rooms);assert.deepEqual(a.openings,b.openings);assert.deepEqual(a.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]),b.voxels.filter(v=>v.y<=5).map(v=>[v.x,v.y,v.z,v.kind]));assert.deepEqual(a.voxels.filter(v=>v.y===7).map(v=>[v.x,v.z]),b.voxels.filter(v=>v.material==='pack3:029').map(v=>[v.x,v.z]));assert.equal(b.voxels.filter(v=>v.y===6).length,b.voxels.filter(v=>v.y===7).length);}});
