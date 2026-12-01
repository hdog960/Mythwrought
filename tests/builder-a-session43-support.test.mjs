import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession41} from '../src/building-pool/builder-a/session41-commerce.mjs';
import {getBuilderASession43SupportSuccessors} from '../src/building-pool/builder-a/session43-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S43 same-ID original preservation and zero residual',()=>{for(const b of getBuilderASession43SupportSuccessors()){const old=getBuilderASession41().find(x=>x.id===b.id);assert.equal(b.voxels.length,{"r2:bakery:desert:large:02":15003,"r2:potion-shop:enchanted-forest:medium:01":7550}[b.id]);assert.equal(auditResidualAlternatives(b).residual.length,0);const m=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(m.get([c.x,c.y,c.z].join(',')),c);}});
