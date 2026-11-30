import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession15} from '../src/building-pool/builder-a/session15-commerce.mjs';
import {getBuilderASession16} from '../src/building-pool/builder-a/session16-commerce.mjs';
import {canonicalCommerceUses} from '../src/building-pool/builder-a/session16-canonical-uses.mjs';
test('S16 canonical use successors preserve exact authored geometry and existing rooms',()=>{for(const bp of [...getBuilderASession15(),...getBuilderASession16()]){const q=canonicalCommerceUses(bp);assert.equal(q.id,bp.id);for(const key of ['voxels','openings','routeTargets','circulation'])assert.equal(q[key],bp[key]);assert.equal(q.rooms.length,bp.rooms.length);for(let i=0;i<q.rooms.length;i++){assert.equal(q.rooms[i].name,bp.rooms[i].name);assert.equal(q.rooms[i].bounds,bp.rooms[i].bounds);assert.ok(bp.rooms[i].uses.every(u=>q.rooms[i].uses.includes(u)));}if(q.category==='market-square')for(const u of ['square','vendor-stalls','public-circulation'])assert.ok(q.rooms.some(r=>r.uses.includes(u)));if(q.category==='jeweler')for(const u of ['jewelry-display','secure-workroom'])assert.ok(q.rooms.some(r=>r.uses.includes(u)));}});
