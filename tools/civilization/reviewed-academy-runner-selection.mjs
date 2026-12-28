import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=v=>sha(JSON.stringify(v));
export const reviewedAcademyRunnerPolicy=Object.freeze({
 archive:'docs/developer-checkpoints/evidence/2026-12-28/temperate-academy-small01-660',
 subject:'r4:arcane-academy:temperate:small:01',
 sourceVersion:'625e5a8beb0b9991e53330a5ec06c85788532bbce04756d0d1145c2beff6aee5',
 basis:'3ad7e3366bb09826cd0095ab722a7b345934536a84ac21900f006ea295f84765',
 report:'b744abdb67f799bbe27d005cfb1348ac7bb146f3a13934776aa8bc122ca186a7',
 runner:'ba74a357b234a1548e5f2615e085055069f21d6b7a07725a2186f28f65acb20b',
 targets:Object.freeze([Object.freeze({id:'r4:arcane-academy:mountain:small:01',version:'8893a652a6500a7c7dbf746a82e74932c3e07e68a18db3d75ab09843a3de815e',contract:'198966861882b313bc6f74f4cdf2ae98d15cffff422b620fd9a959dc0ba95c06'})])
});
export function exactReviewedAcademyRunner({root,sourceBytes,contract,candidateRunner}){
 const policy=reviewedAcademyRunnerPolicy,source=JSON.parse(sourceBytes),target=policy.targets.find(t=>t.id===source.id&&t.version===sha(sourceBytes)&&t.contract===hash(contract));
 assert(target,'No reviewed academy runner compatibility for exact source/contract');
 assert.equal(source.type,'arcane-academy');assert(source.cells.every(c=>!c.worker&&!c.staff&&!c.operational&&!c.workingMechanics&&!c.job));
 const read=p=>fs.readFileSync(path.join(root,p)),artifact=pin=>{const b=read(path.join(policy.archive,'artifacts',pin));assert.equal(sha(b),pin,'Changed reviewed runner provenance artifact');return b};
 const approvals=JSON.parse(gunzipSync(read('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
 assert.equal(approvals.admissions.filter(a=>a.canonicalId===policy.subject&&a.sourceVersion===policy.sourceVersion).length,1,'Prior runner source is not singly officially admitted');
 const basis=JSON.parse(artifact(policy.basis)),f=basis.siteArtifacts[1];assert.equal(basis.subject.canonicalId,policy.subject);assert.equal(basis.subject.sourceVersion,policy.sourceVersion);assert.equal(basis.subject.role,'passive-public-access');assert.equal(f.report,policy.report);assert.equal(f.runner,policy.runner);
 const report=JSON.parse(artifact(policy.report));assert.equal(report.runnerSha256,policy.runner);assert.equal(report.verified,true);assert.equal(report.admitted,false);assert.equal(report.originClosed,'ECONNREFUSED');
 for(const phase of ['warm','cold']){const p=report[phase+'Passive'];assert(p&&p.site.site===report.scope.site);assert.deepEqual(p.citizens,[]);assert.equal(p.tradeAvailable,false);}
 const runner=artifact(policy.runner);if(candidateRunner!==undefined)assert.equal(sha(candidateRunner),policy.runner,'Wrong reviewed academy runner before browser');
 return {runner,runnerSha256:policy.runner,priorReportSha256:policy.report,target};
}
