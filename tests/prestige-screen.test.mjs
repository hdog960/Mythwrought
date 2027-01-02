import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {expandJob,checkCamera,inspectStock,prepareBatch} from '../tools/civilization/prestige.mjs';
import {allowsNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';
import {perimeterGaps,screenSource,sourceIdentity} from '../tools/civilization/prestige-source-check.mjs';
import {digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {openBatchStages} from '../tools/civilization/prestige-batch-dry-run.mjs';

function scratch(t){
  const dir=mkdtempSync(join(tmpdir(),'prestige-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('local Alpha census is disjoint, pinned and consistent with the sealed shell',()=>{
  const {summary,remaining,current,checkCurrent}=inspectStock({full:true});
  assert.equal(summary.catalogEntries+remaining.length,summary.target);
  assert.equal(summary.target,1515);
  assert.equal(summary.unresolvedVersions,0);
  for(const {id:canonicalId,sourceVersion,frozenVersion,requiresSuccessor} of remaining){
    assert(allowsNewAlphaBuilding({canonicalId,sourceVersion}));
    assert.equal(requiresSuccessor,!allowsNewAlphaBuilding({canonicalId,sourceVersion:frozenVersion}));
  }
  assert.equal(new Set(remaining.map(r=>r.id)).size,remaining.length);
  assert(remaining.every(r=>!current.has(r.id)));
  assert.equal(summary.assetCount,summary.shell.assets);
  assert.equal(Object.values(summary.byType).reduce((a,b)=>a+b,0),remaining.length);
  checkCurrent();
});

test('perimeter screen distinguishes a wall gap, a solid seat, an opening and unknown geometry',()=>{
  const modules=[{role:'floor',cells:[[0,0,0,0.5],[1,0,0,1],[2,0,0,0.5],[3,0,0,0.5]]},
    {role:'wall',cells:[[0,1,0,1],[1,1,0,1],[3,1,0,'?']]}];
  const faces=row=>{
    if(row[3]==='?')throw Error('unresolved');
    const boxes=[[0,0,0,1,row[3],1]];
    return {visibleBoxes:boxes,collisionBoxes:boxes};
  };
  const result=perimeterGaps(modules,faces);
  assert.deepEqual(result,{checked:3,closed:1,gaps:[{at:[0,0,0],height:0.5,floor:0.5,wall:1}],unknown:[[3,0,0]]});
  assert.throws(()=>perimeterGaps([...modules,modules[0]],faces),/Ambiguous/);
  assert.throws(()=>screenSource({id:'x'},'0'.repeat(64)),/version mismatch/);
});

test('a camera is only a nomination, checks half steps, occupied columns, coverage and file identity',()=>{
  const opts={plot:{canonicalId:'subject'},scope:{site:'village'},manifestSha256:'a',pairSha256:'b',nativeSha256:'c'};
  const camera={...opts,nativeReportSha256:'c',owners:['12,8'],uncovered:[],views:[{seat:[1,8.5,3]}]};
  const read=(extra={})=>checkCamera({...camera,...extra},opts,{occupied:x=>x===10});
  assert.deepEqual(read(),{state:'metadata-only',seats:1,visualCredit:false});
  assert.throws(()=>read({strictSupplement:[{seat:[1,8.1,3]}]}),/off-grid/);
  assert.throws(()=>read({weatherRoofOptic:{seat:[10,8,3]}}),/overlaps/);
  assert.throws(()=>read({uncovered:['12,8']}),/uncovered/);
  assert.throws(()=>read({nativeReportSha256:'old'}),/evidence/);
});

test('a directory job binds exact files, separates source bytes from frozen version and honors the final owner check',async t=>{
  const dir=scratch(t),subject={id:'test'},text=JSON.stringify(subject,null,2)+'\n',version=digest(JSON.stringify(subject));
  for(const f of ['pair','native','contract','claims','pairs'])writeFileSync(join(dir,f),'{}');
  writeFileSync(join(dir,'source'),text);
  const job={queueRevision:42,claims:'claims',pairs:'pairs',groups:[{key:'shop',source:'source',sourceVersion:version,
    contract:'contract',sites:[[{pair:'pair',native:'native'}]]}]};
  const {request}=expandJob(job,dir,'game'),g=request.groups[0];
  assert.equal(g.sourceSha256,digest(text));
  assert.notEqual(g.sourceVersion,g.sourceSha256);
  assert.equal(g.sites[0].alternatives[0].nativeSha256,digest('{}'));
  assert.throws(()=>expandJob({...job,archiveSha256:'bad'},dir,'game'),/Wrong input pin/);
  const stock={current:new Map([[subject.id,version]]),summary:{manifestSha256:'game'},checkCurrent(){}};
  const inputs={stamp:request.owners,checkCurrent(){}};
  const result=await prepareBatch(request,inputs,stock);
  assert.equal(result.groups[0].reason,'already-admitted');
  assert.equal(result.authority,false);
  assert.equal(result.reserved,false);
  await assert.rejects(prepareBatch({...request,manifestSha256:'other'},inputs,stock),/Different installed stage/);
  await assert.rejects(prepareBatch({...request,owners:{}},inputs,stock),/ownership revision/);
  await assert.rejects(prepareBatch(request,{...inputs,checkCurrent(){throw Error('moved');}},stock),/moved/);
  writeFileSync(join(dir,'source'),JSON.stringify(subject));
  await assert.rejects(prepareBatch(request,inputs,stock),/wrong SHA-256/);
});

test('one shared compressed report handles many originals, defers duplicates, refuses missing pins and detects drift',async t=>{
  const dir=scratch(t),folder=join(dir,'assets/civilization/ordinary-desert-production');
  mkdirSync(folder,{recursive:true});
  const ledger=join(folder,'production-approvals.json.gz');
  writeFileSync(ledger,gzipSync(JSON.stringify({admissions:[]})));
  const row=id=>({canonicalId:id,sourceVersion:'a'.repeat(64),state:'native-compatible'});
  const b=gzipSync(JSON.stringify({evidenceScope:'Original Hearths source and runtime compatibility on bounded native support',
    results:['one','two','dup','dup'].map(row)}));
  writeFileSync(join(dir,'data'),b);
  const {stages,coverage,approvalsCurrent}=await openBatchStages({root:dir});
  const check=stages.cheap.find(s=>s.name==='intrinsic-evidence');
  const run=(id,sha256=digest(b))=>check.run({...row(id),intrinsic:{report:'data',sha256}});
  const [one,two,dup,absent]=await Promise.all(['one','two','dup','absent'].map(id=>run(id)));
  assert.equal(one.verdict,'pass');assert.equal(two.verdict,'pass');
  assert.equal(dup.reason,'duplicate-intrinsic-record');
  assert.equal(absent.reason,'needs-intrinsic-run');
  assert.deepEqual(coverage(),{uniqueReports:1,candidates:4});
  assert.equal((await run('one','0'.repeat(64))).reason,'unpinned-intrinsic-report');
  assert(await approvalsCurrent());
  writeFileSync(ledger,'drift');
  assert.equal(await approvalsCurrent(),false);
});

test('compiled records verify the producer signature and the full payload separately',()=>{
  const bp={id:'fixture',cells:[[0,2,3,'floor']],note:'exact'};
  const payloadSha256=digest(JSON.stringify(bp)),signature=digest(JSON.stringify(bp.cells));
  const sourceBlob='a'.repeat(40),version=digest(sourceBlob+'\n'+signature);
  const original={versionBasis:'compiled-cells-and-source',canonicalId:bp.id,version,signature,sourceBlob,payloadSha256};
  assert.deepEqual(sourceIdentity(bp,original),{id:bp.id,version,payloadSha256});
  assert.throws(()=>sourceIdentity({...bp,note:'wrong'},original),/exact payload pin/);
  assert.throws(()=>sourceIdentity({...bp,cells:[]},original),/signature/);
});
