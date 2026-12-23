import assert from 'node:assert/strict';
import test from 'node:test';
import {captureFunctionalApproaches} from '../tools/civilization/capture-functional-approaches.mjs';

test('a rejected or unverified planned proposal emits no functional capture',()=>{
 assert.deepEqual(captureFunctionalApproaches({survey:{ok:false},draft:{placement:'unused'}}),{ok:false,state:'not-accepted-native-survey'});
});
test('accepted survey label alone cannot stand in for the exact native pair',()=>{
 const survey={ok:true,site:{id:'village'},plots:[{}],links:[[]],isCurrent:()=>true};
 assert.deepEqual(captureFunctionalApproaches({survey,scope:{site:'village'},catalogSha256:'a'.repeat(64),
  draft:{placement:'{}',paving:'{}'},mode:'fresh-stock'}),{ok:false,state:'unmatched-native-pair'});
});
