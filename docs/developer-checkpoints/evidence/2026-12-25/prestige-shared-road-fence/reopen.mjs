// Detached target readback. No mutation or gameplay receipt.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {draftVillagePlacementStorage as draft} from './src/civilization/placement-save-repair.mjs';
import {openVillagePlacementStage as open,repairVillagePlacementStage as check, villagePlacementStageScope as scopeOf} from './src/civilization/placement-stage.mjs';
import {withVillagePlacementOwner as withOwner} from './src/civilization/placement-owner.mjs';
const raw=gunzipSync(readFileSync(process.argv[2])),pair=JSON.parse(raw),run=JSON.parse(readFileSync(process.argv[3]));
assert.equal(createHash('sha256').update(raw).digest('hex'),run.pairSha256);
for(const key of ['placement','paving']){
 const start=performance.now(),record=pair[key],scope=scopeOf(record),{seed}=scope;
 assert.equal(run[key].readbackEverySlot,true);
 assert.equal(createHash('sha256').update(record).digest('hex'),run[key].sha256);
 const disk=draft(seed,open(record,scope).stage.staged);
 const readOnly={getItem:k=>disk.getItem(k),setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('remove')};
 await withOwner({storage:readOnly,scope,isolated:false,verifyWriteAuthority:i=>i.seed===seed&&i.site===scope.site&&i.generator===scope.generator},async owner=>{
  const result=check(readOnly,record,scope,owner.isCurrent);
  console.log(JSON.stringify({key,sha256:run[key].sha256,...result,ms:+(performance.now()-start).toFixed(3)}));
  assert.deepEqual(result,{ok:true,state:'staged',repaired:false});
 });
}
