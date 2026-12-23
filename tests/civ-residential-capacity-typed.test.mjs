import {test}from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{reviewedResidentialCapacity}from'../tools/civilization/reviewed-residential-capacity.mjs';import{openOrdinaryDesertProduction}from'../src/civilization/ordinary-desert-production.mjs';
const p=new URL('../docs/developer-checkpoints/evidence/2026-12-22/desert013-catalog/',import.meta.url),j=f=>JSON.parse(fs.readFileSync(new URL(f,p))),entry=j('entry.unsigned.json'),prefab=j('prefab.unsigned.json'),sites=['Ochrehollow','Survey1'].map(n=>j(n+'.site.unsigned.json')),reader=h=>fs.readFileSync(new URL('artifacts/'+h,p));
test('exact two-site residence evidence derives two actual bed slots, refuses a foreign witness',async()=>{
 assert.equal(await reviewedResidentialCapacity({entry,prefab,sites,readArtifact:reader}),2);
 await assert.rejects(()=>reviewedResidentialCapacity({entry,prefab,sites:[sites[0]],readArtifact:reader}),/two exact site/);
 await assert.rejects(()=>reviewedResidentialCapacity({entry,prefab,sites,readArtifact:()=>Buffer.from('different')}));
});
test('ordinary production reader exposes both independently proved beds',async()=>{
 const base=new URL('../assets/civilization/',import.meta.url),prod=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async u=>new Response(fs.readFileSync(new URL(new URL(u).pathname.slice(1),base)))});assert.equal(prod.residentCapacity(prod.catalog.get(entry.canonicalId)),2);
});
