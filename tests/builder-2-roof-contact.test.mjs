import test from 'node:test';
import assert from 'node:assert/strict';
import {positiveFaceContact,auditOwnedRoofSpans} from '../src/building-pool/builder-2/roof-contact.mjs';
test('strict positive face area, no edge-only or separated contact',()=>{const roof=[[0,0,0,1,.125,1]];assert.equal(positiveFaceContact(roof,roof,0),true);assert.equal(positiveFaceContact(roof,[[0,.125,0,1,.25,1]],0),false);assert.equal(positiveFaceContact(roof,roof,1),false);assert.equal(positiveFaceContact([[0,0,0,1,1,1]],roof,1),true);});
test('other owner rejected before source inspection',()=>assert.throws(()=>auditOwnedRoofSpans({id:'r3:city-wall:temperate:large:3'},null,null),/ownership fence/));
