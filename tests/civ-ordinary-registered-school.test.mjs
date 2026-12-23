import test from 'node:test';
import assert from 'node:assert/strict';
import {registeredSchoolFor, registeredSchoolSource, inspectRegisteredSchool, readRegisteredSchoolCustody} from '../src/civilization/ordinary-registered-school.mjs';
const first={canonicalId:'r4:schoolhouse:desert:small:01',sourceVersion:'e39f70b11eb10f5e28e68b64258338fd967d324013ad90f8e18f76cc926052a2',turns:0};
const second={canonicalId:'r4:schoolhouse:desert:small:02',sourceVersion:'c3fda9217a84b479ecb9d289e970fb077f59393ae3692cbd4a617c21cd0f6b8e',turns:0};
test('only exact original Desert small school versions and stock turns',()=>{
 for(const plot of [first,second]) for(const turns of [0,1,2,3]) assert.equal(registeredSchoolFor({...plot,turns}),true);
 for(const plot of [{},{...first,sourceVersion:second.sourceVersion},{...first,turns:4},{...first,canonicalId:'r4:schoolhouse:desert:small:03'}])
  assert.equal(registeredSchoolFor(plot),false);
 assert.equal(inspectRegisteredSchool({},null,first),null);
});
test('stale or unverified ordinary owner cannot open a school',()=>{
 const generator='mythwrought-world-ascension-v120';
 const scope={site:'civ:surface-v1:1417612859:1:5',seed:1417612859,generator};
 const world={seed:scope.seed,base:{generationProfile:{generator}}};
 assert.deepEqual(readRegisteredSchoolCustody({scope,world,isCurrent:()=>false}),[]);
 assert.deepEqual(readRegisteredSchoolCustody({scope,world,isCurrent:()=>true}),[]);
});

const additional = [
  {
    "canonicalId": "r4:schoolhouse:snow:small:01",
    "sourceVersion": "87d28bc2cbbd762b898d50d534403f0bb21408d377389a1b223d82f8fa4faddf",
    "biome": "snow",
    "size": "small",
    "settlement": "village",
    "placementContractSha256": "e8918b964d25e764ef1cd6d72eaaaec364e8c3bbb612a6520d5b171f7885bfb8"
  },
  {
    "canonicalId": "r4:schoolhouse:temperate:small:01",
    "sourceVersion": "5f4ada121937a61ef813dc0aaf0d5c2a4db168d7f30023e079e8906c35f42766",
    "biome": "temperate",
    "size": "small",
    "settlement": "village",
    "placementContractSha256": "64d79c5bd38527bfc29c94056eba37d5eb34cd9a0dcd58faa1fe6c03b402544e"
  }
];
test('Snow and Temperate school source and biome are exact',()=>{
 for(const {canonicalId,sourceVersion,...expected} of additional){
  const plot={canonicalId,sourceVersion,turns:0};
  assert.deepEqual(registeredSchoolSource(plot),expected);
  assert.equal(registeredSchoolSource({...plot,sourceVersion:first.sourceVersion}),null);
  assert.equal(inspectRegisteredSchool({}, {id:canonicalId,type:'schoolhouse',biome:'desert',size:'small'},plot),null);
 }
});
test('review verifier refuses a wrong claimed biome before opening evidence', async()=>{
 const {verifyReviewedRegisteredSchool}=await import('../tools/civilization/reviewed-registered-school-job.mjs');
 const {canonicalId,sourceVersion}=additional[0];
 let opened=false;
 await assert.rejects(verifyReviewedRegisteredSchool({
   entry:{canonicalId,sourceVersion,role:'teacher',biome:'desert',classes:['village'],placement:{orientations:[0]}},
   readArtifact(){opened=true;}
 }), {code:'ERR_ASSERTION'});
 assert.equal(opened,false);
});
