// Run with node --input-type=module - "$pair" < probe.mjs in the detached root.
// Native memory drafts only. Does not finalize any receipt, write world files or open a browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {villagePlacementStageScope as scopeOf,openVillagePlacementStage as open,consecutiveVillageRoadStages as match,
  villagePlacementIncludesPack3 as roof,villagePlacementIncludesConstructionFence as fenced} from './src/civilization/placement-stage.mjs';
import {withVillagePlacementOwner as withOwner,villagePlacementWitnessKey} from './src/civilization/placement-owner.mjs';
import {draftVillagePlacementStorage as draft,readVillagePlacementSave as read,writeReviewedVillageSave as write,
  villagePlacementSaveKeys as keys} from './src/civilization/placement-save-repair.mjs';
import {writeStagedVillagePaving as pave} from './src/civilization/road-placement.mjs';
const started=performance.now(), elapsed=start=>+(performance.now()-start).toFixed(3);
const file=process.argv[2], raw=file.endsWith('.gz')?gunzipSync(readFileSync(file)):readFileSync(file);
const sha=s=>createHash('sha256').update(s).digest('hex');
const {placement,paving}=JSON.parse(raw),scope=scopeOf(placement),{seed}=scope;
assert.equal(scope.site,'civ:surface-v1:27193:-2:-6');
assert.equal(scope.generator,'mythwrought-world-ascension-v120');
assert(match(placement,paving,scope));
const a=open(placement,scope).stage,b=open(paving,scope).stage;
assert.equal(a.plots.length,1);
assert.equal(a.plots[0].canonicalId,'r3:watchtower:desert:large:2');
assert.equal(a.plots[0].sourceVersion,'d18a926a85bb496fcfe568f9ca408632e9ce78cd2a9064354d0da35580d0b2b4');
assert.deepEqual(a.staged,b.before);
const options={includePack3:true,includeConstructionFence:true}, groups=keys(seed,options);
const image=storage=>read(storage,seed,options);
const inventory=obj=>Object.fromEntries(Object.entries(obj).map(([k,list])=>[k,list.map(s=>s===null?null:{bytes:Buffer.byteLength(s),sha256:sha(s)})]));
const check=record=>({sha256:sha(record),version:JSON.parse(record).version,pack3:roof(record),fence:fenced(record)});
const result={scope,plot:a.plots[0],purpose:'Native placement-owner regression in disposable storage only',node:process.version,
  pairSha256:sha(raw),placement:check(placement),paving:check(paving),pavers:b.road.length,shared:JSON.parse(JSON.parse(paving).raw).sharedBanks,
  placementBefore:inventory(a.before),placementAfter:inventory(a.staged),pavingTarget:inventory(b.staged),
  sameHandoffEverySlot:true,sameHandoffJsonOrder:JSON.stringify(a.staged)===JSON.stringify(b.before)};
const config=(storage,valid=()=>true)=>({scope,storage,isolated:false,verifyWriteAuthority:i=>valid()&&i.seed===seed&&i.site===scope.site&&i.generator===scope.generator&&i.isolated===false});
const placed=draft(seed,a.before);
assert.deepEqual(image(placed),a.before);
const t1=performance.now();
await withOwner(config(placed),async owner=>{
  assert.equal((await owner.prepare(placement,{pavingRecord:paving})).state,'prior');
  result.placement.ownerCurrent=owner.isCurrent();
  assert.equal((await owner.apply(port=>{
    result.placement.writerCurrent=port.isCurrent?.()??null;
    assert.equal(write(port,a),true);
  })).state,'staged');
});
const handed=image(placed);
assert.deepEqual(handed,a.staged);
assert.deepEqual(handed,b.before);
result.placement.ms=elapsed(t1);
result.placement.readbackEverySlot=true;
const paved=draft(seed,handed);
const t2=performance.now();
await withOwner(config(paved),async owner=>{
  assert.equal((await owner.prepare(paving)).state,'prior');
  result.paving.ownerCurrent=owner.isCurrent();
  try{
    const done=await owner.apply(port=>{
      result.paving.writerCurrent=port.isCurrent?.()??null;
      pave(port,scope,paving);
    });
    assert.equal(done.state,'staged');
    assert.deepEqual(image(paved),b.staged);
    result.paving.state=done.state;
    result.paving.readbackEverySlot=true;
    result.paving.jsonOrderSame=JSON.stringify(image(paved))===JSON.stringify(b.staged);
  }catch(error){
    assert.equal(error.message,'The fenced village paving could not be applied');
    assert.deepEqual(image(paved),b.before);
    result.paving.refused=error.message;
    result.paving.noPartialWrites=true;
  }
});
result.paving.ms=elapsed(t2);
if(result.paving.state==='staged'){
  result.negatives={};
  for(const fault of ['lease','witness','fence','pack3','outOfOrder']){
    const disk=draft(seed,handed);
    let valid=true;
    await withOwner(config(disk,()=>valid),async owner=>{
      assert.equal((await owner.prepare(paving)).state,'prior');
      let expected;
      await assert.rejects(owner.apply(port=>{
        if(fault==='lease')valid=false;
        if(fault==='witness')disk.setItem(villagePlacementWitnessKey(seed),'foreign');
        if(fault==='fence')disk.setItem(groups.constructionFence[0],'foreign');
        if(fault==='pack3')disk.removeItem(groups.pack3[0]);
        expected=image(disk);
        if(fault==='outOfOrder')port.setItem(groups.base[0],b.staged.base[0]);
        pave(port,scope,paving);
      }),e=>{
        result.negatives[fault]=e.message;
        return fault==='outOfOrder'?/outside the exact staged prefix/.test(e.message):/fenced village paving could not be applied/.test(e.message);
      });
      assert.deepEqual(image(disk),expected);
    });
  }
}
result.totalMs=elapsed(started);
console.log(JSON.stringify(result,null,2));
