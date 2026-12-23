import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {verifyReviewedVillageCivicClerk} from './tools/civilization/reviewed-village-civic-clerk.mjs';import {villageCivicHallSources} from './src/civilization/original-civic-hall.mjs';import {openOrdinaryDesertProduction} from './src/civilization/ordinary-desert-production.mjs';
const base='C:/Users/Hunter/AppData/Local/Temp',sha=b=>createHash('sha256').update(b).digest('hex'),map=new Map(),add=b=>{const p=sha(b);map.set(p,b);return p;},file=async p=>add(await readFile(p)),which=process.argv[2]??'Temperate';
const source=villageCivicHallSources.find(row=>row.biome===which.toLowerCase()),sourceBytes=gunzipSync(await readFile(base+'/'+which+'SmallCivic01-original-DOT.json.gz'));assert.equal(add(sourceBytes),source.sourceVersion);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async path=>new Response(await readFile('assets/civilization/'+new URL(path).pathname.slice(1)))});const entry={...stock.catalog.get(source.canonicalId),role:'municipal-clerk',classes:['village']};
const routeEvidenceSha256=await file(base+'/'+which+'SmallCivic01-current-clerk-readonly-cc24-DOT.json'),sites=[],artifacts=[];
for(let i=1;i<=2;i++){
 const out=base+'/SmallCivic-'+which+'-Site'+i+'-Installed-DOT',prefix=base+'/'+which+'SmallCivic01-VillageSite'+i+'-DOT',r=JSON.parse(await readFile(out+'/report.json')),rp=await file(out+'/report.json'),np=await file(prefix);
 assert.equal(await file(out+'/journal.json'),r.journalSha256);for(const n of ['front','council','journal'])assert.equal(await file(out+'/'+n+'.png'),r[n==='front'?'front':n+'Image']);
 artifacts.push({site:r.scope.site,pairSha256:await file(prefix+'.'+source.canonicalId.replaceAll(':','-')+'.institution.json'),routeEvidenceSha256,coldAuditSha256:await file(out+'/cold-audit.json')});
 const evidence=Object.fromEntries(['bearing','road','gameplay','settingsSave','offlineRecovery'].map((k,i)=>[k,{artifactSha256:i<2?np:rp}]));
 sites.push({scope:{...r.scope,classification:'village',biome:source.biome,origin:r.plot.origin,turns:r.plot.turns,placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:r.expected[0],pavingSha256:r.expected[1],runtimeDependenciesSha256:r.manifestPin},evidence});
}
const q={entry,prefab:{subject:{role:'municipal-clerk'},evidence:{authoredRole:{artifactSha256:source.sourceVersion}}},sites,artifacts,readArtifact:k=>map.get(k)};
const verified=await verifyReviewedVillageCivicClerk(q);await assert.rejects(()=>verifyReviewedVillageCivicClerk({...q,artifacts:artifacts.map((a,i)=>({...a,pairSha256:artifacts[1-i].pairSha256}))}));console.log(JSON.stringify({verified,artifacts,swappedRefused:true}));
