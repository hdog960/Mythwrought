import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {rankPendingMirageRoadReadyParcels} from '../tools/civilization/rank-road-ready-parcels.mjs';
import {openFrozenMirageDevelopmentSource} from '../tools/civilization/open-frozen-mirage-development-source.mjs';

test('unarmed source freezes never read development artifacts',async()=>{
 await assert.rejects(openFrozenMirageDevelopmentSource({get root(){assert.fail('read unarmed');}}),/explicit development/);
});
test('unopened exact-looking Mirage cannot start the developer road rank',()=>{
 assert.throws(()=>rankPendingMirageRoadReadyParcels({get world(){assert.fail('touched rank world');}},{sourceVersion:'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784',grantsAuthority:false}),/Independent opened Mirage source required/);
});
const builder=process.env.MYTHWROUGHT_FROZEN_BUILDER_FOR_TEST;
test('tracked candidate source reopens in stock bounded reader with only the official old Builder object store',{skip:!builder},async()=>{
 const root=new URL('../',import.meta.url);const scratchParent=process.cwd();
 const expectedBundleSha256=process.env.MYTHWROUGHT_MIRAGE_DEV_BUNDLE_PIN;
 const options={mode:'development-source-only',root,builder,scratchParent,expectedBundleSha256};
 const {admissions}=JSON.parse(gunzipSync(await readFile(new URL('assets/civilization/ordinary-desert-production/production-approvals.json.gz', root))));
 const installed=admissions.filter(row=>row.canonicalId==='r1:house:desert:small:005');
 if(installed.length){
  assert.deepEqual(installed.map(row=>[row.sourceVersion,row.settlements]),[['ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784',['village']]]);
  await assert.rejects(openFrozenMirageDevelopmentSource(options),/Mirage is already admitted/);
  await assert.rejects(openFrozenMirageDevelopmentSource({...options,expectedBundleSha256:'0'.repeat(64)}),/exact development bundle pin/);
  return;
 }
 const result=await openFrozenMirageDevelopmentSource(options);
 assert.equal(result.grantsAuthority,false);
 assert.throws(()=>rankPendingMirageRoadReadyParcels({}, {...result}),/Independent opened Mirage source required/);
 assert.equal(result.productionSelections,225);
 assert.equal(result.authoredSiblingsUnchanged,14);
 assert.equal(result.placementContractSha256,'d3db02e180f2709d75763177db5b24aff0b6a80044d052353dffab2291681c1f');
 assert.equal(result.sourceVersion,'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784');
 assert.equal(result.previousVersion,'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb');
 assert.equal(result.blueprint.placements.length,1278);
 assert.equal(result.blueprint.placements.some(x=>x.asset==='pack4:064'),false);
 assert.equal(result.producer.commit,'ba93eae1ceaf75af1015d5413be95eb9414cb392');
 assert.equal(result.producer.blob,'126631950c4cfcb704377faeb62fbcd6859d3321');
 assert.equal(result.receiptReviewScope.site,'civ:surface-v1:-1763390187:0:-2');
 await assert.rejects(openFrozenMirageDevelopmentSource({mode:'development-source-only',root,builder,
  expectedBundleSha256:'0'.repeat(64)}),/exact development bundle pin/);
});
