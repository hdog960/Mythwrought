import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {authorizeOrdinaryInstitutionHill,rederiveOrdinaryInstitutionHill} from '../src/civilization/ordinary-theater-hill.mjs';
import {originalModulePlacement} from '../src/civilization/original-module-placement-contract.mjs';
const raw=readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-25/claude-snow-medium-yard-job/snow-medium-yard-1-job-ready/original-source.json',import.meta.url));
const blueprint=JSON.parse(raw),version=createHash('sha256').update(raw).digest('hex'),contract=originalModulePlacement(blueprint,version,blueprint.biome),site={id:'exact',classification:'village',biome:blueprint.biome};
test('registered exact Alpha Village craft receives existing authenticated hill authority without changing source',async()=>{
 assert.equal(version,'24911fd692f66cd8a887b99a1e349277dc240f484c4d3a7bc4ee4efad240a31e');
 assert.ok(await authorizeOrdinaryInstitutionHill(site,blueprint,contract));
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,classification:'town'},blueprint,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,biome:'temperate'},blueprint,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...blueprint,id:'r3:lumberyard:snow:medium:999'},contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...blueprint,modules:blueprint.modules.slice(1)},contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,dimensions:[1,1,1]}),null);
 assert.equal(rederiveOrdinaryInstitutionHill({schema:'ordinary-institution-native-hill-v1'}, {}, {blueprint,contract}),null);
});
