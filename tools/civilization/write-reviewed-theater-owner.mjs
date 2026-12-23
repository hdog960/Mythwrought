/** Sole publisher intake for a complete stock theater packet. Current readiness is rechecked,
 * previous real site receipts are never rewritten, and incompatible runtime changes refuse. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {openTheaterUnsignedOwnerPacket} from './theater-unsigned-owner-packet.mjs';
import {openProductionQualificationReceipt,assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
import {bindPendingWriterSources} from './prestige-qualification-flow.mjs';
import {checkCapturedAppendChain} from './prestige-site-handback.mjs';
import {openOriginalServiceProduction,writeQualifiedOriginalServiceProduction} from './write-original-service-production.mjs';
const [builder,folder,reviewPin,ticketPin,output,mode,...extra]=process.argv.slice(2);
const digest=/^[a-f0-9]{64}$/;assert(builder&&folder&&digest.test(reviewPin)&&digest.test(ticketPin)&&output&&!extra.length&&[undefined,'--preflight'].includes(mode),'BUILDER REVIEW_DIR REVIEW_SHA256 TICKET_SHA256 NEW_OUTPUT [--preflight]');
const root=process.cwd(),sha=b=>createHash('sha256').update(b).digest('hex'),raw=async(p,pin)=>{const b=await readFile(p);assert.equal(sha(b),pin,p);return b;},artifact=p=>raw(join(folder,'artifacts',p),p);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const head=git('rev-parse','HEAD');assert.equal(git('diff','HEAD','--name-only','--','src','assets','tests/helpers','tools/civilization','nonblock-stage-assets.json'),'','Uncommitted runtime or verifier change');
const review=JSON.parse(await raw(join(folder,'review.json'),reviewPin));
await openTheaterUnsignedOwnerPacket(folder,review,ticketPin);
const entry=JSON.parse(await raw(join(folder,'entry.unsigned.json'),review.entrySha256));
assert(/^r[1-3]:theater:/.test(entry.canonicalId)&&entry.role==='passive-public-access');
const basis=JSON.parse(await artifact(review.prefabArtifactSha256));for(const [path,pin] of basis.closure)await raw(path,pin);
const open=async(file,pin,scope,claims)=>openProductionQualificationReceipt({bytes:await raw(join(folder,file),pin),expectedSha256:pin,readArtifact:artifact,verifyAssertion:({receipt,check,reference,bytes})=>receipt.sha256===pin&&JSON.stringify(receipt.scope)===JSON.stringify(scope)&&reference.assertion===check&&reference.artifactSha256===claims(check)&&sha(bytes)===claims(check)});
const prefab=await open('prefab.unsigned.json',review.prefabReceiptSha256,undefined,()=>review.prefabArtifactSha256);
const sites=await Promise.all(review.siteEvidence.map(async(e,i)=>{const report=JSON.parse(await artifact(e.report));assert.equal(report.manifestPin,review.frozenBuild.seal);assert(report.ok&&report.originClosed==='ECONNREFUSED'&&report.settingsSave==='World edits verified and saved');assert.deepEqual(report.errors,[]);return open('site'+(i+1)+'.unsigned.json',review.siteReceiptSha256[i],e.scope,k=>({bearing:e.pair,road:e.pair,gameplay:e.report,settingsSave:e.report,offlineRecovery:e.cold})[k]);}));
assert.equal(assessOriginalProductionIntake({entry,prefab,sites,expectedScopes:review.expectedScopes}).state,'ready-for-owner-write');
const binding=await bindPendingWriterSources({root,builder,entries:[entry]});const {builderHead,builderTree,approvalsSha256}=binding;
const from={commit:review.frozenBuild.commit,seal:review.frozenBuild.seal,approvals:review.frozenBuild.approvals}, to={commit:head,seal:sha(await readFile('nonblock-stage-assets.json')),approvals:approvalsSha256};
if(from.seal===to.seal){assert.equal(from.approvals,to.approvals);git('merge-base','--is-ancestor',from.commit,to.commit);}
else for(const site of sites)checkCapturedAppendChain(from,to,prefab.subject,site.scope);
const ports=await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',binding);assert(!ports.packet.admissions.some(r=>r.canonicalId===entry.canonicalId||r.sourceVersion===entry.sourceVersion));
assert.equal(git('rev-parse','HEAD'),head);
if(mode){console.log(JSON.stringify({state:'ready-for-owner-write',canonicalId:entry.canonicalId,from,to,approvedBefore:ports.packet.admissions.length,authority:false,writerInvoked:false}));process.exit(0);}
const result=await writeQualifiedOriginalServiceProduction({...ports,output:resolve(output),builderHead,builderTree,expectedApprovalSha256:approvalsSha256,pendingBuilder:builder,root,reviewedEntries:[{entry,prefab,sites,expectedScopes:review.expectedScopes}]});
assert.equal(result.newlyAdmitted,1);assert.equal(result.qualifiedVersions,ports.packet.admissions.length+1);console.log(JSON.stringify({...result,canonicalId:entry.canonicalId,from,to}));
