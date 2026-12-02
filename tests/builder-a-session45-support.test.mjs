import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession43} from '../src/building-pool/builder-a/session43-commerce.mjs';
import {getBuilderASession45SupportSuccessors} from '../src/building-pool/builder-a/session45-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S45 same-ID original preservation and zero residual',()=>{for(const b of getBuilderASession45SupportSuccessors()){const old=getBuilderASession43().find(x=>x.id===b.id);assert.equal(b.voxels.length,{"r2:pet-shop:mountain:medium:04":7840,"r2:magic-shop:temperate:large:03":14941}[b.id]);assert.equal(auditResidualAlternatives(b).residual.length,0);const m=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(m.get([c.x,c.y,c.z].join(',')),c);}});
