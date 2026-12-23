import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyFoundationContactSupport} from '../tools/civilization/village-healer-site.mjs';
import {verifyReviewedVillageHealer} from '../tools/civilization/reviewed-village-healer-job.mjs';
const root=new URL('../docs/developer-checkpoints/evidence/2026-12-23/mountain-village-healer-catalog-289/',import.meta.url);
const json=f=>JSON.parse(readFileSync(new URL(f,root))),entry=json('entry.json'),prefab=json('prefab.json'),sites=[json('site1.json'),json('site2.json')],readArtifact=h=>readFileSync(new URL('artifacts/'+h,root));
test('actual Mountain ward contacts can be naturally solid without one new fill per contact',async()=>{
 assert.equal((await verifyReviewedVillageHealer({entry,prefab,sites,readArtifact})).length,6);
});
test('full natural geology and Mountain snow accepted; air and non-solid flora refused',()=>{
 const plot={canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,turns:0,origin:[0,5,0]},contract={...entry.placement,foundations:[[0,0],[1,0]]};
 assert.equal(verifyFoundationContactSupport({get:x=>x?502:3},plot,contract).length,2);
 assert.throws(()=>verifyFoundationContactSupport({get:x=>x?0:3},plot,contract),/Unsupported authored foundation/);
 assert.throws(()=>verifyFoundationContactSupport({get:x=>x?510:3},plot,contract),/Unsupported authored foundation/);
});
