import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {openProductionQualificationReceipt,assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
import {bindPendingWriterSources} from './prestige-qualification-flow.mjs';
import {openOriginalServiceProduction,writeQualifiedOriginalServiceProduction} from './write-original-service-production.mjs';
import {detachedOutput} from './passive-catalog-handoff.mjs';
const [mode,inputs,inputsPin,draft,builder,approvalPath,approvalPin,output,...unused]=process.argv.slice(2);
assert(['--dry','--owner-write'].includes(mode)&&output&&!unused.length,
 '--dry|--owner-write INPUT_DIR INPUT_SHA UNSIGNED_DRAFT BUILDER OWNER_REVIEW OWNER_REVIEW_SHA NEW_EXPORT');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=async (file,pin)=>{assert.match(pin,/^[a-f0-9]{64}$/);const bytes=await readFile(file);assert.equal(sha(bytes),pin,file);return bytes;};
const approval=JSON.parse(await read(approvalPath,approvalPin));
const index=JSON.parse(await read(join(inputs,'inputs.json'),inputsPin));
assert.equal(approval.schema,'mythwrought.owner-reviewed-passive-prestige-v1');
assert.deepEqual([approval.inputsSha256,approval.approvalsSha256],[inputsPin,index.approvalsSha256]);
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const seal=sha(await readFile('nonblock-stage-assets.json'));
assert.deepEqual([approval.commit,approval.manifestSha256],[head,seal]);
assert(typeof approval.owner==='string'&&approval.owner.trim().length);
assert(Array.isArray(approval.sites)&&approval.sites.length===2);
const entry=JSON.parse(await read(join(draft,'entry.unsigned.json'),approval.entrySha256));
assert.equal(entry.role,'passive-public-access');
const proofFiles=new Map(Object.entries(index.references).map(([file,pin])=>[pin,file]));
const readArtifact=async pin=>read(join(inputs,proofFiles.get(pin)),pin);
async function open(name,pin,expectedArtifacts){
 const bytes=await read(join(draft,name+'.unsigned.json'),pin);
 return openProductionQualificationReceipt({bytes,expectedSha256:pin,readArtifact,
  verifyAssertion:({check,reference,bytes})=>expectedArtifacts[check]===reference.artifactSha256&&sha(bytes)===reference.artifactSha256});
}
const prefab=await open('prefab',approval.prefabSha256,approval.prefabArtifacts);
const sites=await Promise.all(approval.sites.map((site,i)=>open('site'+(i+1),site.receiptSha256,site.artifacts)));
const expectedScopes=approval.sites.map(s=>s.expectedScope);
assert(expectedScopes.every(s=>s.runtimeDependenciesSha256===seal),'Different test build needs stock compatibility review');
const reviewedEntries=[{entry,prefab,sites,expectedScopes}];
const result=assessOriginalProductionIntake(reviewedEntries[0]);
assert.equal(result.state,'ready-for-owner-write',JSON.stringify(result));
const pending=await bindPendingWriterSources({root:process.cwd(),builder,entries:[entry]});
assert.equal(pending.approvalsSha256,index.approvalsSha256);
const {builderHead,builderTree}=pending;
const ports=await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',{builderHead,builderTree});
const target=detachedOutput(process.cwd(),output);
assert(await stat(target).then(()=>false,e=>e.code==='ENOENT'));
if(mode==='--dry'){
 console.log(JSON.stringify({assessment:result,writerInvoked:false,priorCount:ports.packet.admissions.length}));
}else{
 const done=await writeQualifiedOriginalServiceProduction({...ports,root:process.cwd(),pendingBuilder:builder,
  output:target,builderHead,builderTree,expectedApprovalSha256:index.approvalsSha256,reviewedEntries});
 console.log(JSON.stringify(done));
}
