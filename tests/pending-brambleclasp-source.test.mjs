import test from 'node:test';
import assert from 'node:assert/strict';
import {openBrambleclaspSource,brambleclaspSource,groupBrambleclaspPolicy} from '../tools/civilization/pending-brambleclasp-source.mjs';
const builder=process.env.BUILDER;
test('Brambleclasp reopens its real mixed roof stock source and all 347 authored shelter columns, not a new permission',{skip:!builder},async()=>{
 const b=await openBrambleclaspSource(builder,brambleclaspSource);
 assert.deepEqual(b.policy.columnsByPen.map(p=>p.length),[88,128,70,61]);
 assert.equal(b.fixture,null);assert.equal(b.catalog.get(brambleclaspSource.canonicalId).settlements[0],'village');
 assert(await b.catalog.loadBlueprint(brambleclaspSource.canonicalId,{version:brambleclaspSource.sourceVersion,settlement:'town'})===null);
 assert(b.mount(b.blueprint).staticPlacements.length>0);
 const changed=structuredClone(b.policy);changed.columns[0][2]++;assert.throws(()=>groupBrambleclaspPolicy(b.blueprint,changed));
 await assert.rejects(()=>openBrambleclaspSource(builder,{...brambleclaspSource,sourceVersion:'0'.repeat(64)}));
});
