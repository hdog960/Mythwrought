// Local read-only verification. Pass an isolated checkout with the supplied patch applied.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const game=resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=f=>readFileSync(f);
const json=f=>JSON.parse(read(f));
const sha=b=>createHash('sha256').update(b).digest('hex');
const run=(tool,...args)=>execFileSync(process.execPath,['runners/'+tool+'.mjs',...args],{maxBuffer:1<<24});
const batch=json('batch.json');
assert.equal(execFileSync('git',['-C',game,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),batch.development);
for(const line of read('SHA256SUMS').toString().trimEnd().split('\n')){
  const [h,path]=line.split('  ');assert.equal(sha(read(path)),h,path);
}
for (const file of batch.patchFiles) assert.equal(sha(read(resolve(game,file.path))),file.sha256,file.path);
console.log(run('check-batch').toString().trimEnd());
console.log(run('check-stages',game).toString().trimEnd());
for(const site of batch.rows.filter(r=>r.receipt)){
  const dir='sites/'+site.key+'/';
  for(const [reader,args,expected] of [
    ['inv1163-verify',[dir,dir+'private-manifest.json',game],'local-verification.json'],
    ['inv1163-receipt',[game,dir],'receipt.json']]){
    const result=run(reader,...args);
    assert(result.equals(read(dir+expected)),site.key+' changed '+expected);
  }
  console.log('Verified exact installed companions, historical dependencies, owner geometry and workday for '+site.building);
}
