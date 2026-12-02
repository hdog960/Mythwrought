import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession44} from '../src/building-pool/builder-a/session44-commerce.mjs';
import {getBuilderASession46SupportSuccessors} from '../src/building-pool/builder-a/session46-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S46 same-ID original preservation and zero residual',()=>{for(const b of getBuilderASession46SupportSuccessors()){const old=getBuilderASession44().find(x=>x.id===b.id);assert.equal(b.voxels.length,{"r2:magic-shop:mountain:medium:04":8756,"r2:potion-shop:desert:large:02":17698}[b.id]);assert.equal(auditResidualAlternatives(b).residual.length,0);const m=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(m.get([c.x,c.y,c.z].join(',')),c);}});
