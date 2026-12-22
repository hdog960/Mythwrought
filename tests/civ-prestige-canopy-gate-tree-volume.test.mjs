import test from 'node:test';import assert from 'node:assert/strict';
import {canopyGateTreeVolumeDisjoint,attachCanopyGateTreeReservation} from '../tools/civilization/prestige-canopy-gate-tree-volume.mjs';
const gate={seed:42,kind:'canopy-gate',optIn:true,axis:'z',origin:[0,7,0],cells:[[0,17,-7,7],[0,8,-4,6]]};
const records=[{kind:'canopyGate',plan:gate}],group=[[0,13,-7],[0,14,-7],[0,15,-7]];
const world={seed:42,get:(x,y,z)=>gate.cells.find(c=>c.slice(0,3).join()===[x,y,z].join())?.[3]??0,base:{seed:42,generationProfile:{generator:'mythwrought-world-ascension-v120'},liveDistrictAt:()=>({canopyGate:gate}),naturalAndLandmarkBlock:(x,y,z)=>world.get(x,y,z)}};
test('named canopy gate whole group can clear outside authored footprint and one-cell contact only',()=>{
 assert.equal(canopyGateTreeVolumeDisjoint(world,group[0],group,records),true);
 for(const bad of [[...group,[0,16,-7]],[...group,[0,17,-7]],[...group,[0,7,-4]],[...group,[0,9,0]]])assert.equal(canopyGateTreeVolumeDisjoint(world,group[0],bad,records),false);
 assert.equal(canopyGateTreeVolumeDisjoint(world,group[0],group,[...records,{kind:'legacy-landmark'}]),false);
 const changed={...world,get:(x,y,z)=>y===17?0:world.get(x,y,z)};assert.equal(canopyGateTreeVolumeDisjoint(changed,group[0],group,records),false);
});

test('tree-scoped exception does not change ordinary reservations or skip held/water guards',()=>{
 const claimed=new Set(['0,-7']),claimRecords=new Map([['0,-7',records]]),base=()=>true;
 let held=false,water=false;attachCanopyGateTreeReservation(base,{claimed,claimRecords,heldAt:()=>held,reservedExceptClaim:()=>water});
 assert.equal(base(...group[0]),true);assert.equal(base.generatedTreeCell(world,group[0],group),false);
 held=true;assert.equal(base.generatedTreeCell(world,group[0],group),true);held=false;
 water=true;assert.equal(base.generatedTreeCell(world,group[0],group),true);
});
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';import {draftVillagePlacementStorage,readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';import {planGeneratedTreeClearance,generatedTreeClearanceView} from '../src/civilization/prestige-generated-trees.mjs';import {claimedColumns} from '../tools/civilization/plan-initial-prestige-frontage.mjs';import {settlementBiomeAt,settlementRegionContains,settlementCellProtected} from '../src/civilization/site-discovery.mjs';import {PHYSICAL_MAX_Y} from '../src/world-height.mjs';
test('actual Elderwillow 82-tree and 236-gate owner volumes remain disjoint; every gate cell preserved through stock cleared view',()=>{
 const raw=fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-eastern-forest-v1246-stock-entry/wide-native-stage-pair.json.gz',import.meta.url));assert.equal(createHash('sha256').update(raw).digest('hex'),'de6079686cda4ddcd4dc7b2df129b21949bfafe58b031257f8e1597a925bd4bf');
 const pair=JSON.parse(gunzipSync(raw)),scope=villagePlacementStageScope(pair.placement),before=openVillagePlacementStage(pair.placement,scope).stage.before,storage=draftVillagePlacementStorage(scope.seed,before),{world}=openM2World(storage,planM2WorldChoice(String(scope.seed)));mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
 const at=[-1868,13,1089],gate=world.base.liveDistrictAt(-1868,1093).canopyGate,claimRecords=new Map(),claims=claimedColumns(world.base,-1871,1088,-1864,1094,world,undefined,undefined,true,claimRecords);assert.equal(gate.cells.length,236);
 const held=(x,y,z)=>x>=-1930&&x< -1893&&z>=1065&&z<1107,wet=new Map();
 const water=(x,z)=>{const k=x+','+z;if(!wet.has(k)){let blocked=!settlementRegionContains(-3,1,x,z);for(let y=0;!blocked&&y<=PHYSICAL_MAX_Y;y++){const id=world.get(x,y,z);blocked=!Number.isSafeInteger(id)||id===76||world.getPack2State(x,y,z)?.id===76;}wet.set(k,blocked)}return wet.get(k)};
 const other=(x,y,z)=>{if(held(x,y,z)||!settlementRegionContains(-3,1,x,z)||settlementBiomeAt(x,z,scope.seed)!=='enchanted-forest'||settlementCellProtected(world,x,y,z)||world.getPack2State(x,y,z))return true;for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++)if(water(a,b))return true;return false;};
 const reserved=(x,y,z)=>claims.has(x+','+z)||other(x,y,z);
 const refused=planGeneratedTreeClearance(world,{probes:[at],reservedAt:reserved,biome:'enchanted-forest'});assert.equal(refused.reason,'reserved-generated-tree');assert.deepEqual(refused.at,[-1868,13,1093]);
 attachCanopyGateTreeReservation(reserved,{claimed:claims,claimRecords,heldAt:held,reservedExceptClaim:other});
 const plan=planGeneratedTreeClearance(world,{probes:[at],reservedAt:reserved,biome:'enchanted-forest'});assert.equal(plan.ok,true,JSON.stringify(plan));assert.equal(plan.cells.length,82);
 const view=generatedTreeClearanceView(world,plan.cells);for(const [x,y,z,id] of gate.cells){assert.equal(view.get(x,y,z),id);assert.equal(world.get(x,y,z),id);}
 assert.equal(reserved(-1868,13,1093),true);assert.equal(view.get(...at),0);assert.equal(world.get(...at),409);
 assert.deepEqual(readVillagePlacementSave(storage,scope.seed,{includePack3:true}),before);
});
