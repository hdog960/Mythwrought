import test from 'node:test';
import assert from 'node:assert/strict';
import {roofContactTopology,auditOwnedRoof} from '../src/building-pool/builder-1/session01-roof-contact.mjs';
const fixture=[{"at":[0,0,0],"role":"foundation","alternateRef":"cube","alternateYaw":0},{"at":[0,1,0],"role":"shelter-roof","alternateRef":"plate","alternateYaw":0},{"at":[1,1,0],"role":"shelter-roof","alternateRef":"plate","alternateYaw":0},{"at":[2,1,0],"role":"shelter-roof","alternateRef":"gap","alternateYaw":0}];
const shapes={"cube":[[0,0,0,1,1,1]],"plate":[[0,0,0,1,0.125,1]],"gap":[[0.2,0,0.2,0.8,0.125,0.8]]};
const resolve=r=>shapes[r.alternateRef];
test('positive area contact connects plate but not recessed gap',()=>{const r=roofContactTopology(()=>fixture,resolve);assert.equal(r.directGrounded,1);assert.equal(r.geometricallyConnected,2);assert.equal(r.unanchored,1);assert.equal(r.maxHops,1);assert.equal(r.roofWithoutBelow,2);assert.equal(r.physicalLoadQualified,false);});
test('floating component fails closed',()=>{const r=roofContactTopology(()=>[fixture[1]],resolve);assert.equal(r.geometricallyConnected,0);assert.equal(r.unanchored,1);});
test('foreign walls denied',()=>assert.throws(()=>auditOwnedRoof({id:'r3:city-wall:snow:large:1'},{}),/ownership/));
