import test from 'node:test';import assert from 'node:assert/strict';
import * as workday from '../tools/civilization/original-service-workday.mjs';
const source={id:'r1:inn:temperate:small:001',category:'inn',architecturalIdentity:{reception:'reception'},rooms:[{id:'hallway'},{id:'reception'}],portals:[{from:'outside',to:'hallway',passable:true,at:[8,1,1]},{from:'hallway',to:'reception',passable:true,at:[6,1,4]}]};
test('authored reception adjacent to arrival hall is selected rather than inventing an innkeeper station',()=>{
 assert.equal(workday.selectAuthoredInnReception?.(source)?.id,'reception');
});
test('missing or ambiguous connecting portal must not be treated as reachable',()=>{
 const broken=structuredClone(source);broken.portals[1].passable=false;
 assert.equal(workday.selectAuthoredInnReception?.(broken),undefined);
 const ambiguous=structuredClone(source);ambiguous.portals.push({...ambiguous.portals[1],at:[6,1,5]});
 assert.equal(workday.selectAuthoredInnReception?.(ambiguous),undefined);
});
test('existing direct arrival room remains the reception when not otherwise declared',()=>{
 const direct=structuredClone(source);delete direct.architecturalIdentity.reception;
 assert.equal(workday.selectAuthoredInnReception?.(direct)?.id,'hallway');
});

test('native inn intake requires real reception workday and each original guest-bed route',()=>{
 const evidence={category:'inn',state:'native-compatible',reception:{fixture:{at:[3,1,3],asset:'pack4:059',numericId:172,orientation:0},publicCell:[3,1,2],route:[[4,1,4],[3,1,4]],floor:3,verifiedMovementTicks:[32,32]},rooms:[{room:'guest-west',bed:[11,9,19],bedVariant:'wanderer-quilt',bedRotation:0,route:[[16.5,9,9.5],[10.5,9,19.5]]},{room:'guest-east',bed:[20,9,19],bedVariant:'wanderer-quilt',bedRotation:0,route:[[16.5,9,9.5],[19.5,9,19.5]]}]};
 assert.equal(workday.verifiedInnNativeEvidence?.(evidence),true);
 assert.equal(workday.verifiedInnNativeEvidence?.({...evidence,reception:{...evidence.reception,verifiedMovementTicks:[0,32]}}),false);
 assert.equal(workday.verifiedInnNativeEvidence?.({...evidence,rooms:[{...evidence.rooms[0],route:[]}]}),false);
});

test('inn sconce receiving accepts only nearby original wall-supported mounting, not moved doors or arbitrary fixtures',()=>{
 const b={rooms:[{id:'common-room',min:[11,1,2],max:[15,4,8]}],placements:[{at:[13,1,3],role:'furnishing',asset:'pack4:064',room:'common-room',orientation:'north'},{at:[13,3,1],role:'wall',asset:'pack2:013'}]};
 assert.equal(workday.validInnSconceReceiving?.(b,0,{at:[13,3,2],orientation:'south'}),true);
 assert.equal(workday.validInnSconceReceiving?.(b,0,{at:[13,3,2],orientation:'north'}),false);
 assert.equal(workday.validInnSconceReceiving?.(b,0,{at:[13,3,3],orientation:'south'}),false);
 assert.equal(workday.validInnSconceReceiving?.(b,1,{at:[13,3,2],orientation:'south'}),false);
});
test('longer same-room original sconce repair requires identical independently rederived stock mount',()=>{
 const b={rooms:[{id:'reception',min:[1,1,1],max:[12,4,14]}],placements:[{at:[7,1,5],role:'furnishing',asset:'pack4:064',room:'reception',orientation:'north'},{at:[5,1,7],role:'wall',asset:'pack5:080'}],walkable:[],portals:[]};
 const patch={at:[5,1,8],orientation:'south'};
 assert.equal(workday.validInnSconceReceiving(b,0,patch),false);
 assert.equal(workday.validInnSconceReceiving(b,0,patch,patch),true);
 assert.equal(workday.validInnSconceReceiving(b,0,patch,{...patch,orientation:'north'}),false);
 const blocked={...b,walkable:[patch.at]};assert.equal(workday.validInnSconceReceiving(blocked,0,patch,patch),false);
});
