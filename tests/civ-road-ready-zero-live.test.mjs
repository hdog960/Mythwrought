import assert from 'node:assert/strict';import test from 'node:test';import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,proceduralSettlementSites} from '../src/civilization/site-discovery.mjs';
import {rankRoadReadyParcels} from '../tools/civilization/rank-road-ready-parcels.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const context=async({file,pin,compressed=false,region,center,pairPins})=>{
 const raw=await readFile(file);assert.equal(sha(raw),pin);
 const payload=compressed?gunzipSync(raw,{maxOutputLength:3_000_000}):raw;
 assert.equal(sha(payload),'c6582b7e695d296463a1b897d0f7dbb9fb13cc6e34ecbdf8bdc4c7b055d66567');
 const {placement,paving}=JSON.parse(payload);
 const [expectedPlacementSha256,expectedPavingSha256]=pairPins;
 assert.deepEqual([sha(placement),sha(paving)],pairPins);
 const scope={seed:2131249359,site:'civ:surface-v1:2131249359:'+region.join(':'),generator:'mythwrought-world-ascension-v120'};
 const p=openVillagePlacementStage(placement,scope).stage,b=openVillagePlacementStage(paving,scope).stage;
 const load=(image,mounted=false)=>{const storage=storageForVillageImage(scope.seed,image);
 const {world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));assert.equal(source,'primary');
 if(mounted)mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:Object.hasOwn(image,'pack3')});
 return world;};
 const world=load(b.staged,true),site=discoverProceduralSettlementSite(load(p.before),...region);
 assert.deepEqual(site.center,center);assert.equal(site.id,scope.site);assert.equal(site.biome,'desert');
 return {args:{world,site,catalog:{get:()=>null},canonicalId:'r1:house:desert:small:005',sourceVersion:'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb',placement,paving,expectedPlacementSha256,expectedPavingSha256,near:[center[0],center[2]],reservedAt:()=>true,maxSockets:1,maxPoses:1,maxResolved:1,maxColumns:1},p,b,load};
};
test('exact fresh Desert Village with no live descriptor reaches normal candidate auth only',async t=>{
 const cfg={file:new URL('./fixtures/civ-road-ready-v120-desert-village-5-2.json.gz',import.meta.url),compressed:true,pin:'90a1bc328d9ac8f2a8bdd0601efcf315b6e6e024c1126f2de3f2a5d82d9036e5',region:[5,2],center:[4308,6,1905],pairPins:['067d3ac1e9e3230e9437cb9fb65a0d7f2a76d4890def6dfdcc4b28b77ad93e93','a8ad7a0f3011656dd0385ad278fe1dd0dfe8779bd8724528cce3840b52a35b80']};
 const {args,p,b,load}=await context(cfg), live=[...proceduralSettlementSites(args.world,...cfg.region)];
 assert.deepEqual(live,[]);assert.equal(b.road.length,588);
 const state=async(overrides,expected)=>{const r=await rankRoadReadyParcels({...args,...overrides});assert.equal(r.grantsPlacementAuthority,false);assert.equal(r.state,expected);};
 await t.test('trusted exact zero-live developed pair',()=>state({},'exact-catalog-entry-required'));
 await t.test('unknown pins, foreign scope, forged center and class refuse',async()=>{
  await state({expectedPavingSha256:'0'.repeat(64)},'invalid-road-scout-input');
  await state({site:{...args.site,id:args.site.id+'0'}},'unverified-road-stage');
  await state({site:{...args.site,center:[4309,6,1905]}},'unverified-native-site');
  await state({site:{...args.site,classification:'town'}},'unverified-native-site');
 });
 await t.test('paver spoof and stale developed owner image refuse',async()=>{
  const [bx,by,bz]=b.road[0].at;
  const borrowed=Object.create(args.world);const get=args.world.getPack2State.bind(args.world);
  borrowed.getPack2State=(x,y,z)=>x===bx&&y===by&&z===bz?null:get(x,y,z);
  await state({world:borrowed},'unverified-live-road-owner');
  const changed=load(b.staged,true);assert.ok(changed.set(4308,60,1905,3));
  await state({world:changed},'unverified-developed-road-image');
 });
});
