import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession42} from '../src/building-pool/builder-a/session42-commerce.mjs';
import {getBuilderASession44SupportSuccessors} from '../src/building-pool/builder-a/session44-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S44 same-ID original preservation and zero residual',()=>{for(const b of getBuilderASession44SupportSuccessors()){const old=getBuilderASession42().find(x=>x.id===b.id);assert.equal(b.voxels.length,{"r2:general-store:mountain:large:03":13087,"r2:bakery:temperate:large:03":12142}[b.id]);assert.equal(auditResidualAlternatives(b).residual.length,0);const m=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(m.get([c.x,c.y,c.z].join(',')),c);}});
