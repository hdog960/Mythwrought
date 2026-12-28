import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import{exactReviewedAcademyRunner,reviewedAcademyRunnerPolicy as policy}from'../tools/civilization/reviewed-academy-runner-selection.mjs';
const root=process.env.MW_REVIEWED_FIXTURE_ROOT ?? process.cwd();
test('exact actual source and approved prior runner, reject stale runner and altered source / contract',{skip:!root},()=>{
 const input=path.join(root,'docs/developer-checkpoints/evidence/2026-12-27/pixel-mountain-academy-small01-job-ready');
 const sourceBytes=fs.readFileSync(path.join(input,'source.json')),contract=JSON.parse(fs.readFileSync(path.join(input,'intake.json'))).contract;
 const result=exactReviewedAcademyRunner({root,sourceBytes,contract});assert.equal(result.runnerSha256,policy.runner);
 assert.equal(exactReviewedAcademyRunner({root,sourceBytes,contract,candidateRunner:result.runner}).runnerSha256,policy.runner);
 assert.throws(()=>exactReviewedAcademyRunner({root,sourceBytes,contract,candidateRunner:Buffer.from('old runner')}),/Wrong reviewed academy runner/);
 assert.throws(()=>exactReviewedAcademyRunner({root,sourceBytes:Buffer.concat([sourceBytes,Buffer.from('\n')]),contract}),/No reviewed/);
 assert.throws(()=>exactReviewedAcademyRunner({root,sourceBytes,contract:{...contract,changed:true}}),/No reviewed/);
});
