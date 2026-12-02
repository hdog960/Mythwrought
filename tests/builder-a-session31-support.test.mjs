import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession29} from '../src/building-pool/builder-a/session29-commerce.mjs';
import {reinforceDeck} from '../src/building-pool/builder-a/session12-support-successors.mjs';
import {getBuilderASession31SupportSuccessors} from '../src/building-pool/builder-a/session31-support-successors.mjs';
test('S31 bounded same-ID successors preserve original cells and close source bearing distance',()=>{const b=getBuilderASession29(),s=getBuilderASession31SupportSuccessors();assert.equal(s.length,2);for(let i=0;i<b.length;i++){const r=reinforceDeck(b[i]);assert.deepEqual(s[i],r.blueprint);assert.equal(r.afterBeyondTarget,0);assert.equal(r.afterMax,5);const m=new Map(s[i].voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of b[i].voxels)assert.deepEqual(m.get([v.x,v.y,v.z].join(',')),v);assert.equal(s[i].voxels.length,b[i].voxels.length+r.posts.length*4);}});
