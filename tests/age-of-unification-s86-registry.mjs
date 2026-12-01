import assert from 'node:assert/strict';
import {readAWRegistryFence,preflightAWMaterialMap} from '../src/age-of-integration/aw-material-registry-fence.mjs';
import {VoxelWorld} from '../src/voxel.mjs';
import {parseWorldData} from '../src/persistence.mjs';
import {SYMBOLS,createNumericReader} from '../aw-source/src/aetherwilds/material-port.mjs';
import {createAetherwildsProvider} from '../aw-source/src/aetherwilds/provider.mjs';
const sourceCommit='8540637a96455919916bc54a32531982a2790ffb';let assertions=0;const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);};
const registry=readAWRegistryFence();eq(registry.completeGlobalReservation,false);eq(registry.ids.includes(255),true);eq(registry.ids.includes(65535),true);eq(SYMBOLS.length,310);
// Detached original setter; no storage, existing world or actual allocation.
const world=new VoxelWorld(3912),accepted=[],blocked=new Set(registry.ids);
for(let i=0;i<=65535;i++)if(world.set(0,0,0,i))accepted.push(i);
eq(accepted.every(id=>blocked.has(id)),true);
const known=registry.ids.filter(id=>id!==0);let collisionDenials=0,duplicateDenials=0;
// Synthetic numeric fixture only; deliberately unregistered, not a reservation.
const mapping=Object.fromEntries(SYMBOLS.map((s,i)=>[s,i===0?0:60000+i]));
const base={sourceCommit,symbols:SYMBOLS,mapping,registry};let ownerCalls=0;
const verifyOwner=p=>{ownerCalls++;return p.status==='preflight-only-unregistered'&&p.rows.length===310;};
const result=preflightAWMaterialMap({...base,verifyOwner});eq(!!result,true);eq(ownerCalls,1);eq(result.rows.length,310);eq(Object.isFrozen(result.rows),true);eq(result.registry.completeGlobalReservation,false);
for(const id of known){const m={...mapping,[SYMBOLS[1]]:id};eq(preflightAWMaterialMap({...base,mapping:m,verifyOwner}),null);collisionDenials++;}
for(let i=2;i<SYMBOLS.length;i++){const m={...mapping,[SYMBOLS[i]]:mapping[SYMBOLS[1]]};eq(preflightAWMaterialMap({...base,mapping:m,verifyOwner}),null);duplicateDenials++;}
eq(ownerCalls,1);eq(preflightAWMaterialMap({...base,verifyOwner:()=>({})}),null);eq(preflightAWMaterialMap({...base,verifyOwner:()=>{throw Error('denied');}}),null);eq(preflightAWMaterialMap({...base,registry:{...registry,creativeRevision:'stale'},verifyOwner}),null);
const missing={...mapping};delete missing[SYMBOLS[1]];eq(preflightAWMaterialMap({...base,mapping:missing,verifyOwner}),null);
const extra={...mapping,'aw:invented':65000};eq(preflightAWMaterialMap({...base,mapping:extra,verifyOwner}),null);
const mutable={...mapping};eq(preflightAWMaterialMap({...base,mapping:mutable,verifyOwner:()=>{mutable[SYMBOLS[1]]=65000;return true;}}),null);
let setterDenials=0;for(const id of Object.values(mapping).slice(1)){eq(world.set(0,0,0,id),false);setterDenials++;}
for(const id of [mapping[SYMBOLS[1]],mapping[SYMBOLS.at(-1)]]){assertions++;assert.throws(()=>parseWorldData(JSON.stringify({schema:1,seed:3912,edits:[[0,0,0,id]]}),3912));}
const aw=createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true});const reader=createNumericReader(aw,mapping,{approved:true}),box=reader.readBox(558,-148,1472,8,8,8);let readerMatches=0;
for(let y=0;y<8;y++)for(let z=0;z<8;z++)for(let x=0;x<8;x++){eq(box[readerMatches],mapping[aw.cell(558+x,-148+y,1472+z)]);readerMatches++;}
eq(readAWRegistryFence(),registry);
console.log('S86 AW registry preflight',JSON.stringify({assertions,registryKnownIds:registry.ids.length,namedCount:registry.namedCount,manualCount:registry.manualCount,creativeCount:registry.creativeCount,excludedCount:registry.excludedCount,detachedSetterProbes:65536,detachedSetterAccepted:accepted.length,allAcceptedProtected:true,collisionDenials,duplicateDenials,syntheticSetterDenials:setterDenials,originalReaderMatches:readerMatches,legacyRestoreDenials:2,ownerGrant:false,globalReservationComplete:false}));
