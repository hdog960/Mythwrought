import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readTrackedPoolReceipt,readTrackedPoolReceipts,trackedReceiptPair} from '../tools/civilization/read-tracked-pool-receipt.mjs';
import {projectTrackedPool,projectVerifiedPool} from '../tools/civilization/verified-pool-projection.mjs';

test('committed pool reads use exact in-tree blobs, verified companions and the unchanged projection',t=>{
  const original=process.cwd(),scratch=mkdtempSync(join(tmpdir(),'tracked-pool-'));
  t.after(()=>{process.chdir(original);rmSync(scratch,{recursive:true,force:true});});
  process.chdir(scratch);
  const git=(...args)=>execFileSync('git',['-c','core.autocrlf=false',...args],{encoding:'utf8'}).trim();
  git('init','-q');
  const base='docs/developer-checkpoints/evidence/',path=name=>base+name+'/receipt.json';
  const sha=b=>createHash('sha256').update(b).digest('hex'),report=Buffer.from([0,10,255,13,10]);
  const r={id:'source',version:sha('source'),verifiedFunctional:true,admitted:false,ordinarySitesVerified:1,
    reportSha256:sha(report),nativePairSha256:sha('pair'),manifestSha256:sha('manifest')};
  for(const name of ['ok','missing','wrong','link','broken','duet','other']){
    const dir=base+name+'/';
    mkdirSync(dir,{recursive:true});
    const receipt=['duet','other'].includes(name)?{schema:'mythwrought.duet.job-ready-handoff.v1',
      evidence:{report:sha(report),manifest:sha('manifest'),native:sha('native')}}:r;
    writeFileSync(path(name),name==='broken'?'{':JSON.stringify(receipt));
    writeFileSync(dir+'report.json',name==='wrong'?'different':report);
    if(name!=='missing')writeFileSync(dir+'pair.json',name==='other'?'other':'pair');
    writeFileSync(dir+'nonblock-stage-assets.json','manifest');
    writeFileSync(dir+'native.json','native');
  }
  git('add','docs');
  git('update-index','--cacheinfo','120000',git('hash-object',base+'link/report.json'),base+'link/report.json');
  const head=git('write-tree');
  writeFileSync(base+'missing/pair.json','pair');
  writeFileSync(base+'ok/report.json','dirty');
  const bad=['missing','wrong','link','broken'].map(path).concat([
    'outside.json',base+'../ok/receipt.json',base+'ok/./receipt.json',base+'ok//receipt.json',
    base+'ok\\receipt.json',base+'o?/receipt.json',base+'ok/receipt.json\0']);
  const found=readTrackedPoolReceipts(head,[path('ok'),path('duet'),path('other'),...bad]);
  assert.deepEqual(found.get(path('ok')),r);
  for(const name of bad)assert.equal(found.has(name),false,name);
  for(const name of ['duet','other'])assert.equal(found.get(path(name))[trackedReceiptPair],sha(name==='other'?'other':'pair'));
  assert.equal(readTrackedPoolReceipt(head,path('missing')),null);
  assert.equal(readTrackedPoolReceipts('HEAD',[path('ok')]).size,0);
  const c={id:r.id,version:r.version,stage:'job-ready',verifiedReady:true,eligibility:'job-verified',
    evidence:{sourceSeal:r.version,receiptPath:path('ok'),jobReportSha256:r.reportSha256,
      nativePairSha256:r.nativePairSha256,manifestSha256:r.manifestSha256}};
  const q={registry:{commit:head,approvedCount:0,alphaTarget:1},rows:[c],
    eligibilityPool:{workingJobCandidates:[c],workerFreeCandidates:[]}};
  const p=projectTrackedPool(q,[],head);
  assert.equal(p.count,1);
  assert.deepEqual(p,projectVerifiedPool(q,[],()=>r));
  assert.throws(()=>projectTrackedPool(q,[],'0'.repeat(40)),/commit mismatch/);
  c.evidence.receiptPath=path('wrong');
  assert.equal(projectTrackedPool(q,[],head).excluded.length,1);
});
