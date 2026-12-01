import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession40} from '../src/building-pool/builder-a/session40-commerce.mjs';
import {getBuilderASession42SupportSuccessors} from '../src/building-pool/builder-a/session42-support-successors.mjs';
import {auditResidualAlternatives} from '../src/building-pool/builder-a/session27-residual-alternatives.mjs';
test('S42 exact support successor preservation',()=>{for(const b of getBuilderASession42SupportSuccessors()){const old=getBuilderASession40().find(x=>x.id===b.id);assert.equal(b.voxels.length,{"r2:bakery:mountain:medium:04":6957,"r2:potion-shop:snow:large:01":15400}[b.id]);assert.equal(auditResidualAlternatives(b).residual.length,0);const m=new Map(b.voxels.map(c=>[[c.x,c.y,c.z].join(','),c]));for(const c of old.voxels)assert.deepEqual(m.get([c.x,c.y,c.z].join(',')),c);}});
