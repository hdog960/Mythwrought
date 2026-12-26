// Read archived role data only. Flat terrain and shifted poses are offline controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BLOCK} from '../src/voxel.mjs';
import {prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {nominateFreshLot} from '../tools/civilization/fresh-prestige-lots.mjs';
import {checkMountedShopSeats,rankShiftSeats,shopLotScreen} from '../tools/civilization/workday-observer.mjs';

async function source(name='moonfrost'){
  const read=file=>JSON.parse(readFileSync(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-25/business-pool-02-arcane-nine-verified/'+name+'/'+file+'.json',import.meta.url)));
  const bp=read('original-source'),contract=read('contract-DOT'),{site,results:[{accepted}]}=read('native-report');
  const {role}=await prepareReviewedGeneralStore(bp,contract.sourceVersion);
  return {bp,contract,site,accepted,role,screen:shopLotScreen(bp,contract)};
}

test('exact archived Moonfrost alignment rejects the same ten walks as the strict ground-owner check',async()=>{
  const {accepted:a,role,screen}=await source();
  const issue=screen({...a,entrances:a.mountedEntrances});
  assert.deepEqual(issue.rejected,{'unprotected:118,-174':10});
  assert.deepEqual(issue.counter,a.interiors.nativeWorkday.publicCell);
  const floor={get:(_,y)=>y<9?BLOCK.STONE:BLOCK.AIR};
  assert.throws(()=>rankShiftSeats(floor,a.interiors.nativeWorkday,role,a.mountedEntrances[0].at),
    e=>{assert.deepEqual(e.diagnostic,issue);return true;});
  // Reproduce the reported owner key by translation. This is not the owner's private pose.
  const at=z=>screen({origin:[-8976,7,z],turns:0});
  assert.deepEqual(at(-1241).rejected,{'unprotected:-560,-76':10});
  assert.equal(at(-1243),undefined);
  assert.equal(screen({origin:[-8976,34,-1241],turns:0}),undefined);
});

test('no transfer of source authority, no prediction of doorway-fitted routes',async()=>{
  const {bp,contract}=await source();
  assert.throws(()=>shopLotScreen(bp,{...contract,sourceVersion:'0'.repeat(64)}),/unverified/);
  assert.throws(()=>shopLotScreen(bp,{...contract,canonicalId:'other'}),/unverified/);
  const other=await source('sunveil-relic-court');
  assert(other.role.paired.doors.some(d=>other.role.route.some(c=>c.join()===d.at.join())));
  assert.equal(other.screen(other.accepted),undefined);
});

test('Frostglass remains eligible, but a missing actual floor or a solid body still refuses',async()=>{
  const {accepted:a,role,screen}=await source('frostglass');
  assert.equal(screen(a),undefined);
  const check=get=>checkMountedShopSeats({get},a.interiors.nativeWorkday,role,a.mountedEntrances[0].at);
  assert.doesNotThrow(()=>check((_,y)=>y<10?BLOCK.STONE:BLOCK.AIR));
  assert.throws(()=>check(()=>BLOCK.AIR),/ungrounded/);
  assert.throws(()=>check(()=>BLOCK.STONE),/blocked/);
});

test('native ranking moves past an impossible counter, still enforcing owner, water, relief and deadline',async()=>{
  const {site,contract,screen}=await source();
  const world={seed:17666723,get:(_,y)=>y<=6?BLOCK.STONE:BLOCK.AIR,edits:new Map(),
    naturalUnderworldCutAt:()=>false,environmentCaves:new Map()};
  const mask={seed:world.seed,occupied:()=>false,review:()=>({clear:true})};
  const rank=(w=world,m=mask,opts={})=>nominateFreshLot(w,site,contract,m,{reach:32,step:5,shopScreen:screen,...opts});
  function pose(p){return {turns:p.turns,origin:[p.center[0]-11,7,p.center[1]-15]};}
  const old=rank(world,mask,{shopScreen:undefined}),next=rank();
  assert(screen(pose(old)));
  assert.notDeepEqual(next.center,old.center);
  assert.equal(screen(pose(next)),undefined);
  assert.equal(rank(world,{...mask,occupied:()=>true}),null);
  assert.equal(rank(world,{...mask,review:()=>({clear:false})}),null);
  assert.equal(rank({...world,get:(_,y)=>y===7?76:world.get(0,y),getPack2State:()=>({source:true})}),null);
  assert.equal(rank({...world,get:(x,y)=>y<=(x%2?6:16)?BLOCK.STONE:BLOCK.AIR}),null);
  assert.equal(rank(world,mask,{deadline:0}),null);
});
