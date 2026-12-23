import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {assessOriginalProductionIntake,openProductionQualificationReceipt,openAlphaSingleSiteIntakePolicy}
 from '../tools/civilization/production-qualification-receipts.mjs';
import {writeOriginalServiceProduction,writeQualifiedOriginalServiceProduction} from '../tools/civilization/write-original-service-production.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const B=x=>Buffer.from(JSON.stringify(x));
const fixture=B({synthetic:'classification test only'}), artifactSha256=sha(fixture);

const siteScope={site:'civ:surface-v1:19:3:4',seed:19,generator:'mythwrought-world-ascension-v120',classification:'village',
 biome:'desert',origin:[1,2,3],turns:0,baselineSha256:sha('baseline'),runtimeDependenciesSha256:sha('runtime'),
 placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:sha('placement'),pavingSha256:sha('paving')};
const prefabCheck=['structure','collision','entrance','foundationContract','renderBudget','visual','authoredRole'];
const installedCheck=['bearing','road','gameplay','settingsSave','offlineRecovery'];
const assertion=names=>Object.fromEntries(names.map(name=>[name,{assertion:name,artifactSha256}]));
async function setup({category='house',scope=siteScope,full=true,sourceMarker='first',multiple=false}={}){
 const id='r1:'+category+':desert:small:005';
 const source=B({id,category,biome:'desert',synthetic:sourceMarker}),sourceVersion=sha(source);
 const entry={canonicalId:'r1:'+category+':desert:small:005',sourceVersion,classes:['village'],biome:'desert',
  role:'private residence',placement:{orientations:[0],entrances:Array.from({length:multiple?2:1},(_,i)=>({at:[1+i,1,0],road:true,facing:'north'}))},prefabDependenciesSha256:sha('prefab deps')};
 const subject={canonicalId:entry.canonicalId,sourceVersion,role:entry.role,placementContractSha256:sha(JSON.stringify(entry.placement)),
  prefabDependenciesSha256:entry.prefabDependenciesSha256};
 const open=async obj=>{
  const bytes=B({schema:'mythwrought.production-qualification-receipt.v1',...obj});
  return openProductionQualificationReceipt({bytes,expectedSha256:sha(bytes),readArtifact:()=>fixture,verifyAssertion:()=>true});
 };
 const prefab=await open({kind:'prefab',subject,evidence:assertion(prefabCheck)});
 const site=await open({kind:'site',subject,scope,evidence:assertion(full?installedCheck:installedCheck.slice(0,2))});
 const compatible={schema:'mythwrought.alpha-single-site-compatibility.v1',siteReceiptSha256:site.sha256,
  prefabReceiptSha256:prefab.sha256,flags:{ordinaryTerrain:true,standardFooting:true,standardAccess:true,
  noSpecialSupport:true,noNovelRole:true,productionFaithful:true,singleStandardEntrance:true,groundedRoadDoorInteriorBothWays:true,noNovelOrCustomDoorBehavior:true},
  capabilities:{work:'absent',commerce:'absent',crops:'absent',tickets:'absent',verticalAbi:'absent'},
  evidencePins:Object.fromEntries(['authoredRole',...installedCheck].map(check=>[check,artifactSha256]))};
 const policy={schema:'mythwrought.alpha-single-site-policy.v1',subject,category:category==='greenhouse'?'passive-public-access':'standard-small-home',siteScope:scope,
  prefabReceiptSha256:prefab.sha256,siteReceiptSha256:site.sha256,compatibilitySha256:sha(B(compatible))};
 const review=(overrides={})=>{
  const bytes=B({...policy,...overrides});
  return openAlphaSingleSiteIntakePolicy({bytes,expectedSha256:sha(bytes),prefab,site,
   readArtifact:pin=>pin===sourceVersion?source:B(compatible),verifyCompatibility:()=>true});
 };
 return {entry,prefab,site,scope,policy,compatible,review,source};
}
const intake=(x,alphaSingleSitePolicy)=>assessOriginalProductionIntake({entry:x.entry,prefab:x.prefab,sites:[x.site],expectedScopes:[x.scope],alphaSingleSitePolicy});
test('default remains two; one independently opened complete ordinary or typed Prestige proof is eligible only with exact policy',async()=>{
 for(const scope of [siteScope,{...siteScope,placementAuthority:'prestige',prestigePlanSha256:sha('plan'),prestigeBeforeSha256:sha('before')}]) {
  const x=await setup({scope});
  assert.equal(intake(x).missing[0].count,1);
  assert.throws(()=>intake(x,x.policy),/single-site/);
  const p=await x.review(), result=intake(x,p);
  assert.equal(result.state,'ready-for-owner-write');assert.deepEqual(result.siteReceiptSha256,[x.site.sha256]);
  assert.equal(result.alphaSingleSitePolicySha256,p.sha256);
 }
});
test('missing/wrong owner pin, foreign identity/compatibility, novel category, incomplete or reviewed-only site cannot use shortcut',async()=>{
 const x=await setup(),p=await x.review();
 const y=await setup({sourceMarker:'wrong original'});
 assert.throws(()=>intake(y,p),/single-site/);
 await assert.rejects(x.review({compatibilitySha256:'0'.repeat(64)}),/compatibility/);
 const novel=await setup({category:'stable'});await assert.rejects(novel.review(),/single-site/);
 assert.equal(intake(novel).state,'needs-site-evidence');
 const reviewed=await setup({scope:{...siteScope,placementAuthority:'reviewed-site'}});
 await assert.rejects(reviewed.review(),/single-site/);assert.equal(intake(reviewed).missing[0].count,0);
 await assert.rejects((await setup({full:false})).review(),/single-site/);
 const bytes=B(x.policy);
 await assert.rejects(openAlphaSingleSiteIntakePolicy({bytes,expectedSha256:'0'.repeat(64),prefab:x.prefab,site:x.site,
  readArtifact:()=>B(x.compatible),verifyCompatibility:()=>true}),/owner pin/);
 await assert.rejects(openAlphaSingleSiteIntakePolicy({bytes,expectedSha256:sha(bytes),prefab:x.prefab,site:x.site,
  readArtifact:pin=>pin===x.entry.sourceVersion?x.source:B(x.compatible),verifyCompatibility:()=>false}),/compatibility/);
});
test('real typed writer uses the same policy and preserves admitted +0 without writing a new catalog',async()=>{
 const x=await setup(),baseline={admissions:[]},reviewed={entry:x.entry,prefab:x.prefab,sites:[x.site],expectedScopes:[x.scope]};
 const run=(p,e)=>writeQualifiedOriginalServiceProduction({packet:p,expectedApprovalSha256:sha(JSON.stringify(p)),reviewedEntries:[e]});
 await assert.rejects(run(baseline,reviewed),/needs-site-evidence/);
 // Valid synthetic gate reaches the actual lower writer, which must still refuse non-Alpha source bytes.
 await assert.rejects(run(baseline,{...reviewed,alphaSingleSitePolicy:await x.review()}),/outside the exact web Alpha scope/);
 const existing={admissions:[{canonicalId:x.entry.canonicalId,sourceVersion:x.entry.sourceVersion,settlements:['village']}]};
 assert.deepEqual(await run(existing,reviewed),{newlyAdmitted:0,qualifiedVersions:1,geometryReads:0});
});


