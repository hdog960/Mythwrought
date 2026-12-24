import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from '../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite} from '../src/civilization/site-discovery.mjs';
import {inspectTemperateGrove} from '../src/civilization/terrain-preparation-protection.mjs';
import {isOrdinaryInstitutionHillTreeContact} from '../src/civilization/ordinary-theater-hill.mjs';
const pair=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/mountain-grove-prestige-repair/native-pair.json',import.meta.url))),scope=villagePlacementStageScope(pair.placement);
test('real Mountain Village legacy grove can be fully proved, never a reserved tree',()=>{
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const seed=scope.seed;
 const storage=draftVillagePlacementStorage(seed,openVillagePlacementStage(pair.placement,scope).stage.before),{world}=openM2World(storage,planM2WorldChoice(String(seed)));mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
 const site=discoverProceduralSettlementSite(world,-22,-28,0),at=[-16635,11,-20880];assert.equal(site.biome,'mountain');assert(isOrdinaryInstitutionHillTreeContact(world,'mountain',...at));
 const proof=inspectTemperateGrove(world,site,at,()=>false);assert(proof.ok,JSON.stringify(proof));assert.equal(proof.record.cells.length,226);assert.deepEqual(proof.record.origin,[-16632,5,-20878]);
 const reserved=inspectTemperateGrove(world,site,at,(...cell)=>cell.join()===at.join());assert.equal(reserved.ok,false);assert.equal(reserved.reason,'reserved');assert.equal(world.get(...at),7);
});