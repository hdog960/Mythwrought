import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {verifyPairedPrestigeEvidence} from '../tools/civilization/verify-paired-prestige.mjs';
const fixture=new URL('../docs/developer-checkpoints/evidence/2026-12-18/frostmug-hearth-catalog/',import.meta.url);
const m=JSON.parse(await readFile(new URL('paired-prestige-manifest.json',fixture)));
const review=JSON.parse(await readFile(new URL('owner-review.json',fixture)));
const packed=JSON.parse(gunzipSync(await readFile(new URL('native-stage-pairs.json.gz',fixture))));
const byHash=new Map(Object.entries(review.artifactPins).map(([name,hash])=>[hash,name]));
byHash.set(m.sealSha256,'pending-browser-seal.json');
const bytes=hash=> {
 const name=byHash.get(hash);
 if (!name) return null;
 return Object.hasOwn(packed,name) ? Buffer.from(packed[name],'utf8') : readFile(new URL(name,fixture));
};
const verify=(manifest=m,readArtifact=bytes)=>verifyPairedPrestigeEvidence(manifest,{readArtifact});
const failure=(p,code)=>assert.rejects(p,e=>e.code===code);
const first=m.sites[0].artifactPins,second=m.sites[1].artifactPins;
const sha=x=>createHash('sha256').update(x).digest('hex');

test('both actual Frostmug sites pass via the extracted verifier; no admissions',async()=>{
 const v=await verify();
 assert.equal(v.state,'verified-artifacts-only');
 assert.equal(v.uniqueArtifacts,11);
 assert.deepEqual(v.sites.map(row=>[row.seed,row.pavers,row.routePositions]),[[38612,5,8],[27193,5,8]]);
 assert.ok(v.sites.every(x=>x.placementAuthority==='prestige'&&x.servicePath==='ordinary'));
 assert.equal('newlyAdmitted' in v,false);
});
test('swapped real browser cold reports across seeds are rejected despite valid artifact hashes',async()=>{
 const x=structuredClone(m);x.sites[0].artifactPins.browserCold=second.browserCold;
 await failure(verify(x),'report-scope');
});
test('swapped warm and cold on the same site cannot satisfy browser modes',async()=>{
 const x=structuredClone(m);
 [x.sites[0].artifactPins.browserWarm,x.sites[0].artifactPins.browserCold]=[first.browserCold,first.browserWarm];
 await failure(verify(x),'browser-pair');
});
test('swapped authentic native stage pair does not open at the other seed',async()=>{
 const x=structuredClone(m);x.sites[0].artifactPins.stagePair=second.stagePair;
 await failure(verify(x),'stage-chain');
});
test('missing cold pin',async()=>{
 const x=structuredClone(m);delete x.sites[1].artifactPins.browserCold;
 await failure(verify(x),'missing-pin');
});
test('missing cold bytes fails closed',async()=>await failure(verify(m,h=>h===first.browserCold?null:bytes(h)),'artifact-missing'));
test('wrong scope even with all original artifact hashes',async()=>{
 const x=structuredClone(m);x.sites[0].scope.generator='mythwrought-world-ascension-v55';
 await failure(verify(x),'report-scope');
});
test('ordinary scope cannot relabel Prestige evidence as natural draw',async()=>{
 const x=structuredClone(m);x.sites[0].scope.placementAuthority='ordinary';
 await failure(verify(x),'site-scope');
});
test('duplicated scope does not count as the second independent site',async()=>{
 const x=structuredClone(m);x.sites[1]=structuredClone(x.sites[0]);
 await failure(verify(x),'independent-sites');
});
test('tampered binary bytes with unchanged hash pin',async()=>{
 await failure(verify(m,async h=>h===first.nativeCold?Buffer.concat([await bytes(h),Buffer.from(' ')]):bytes(h)),
  'artifact-hash');
});
test('re-pinned but incomplete cold report fails assertions (even if provided digest matches bytes)',async()=>{
 const x=structuredClone(m), raw=JSON.parse(await bytes(first.browserCold));
 delete raw.checks.originClosed;
 const body=Buffer.from(JSON.stringify(raw));const h=sha(body);x.sites[0].artifactPins.browserCold=h;
 await failure(verify(x,key=>key===h?body:bytes(key)),'offline-recovery');
});
test('foreign site receipt hashes in otherwise valid browser report fail',async()=>{
 const x=structuredClone(m), raw=JSON.parse(await bytes(first.browserWarm));
 raw.checks.receipts=JSON.parse(await bytes(second.browserWarm)).checks.receipts;
 const body=Buffer.from(JSON.stringify(raw));const h=sha(body);x.sites[0].artifactPins.browserWarm=h;
 await failure(verify(x,key=>key===h?body:bytes(key)),'browser-receipts');
});
