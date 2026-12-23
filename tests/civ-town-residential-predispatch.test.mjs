import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const runner=fileURLToPath(new URL('../tools/civilization/prepare-town-residential.mjs',import.meta.url));
const cwd=fileURLToPath(new URL('../',import.meta.url));
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
function dispatch({request,builder,report,mode,badPin=false},t){
  const dir=mkdtempSync(join(tmpdir(),'prestige-dispatch-test-')),out=join(dir,'native-must-not-exist');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const result=spawnSync(process.execPath,[runner,request,badPin?'0'.repeat(64):sha(request),
    out,builder,report,sha(report),...(mode?[mode]:[])],{cwd,encoding:'utf8',timeout:15_000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.equal(existsSync(out),false);
  const receipt=JSON.parse(result.stdout);
  assert.equal(receipt.authority,false);
  assert.equal(receipt.changesAssignmentClock,false);
  assert.equal(receipt.qualification,'not-run');
  return {receipt,exit:result.status};
}

test('default Town dispatcher refuses changed ranked request before opening native',t=>{
  const dir=mkdtempSync(join(tmpdir(),'prestige-dispatch-input-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const request=join(dir,'request.json'),report=join(dir,'report.json');
  writeFileSync(request,'{}');writeFileSync(report,'{}');
  const {receipt,exit}=dispatch({request,report,builder:dir,badPin:true},t);
  assert.equal(exit,1);assert.equal(receipt.reason,'missing-or-changed-ranked-request');
});

const {PRESTIGE_DISPATCH_BUILDER:builder,PRESTIGE_DISPATCH_REQUEST:request,PRESTIGE_DISPATCH_CURRENT:current,
  PRESTIGE_DISPATCH_STALE:stale}=process.env;
test('actual archived Town prospect: fresh exact stock evidence passes source-only', {skip:!(builder&&request&&current)},t=>{
  const {receipt,exit}=dispatch({builder,request,report:current,mode:'--dispatch-readiness'},t);
  assert.equal(exit,0);assert.equal(receipt.status,'dispatchable');
  assert.equal(receipt.protection.actualWorld,'unknown-use-stock-native-check');
  assert.ok(receipt.foundationContacts>0);
});

test('actual prior intrinsic report stops default run on dependency drift before native', {skip:!(builder&&request&&stale)},t=>{
  const {receipt,exit}=dispatch({builder,request,report:stale},t);
  assert.equal(exit,1);assert.equal(receipt.status,'blocked');
  assert.equal(receipt.reason,'stock-intrinsic-or-receiver-refused');
  assert.match(receipt.detail,/dependency-drift/);
});
