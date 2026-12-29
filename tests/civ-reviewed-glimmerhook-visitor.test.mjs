import test from 'node:test';
import assert from 'node:assert/strict';
import {writeOriginalServiceProduction} from '../tools/civilization/write-original-service-production.mjs';
import {verifyReviewedGlimmerhook} from '../tools/civilization/reviewed-glimmerhook-visitor.mjs';
import {id,successor} from '../tools/civilization/pending-glimmerhook-roof-successor.mjs';
test('Glimmerhook cannot be admitted by raw writer without exact typed approval',async()=>{await assert.rejects(writeOriginalServiceProduction({entries:[{canonicalId:id,sourceVersion:successor}]}),/Glimmerhook requires exact approved successor/);});
test('Glimmerhook refuses changed role/source before reading any evidence',async()=>{for(const entry of [{canonicalId:id,sourceVersion:successor,role:'staffed',classes:['village'],biome:'enchanted-forest',placement:{}},{canonicalId:id,sourceVersion:'0'.repeat(64),role:'passive-public-access',classes:['village'],biome:'enchanted-forest',placement:{}}])await assert.rejects(verifyReviewedGlimmerhook({entry,readArtifact:()=>{throw Error('unreachable artifact read')}}),{name:'AssertionError'});});
