import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {openBankSite} from '../tools/civilization/prestige-site-bank.mjs';import {inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';import {isSuppressedForestGrove} from '../src/civilization/prestige-generated-trees.mjs';
test('real woodland peat adjoining an absent legacy trunk permits the authorized natural cut, not a reservation',()=>{
 const q=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/suppressed-forest-cut/request.json',import.meta.url))),{world}=openBankSite(q);
 const target=[1165,9,-374],neighbor=[1166,9,-374],b=world.base,d=b.liveDistrictAt(neighbor[0],neighbor[2]),tree=d.trees.find(t=>t.cells.some(c=>c.slice(0,3).join()===neighbor.join())),before=JSON.stringify(world.save());
 assert(isSuppressedForestGrove(b,d,tree));assert.equal(world.get(...neighbor),404);
 assert.deepEqual(inspectTerrainPreparationCell(world,target,'cut',{reservedAt:()=>false}),{ok:true,material:404});
 assert.equal(inspectTerrainPreparationCell(world,target,'cut',{reservedAt:(...at)=>at.join()===neighbor.join()}).reason,'reserved');
 assert.equal(inspectTerrainPreparationCell(world,neighbor,'fill',{reservedAt:()=>false}).reason,'not-natural-air');
 assert.equal(JSON.stringify(world.save()),before);assert.equal(world.edits.size,0);
});
