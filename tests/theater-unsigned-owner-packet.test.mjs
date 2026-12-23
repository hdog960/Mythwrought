import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTheaterUnsignedOwnerPacket} from '../tools/civilization/theater-unsigned-owner-packet.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('complete exact unsigned packet links receipt, real-byte artifacts and distinct slots; rejects mismatched pins',async()=>{
 // Synthetic byte fixture only; no runtime/world/admission evidence or writer.
 const dir=await mkdtemp(join(tmpdir(),'theater-unsigned-packet-'));await mkdir(join(dir,'artifacts'));
 const store=async(o,file)=>{const b=Buffer.from(JSON.stringify(o)),h=sha(b);await writeFile(file?join(dir,file):join(dir,'artifacts',h),b);return h;};
 const subject={canonicalId:'fixture',sourceVersion:await store({source:'fixture'}),role:'passive-public-access',placementContractSha256:'c'.repeat(64),prefabDependenciesSha256:'d'.repeat(64)},ticket='a'.repeat(64),seal='e'.repeat(64);
 const siteEvidence=[],siteReceiptSha256=[],expectedScopes=[];
 for(let i=0;i<2;i++){
 const scope={site:'fixture-'+i,seed:i,generator:'fixture',runtimeDependenciesSha256:seal},pair=await store({pair:i}),summary=await store({summary:i}),request=await store({request:i}),report=await store({report:i}),cold=await store({cold:i});
 const visuals=Object.fromEntries(await Promise.all(['front','inside','returned'].map(async k=>[k,await store({visual:k,i})])));
 const capturedDeposit=await store({ticketSha256:ticket,slotIndex:i,authority:false,ordinarySha256:pair,summarySha256:summary,requestSha256:request,scope:{site:scope.site,seed:i,generator:scope.generator}});
 const capturedObservation=await store({ticketSha256:ticket,slotIndex:i,authority:false,reportSha256:report});
 const evidence=Object.fromEntries(Object.entries({bearing:pair,road:pair,gameplay:report,settingsSave:report,offlineRecovery:cold}).map(([assertion,artifactSha256])=>[assertion,{assertion,artifactSha256}]));
 siteReceiptSha256.push(await store({subject,scope,evidence},'site'+(i+1)+'.unsigned.json'));expectedScopes.push(scope);siteEvidence.push({scope,pair,summary,request,report,cold,visuals,capturedDeposit,capturedObservation});
 }
 const prefabArtifactSha256=await store({subject,source:{payloadSha256:subject.sourceVersion},exportedVisuals:{views:6,sha256:await store(siteEvidence.map(e=>e.visuals))},rendererScope:{seal,reports:siteEvidence.map(e=>e.report)}});
 const prefabReceiptSha256=await store({subject,evidence:{structure:{assertion:'structure',artifactSha256:prefabArtifactSha256}}},'prefab.unsigned.json');
 const entrySha256=await store(subject,'entry.unsigned.json');
 const packet={schema:'mythwrought.ordinary-theater-unsigned-owner-packet.v1',state:'ready-for-independent-owner-review',ticketSha256:ticket,authority:false,writerInvoked:false,frozenBuild:{commit:'1'.repeat(40),seal,approvals:'2'.repeat(64)},entrySha256,prefabArtifactSha256,prefabReceiptSha256,expectedScopes,siteReceiptSha256,siteEvidence};
 assert.equal((await openTheaterUnsignedOwnerPacket(dir,packet,ticket)).authority,false);
 await assert.rejects(openTheaterUnsignedOwnerPacket(dir,{...packet,entrySha256:'0'.repeat(64)},ticket));
 await assert.rejects(openTheaterUnsignedOwnerPacket(dir,{...packet,siteEvidence:[siteEvidence[0]]},ticket));
 await assert.rejects(openTheaterUnsignedOwnerPacket(dir,{...packet,siteEvidence:[siteEvidence[0],{...siteEvidence[1],capturedObservation:siteEvidence[0].capturedObservation}]},ticket));
 await assert.rejects(openTheaterUnsignedOwnerPacket(dir,{...packet,frozenBuild:{...packet.frozenBuild,seal:'0'.repeat(64)}},ticket));
});
