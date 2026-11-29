import test from 'node:test';
import assert from 'node:assert/strict';
import {harvestFungalIdentity as encode,decodeHarvestFungalIdentity as decode} from '../src/age-of-harvest/fungal-identity.mjs';
const d={kind:'planned-fungal-candidate',eligibility:'unverified',sceneId:'scene48:button-mushroom',seed:179,anchor:[-12,4,8],instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:2'};
test('original nonblock identity translates reversibly to GI2-safe source without eligibility',()=>{
 const p=encode(d);assert.ok(p);assert.equal(p.source,'gh-nb1:scene48:button-mushroom:179:-12/4/8:2');assert.deepEqual(decode(p.source),p);assert.equal(p.eligibility,'unverified');assert.ok(Object.isFrozen(p.anchor));
 for(const raw of ['nb1:scene48%3Abutton-mushroom:179:-12,4,8:3','nb1:scene48%3Abutton-mushroom:179:-12,4,8:2:r0','nb1:scene48%3Abutton-mushroom:179:-12,4,8:2:r1']){const q=encode({...d,instanceKey:raw});assert.ok(q);assert.notEqual(q.source,p.source);assert.equal(decode(q.source).instanceKey,raw);}
});
test('identity rejects mismatched or noncanonical original source and invalid bounds',()=>{
 for(const patch of [{sceneId:'scene48:velvet-cup'},{seed:180},{anchor:[-12,4,9]},{eligibility:'approved'},{instanceKey:'nb1:scene48%3abutton-mushroom:179:-12,4,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:0179:-12,4,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,04,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:4'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:2:r4'}])assert.equal(encode({...d,...patch}),null);
 assert.equal(encode({...d,anchor:[0,257,0],instanceKey:'nb1:scene48%3Abutton-mushroom:179:0,257,0:0'}),null);
 assert.equal(decode('gh-nb1:scene48:button-mushroom:179:-12,4,8:2'),null);assert.equal(decode('unknown'),null);
});
