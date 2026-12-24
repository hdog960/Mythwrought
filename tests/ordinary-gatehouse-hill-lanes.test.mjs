import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {originalModulePlacement} from '../tools/civilization/original-module-placement.mjs';
import {ordinaryTheaterHillDoorLanes,ordinaryInstitutionHillProbeCeiling} from '../src/civilization/ordinary-theater-hill.mjs';
const cases=[['snow','8c8335e721881202095d2db11e2caf9d5fd4d757b6198f11c5f06ba410c5cd55'],['mountain','39e1f0340320a89e1a3b143ac6959374a8318e99260844d49d0a8a59b1346026'],['enchanted-forest','17049b054e307032349c88e7a715617c919778cdade5cd1aa62b60f8b08eff85']];
for(const [biome,version] of cases)test('opposite '+biome+' gatehouse entrances project their own outward lanes',()=>{
 const blueprint=JSON.parse(gunzipSync(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/gatehouse-'+biome+'-small-1/'+version+'.json.gz',import.meta.url))));
 const contract=originalModulePlacement(blueprint,version,biome),pose={origin:[100,10,200],turns:0};
 const lanes=ordinaryTheaterHillDoorLanes(contract,pose),[south,north]=contract.entrances;
 assert.equal(lanes?.size,16);
 for(let step=1;step<=8;step++){
  assert.ok(lanes.has([100+south.at[0],200+south.at[2]+step].join(',')));
  assert.ok(lanes.has([100+north.at[0],200+north.at[2]-step].join(',')));
 }
 assert.ok(ordinaryInstitutionHillProbeCeiling(contract,pose,100+south.at[0],200+south.at[2]+8)>20);
 assert.ok(ordinaryInstitutionHillProbeCeiling(contract,pose,100+north.at[0],200+north.at[2]-8)>20);
 assert.equal(ordinaryInstitutionHillProbeCeiling(contract,pose,101+north.at[0],200+north.at[2]-8),null);
 assert.equal(ordinaryTheaterHillDoorLanes({...contract,entrances:[south,{...north,at:[north.at[0],north.at[1],1]}]},pose),null);
});

import {authorizeOrdinaryInstitutionHill} from '../src/civilization/ordinary-theater-hill.mjs';
for(const [biome,version] of cases)test('exact '+biome+' gatehouse source can authorize its natural hill, not forged source/contract',async()=>{
 const blueprint=JSON.parse(gunzipSync(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/gatehouse-'+biome+'-small-1/'+version+'.json.gz',import.meta.url))));
 const contract=originalModulePlacement(blueprint,version,biome),site={classification:'village',biome};
 assert.ok(await authorizeOrdinaryInstitutionHill(site,blueprint,contract));
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...blueprint,navigation:{...blueprint.navigation,entry:'fake'}},contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,setbacks:2}),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,entrances:[contract.entrances[0]]}),null);
});
