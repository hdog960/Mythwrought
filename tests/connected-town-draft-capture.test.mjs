import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,existsSync,readFileSync,writeFileSync,unlinkSync,rmdirSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createConnectedTownDraftCapture} from '../tools/civilization/capture-connected-town-draft.mjs';

function synthetic(){
 return {scope:{site:'synthetic-site',seed:42,generator:'synthetic-generator'},beforeSha256:'a'.repeat(64),
  catalog:{effectiveApprovalsSha256:'b'.repeat(64)},proposal:{site:{classification:'town'},
  plots:[{entry:{canonicalId:'synthetic-building',sourceVersion:'c'.repeat(64)},
   candidate:{plan:{origin:[1,2,3],turns:0,foundation:[]},approaches:[[[1,2,4]]]}}],
  links:[[[1,2,4],[2,2,4]]]}};
}
test('off never evaluates a capture argument or opens output',()=>{
 const off=createConnectedTownDraftCapture(undefined,{write(){throw Error('unexpected write');}});
 assert.equal(off,undefined);
 assert.equal(off?.begin(()=>{throw Error('unexpected read');}),undefined);
});
test('one first synthetic proposal and matching measured stock refusal; create only, no partial output',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mw-connected-draft-'));
 const path=join(dir,'one.connected-draft.json'),refusal=path+'.refusal.json';
 try{
  let time=100;const errors=[];
  const capture=createConnectedTownDraftCapture(path,{now:()=>time,onError:e=>errors.push(e)});
  const first=capture.begin(synthetic);
  const second=capture.begin(()=>{throw Error('second proposal should not be captured');});
  const record=JSON.parse(readFileSync(path));
  assert.equal(record.kind,'connected-planned-draft');
  assert.equal(record.plots[0].sourceVersion,'c'.repeat(64));
  assert.equal(record.beforeSha256,'a'.repeat(64));
  assert.equal(record.plots[0].plan.origin.join(','),'1,2,3');
  capture.refuse(second,{state:'some-unrelated-refusal'});
  assert.equal(existsSync(refusal),false);
  time=125;
  capture.refuse(first,{state:'construction-layout-refused',sectionKey:'266,71,0'});
  const terminal=JSON.parse(readFileSync(refusal));
  assert.match(terminal.proposalSha256,/^[a-f0-9]{64}$/);
  assert.equal(terminal.verifyLayoutElapsedMs,25);
  assert.equal(terminal.sectionKey,'266,71,0');
  const duplicate=createConnectedTownDraftCapture(path,{onError:e=>errors.push(e)});
  assert.equal(duplicate.begin(synthetic),undefined);
  assert.equal(errors.length,1);
  assert.deepEqual(readdirSync(dir).sort(),['one.connected-draft.json','one.connected-draft.json.refusal.json']);
  assert.equal(JSON.parse(readFileSync(path)).scope.site,'synthetic-site');
 } finally{
  for(const known of [path,refusal])if(existsSync(known))unlinkSync(known);
  rmdirSync(dir);
 }
});
test('diagnostic failure and throwing reporter never enter native validation',()=>{
 const seen=[];
 const cap=createConnectedTownDraftCapture('unused',{write(){throw Error('blocked');},onError(e){seen.push(e.message);throw Error('reporter');}});
 assert.equal(cap.begin(synthetic),undefined);
 assert.deepEqual(seen,['blocked']);
 assert.equal(cap.refuse(undefined,{state:'unchanged-stock-refusal'}),undefined);
});