test('passive no-grow greenhouse can opt in only with positive proven absence of activities and a single standard entrance',async()=>{
 const x=await setup({category:'greenhouse'});
 assert.equal(intake(x,await x.review()).state,'ready-for-owner-write');
 const altered={...x.compatible,capabilities:{...x.compatible.capabilities,crops:'unknown'}};
 const policyBytes=B({...x.policy,compatibilitySha256:sha(B(altered))});
 await assert.rejects(openAlphaSingleSiteIntakePolicy({bytes:policyBytes,expectedSha256:sha(policyBytes),
  prefab:x.prefab,site:x.site,readArtifact:pin=>pin===x.entry.sourceVersion?x.source:B(altered),
  verifyCompatibility:()=>true}),/compatibility/);
 const multi=await setup({category:'greenhouse',multiple:true});
 const opened=await multi.review();
 assert.throws(()=>intake(multi,opened),/single-site/);
});

test('owner policy relaxes only its one exact class; raw writer cannot accept a self-declared shortcut',async()=>{
 const x=await setup(),p=await x.review();
 assert.deepEqual(intake({...x,entry:{...x.entry,classes:['village','town']}},p).missing,[
  {classification:'town',check:'independent-ordinary-placement',count:0},
  {classification:'town',check:'ordinary-installed-gameplay-save-cold'},
 ]);
 await assert.rejects(writeOriginalServiceProduction({entries:[{...x.entry,alphaSingleSitePolicySha256:p.sha256}]}),
  /requires the typed owner writer/);
});
