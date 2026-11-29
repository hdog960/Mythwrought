import test from 'node:test';
import assert from 'node:assert/strict';
import {harvestFungalIdentity as encode,decodeHarvestFungalIdentity as decode} from '../src/age-of-harvest/fungal-identity.mjs';
const d={kind:'planned-fungal-candidate',eligibility:'unverified',sceneId:'scene48:button-mushroom',seed:179,anchor:[-12,4,8],instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:2'};
test('original nonblock identity translates reversibly to GI2-safe source without eligibility',()=>{
 const p=encode(d);assert.ok(p);assert.equal(p.source,'gh-nb1:scene48:button-mushroom:179:-12/4/8:2');assert.deepEqual(decode(p.source),p);assert.equal(p.eligibility,'unverified');assert.ok(Object.isFrozen(p.anchor));
 const next=encode({...d,instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:3'});assert.ok(next);assert.notEqual(next.source,p.source);assert.equal(decode(next.source).instanceKey,next.instanceKey);
 const wall={...d,sceneId:'scene48:shelf-fungus'};
 const seen=new Set();
 for(let r=0;r<4;r++){const raw='nb1:scene48%3Ashelf-fungus:179:-12,4,8:2:r'+r;const q=encode({...wall,instanceKey:raw});assert.ok(q);assert.equal(seen.has(q.source),false);seen.add(q.source);assert.equal(decode(q.source).instanceKey,raw);}
});
test('identity rejects mismatched or noncanonical original source and invalid bounds',()=>{
 for(const patch of [{sceneId:'scene48:velvet-cup'},{seed:180},{anchor:[-12,4,9]},{eligibility:'approved'},{instanceKey:'nb1:scene48%3abutton-mushroom:179:-12,4,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:0179:-12,4,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,04,8:2'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:4'},{instanceKey:'nb1:scene48%3Abutton-mushroom:179:-12,4,8:2:r4'}])assert.equal(encode({...d,...patch}),null);
 assert.equal(encode({...d,anchor:[0,257,0],instanceKey:'nb1:scene48%3Abutton-mushroom:179:0,257,0:0'}),null);
 assert.equal(decode('gh-nb1:scene48:button-mushroom:179:-12,4,8:2'),null);assert.equal(decode('unknown'),null);
});
test('ground and wall orientation cannot introduce alternate original resource identities',()=>{
 for(const slug of ['button-mushroom','lantern-mushroom','ringed-morel','inkcap-cluster','velvet-cup','clustered-toadstools']){
  for(let r=0;r<4;r++){assert.equal(encode({...d,sceneId:'scene48:'+slug,instanceKey:'nb1:scene48%3A'+slug+':179:-12,4,8:2:r'+r}),null);assert.equal(decode('gh-nb1:scene48:'+slug+':179:-12/4/8:2:r'+r),null);}
 }
 assert.equal(encode({...d,sceneId:'scene48:shelf-fungus',instanceKey:'nb1:scene48%3Ashelf-fungus:179:-12,4,8:2'}),null);
 assert.equal(decode('gh-nb1:scene48:shelf-fungus:179:-12/4/8:2'),null);
});
