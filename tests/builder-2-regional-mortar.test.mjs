import test from 'node:test';
import assert from 'node:assert/strict';
import {regionalMortarCandidate,REGIONAL_WALLS} from '../src/building-pool/builder-2/regional-mortar.mjs';
test('bounded regional core for all owned yaw variants',()=>{for(const [id,ref] of Object.entries(REGIONAL_WALLS))for(let yaw=0;yaw<4;yaw++){const p=regionalMortarCandidate(id,ref,yaw);assert.ok(p.mortarVolume>0);assert.ok(Math.abs(p.originalCoreVolume+p.mortarVolume-.01)<1e-8);assert.equal(p.loadQualified,false);assert.equal(p.renderRegistration,false);}});
test('partner wall denied',()=>assert.throws(()=>regionalMortarCandidate('r3:city-wall:temperate:large:3','biome130:094',0),/fence/));
