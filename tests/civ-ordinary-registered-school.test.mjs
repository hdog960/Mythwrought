import test from 'node:test';
import assert from 'node:assert/strict';
import {registeredSchoolFor, inspectRegisteredSchool, readRegisteredSchoolCustody} from '../src/civilization/ordinary-registered-school.mjs';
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
