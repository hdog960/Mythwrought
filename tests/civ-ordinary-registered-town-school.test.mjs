import test from 'node:test';
import assert from 'node:assert/strict';
import {registeredSchoolSource, registeredSchoolFor} from '../src/civilization/ordinary-registered-school.mjs';
const p={canonicalId:'r4:schoolhouse:enchanted-forest:large:01',sourceVersion:'397541cb68708068eaa4555734b54edd9bf691b65d3d373e74b54931e3ba0a99',turns:0};
test('exact authenticated Forest large school is a Town teacher source, not a Village',()=> {
 assert.deepEqual(registeredSchoolSource(p),{biome:'enchanted-forest',size:'large',settlement:'town',placementContractSha256:'e2ba8c6571a767e1782164ab403ed3c6093df1a3d6c7e59666de530b32d18914'});
 assert.equal(registeredSchoolFor({...p,sourceVersion:'0'.repeat(64)}),false);
});
test('existing registered Forest medium teacher remains Village',()=>assert.equal(registeredSchoolSource({canonicalId:'r4:schoolhouse:enchanted-forest:medium:02',sourceVersion:'2600d424c25f1361b588c07634cb254d0cc6a7375432e33d7b913e69845d2005',turns:0}).settlement,'village'));
