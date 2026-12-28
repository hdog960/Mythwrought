import fs from'node:fs';import path from'node:path';import{pathToFileURL}from'node:url';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{filterRetainedShopRankedCandidates}from'./prestige-shop-route-residency-advisory.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),read=({path,sha256})=>{const bytes=fs.readFileSync(path);assert.equal(sha(bytes),sha256,'Exact advisory input changed: '+path);return JSON.parse(bytes);};
export async function runRetainedShopRankedAdvisory(spec){
 const source=read(spec.source),native=read(spec.priorNative),pair=read(spec.priorPair),ranked=read(spec.ranked),queue=read(spec.queue),claims=read(spec.claims),owners=read(spec.owners);
 assert.equal(spec.source.sha256,spec.sourceVersion);assert.equal(queue.revision,spec.revision);assert.equal(claims.queueRevision,spec.revision);assert.equal(owners.queueRevision,spec.revision);assert.equal(owners.snapshotSha256,spec.claims.sha256);
 assert.equal(queue.registry.commit,claims.registry.commit);assert.equal(queue.registry.commit,spec.head);
 const r=ranked.results[0];assert.deepEqual([r.ownerObservation.queueRevision,r.ownerObservation.snapshotSha256,r.ownerObservation.archiveSha256],[spec.revision,spec.claims.sha256,spec.owners.sha256]);
 const qrow=queue.rows.find(x=>x.id===source.id&&x.version===spec.sourceVersion);assert(qrow?.verifiedReady&&qrow.jobReadyEvidence.nativePairSha256===spec.priorPair.sha256,'Exact current retained job and native pair required');
 const accepted=await filterRetainedShopRankedCandidates({ranked,blueprint:source,sourceVersion:spec.sourceVersion,priorNative:native,pair});assert.equal(accepted.grantsPlacementAuthority,false);
 for(const key of ['queue','claims','owners'])read(spec[key]);
 return {...accepted,head:spec.head,revision:spec.revision,inputs:Object.fromEntries(['source','priorNative','priorPair','ranked','queue','claims','owners'].map(k=>[k,spec[k].sha256])),canonicalMutation:false};
}
const [specPath,expected,output]=process.argv.slice(2);
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){assert(specPath&&expected&&output,'Expected exact SPEC SHA OUTPUT');const bytes=fs.readFileSync(specPath);assert.equal(sha(bytes),expected);const result=await runRetainedShopRankedAdvisory(JSON.parse(bytes));fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({reviewed:result.reviewed,eligible:result.eligible.length,excluded:result.excluded.length,authority:false}));}

