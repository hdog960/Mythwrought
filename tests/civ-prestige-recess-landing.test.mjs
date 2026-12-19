import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {buildHearthsDoorSuccessor,createBuildingCatalog} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {review} from '../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openReviewedBoundedSettlementCatalog} from '../src/civilization/bounded-building-source.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../src/civilization/placement-stage.mjs';
import {readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';
import {prepareHillsideReceiver} from '../src/civilization/settlement-hillside.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {preparePrestigeSettlement,prestigeProposalKind} from '../src/civilization/settlement-prestige.mjs';
import {preflightPrestigeParcels} from '../src/civilization/settlement-prestige-preflight.mjs';
import {buildReviewedHearthOverlay} from '../src/civilization/reviewed-hearth-overlay.mjs';
import {discoverProceduralSettlementSite,settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {hasWalkableSettlementEntrance} from '../src/civilization/village-connection.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';

const sha=v=>createHash('sha256').update(v).digest('hex'), json=JSON.stringify;
const scope={seed:2131249359,site:'civ:surface-v1:2131249359:-3:-2',generator:'mythwrought-world-ascension-v120'};
const original={canonicalId:'r1:greenhouse:desert:medium:001',sourceVersion:'c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0'};
const pose={origin:[-1887,13,-1066],turns:0};
const approach=[[-1873,13,-1067],[-1873,13,-1068],[-1873,13,-1069],[-1873,13,-1070]];
const roadAnchor=[-1871,13,-1070], anchorFloor=[-1871,12,-1070], lip=[-1873,13,-1066];
const road={route:[approach.at(-1),[-1872,13,-1070],roadAnchor],cells:[{at:[-1872,12,-1070],prior:258,state:{id:71,rotation:1}}]};
const exactLanding={at:lip,kind:'one-block',rows:[{x:-1873,z:-1066,fromY:13,toYExclusive:14}]};
const expectedBefore='80e919011e1bf6962787aa9ea47efcefdd55bbd412b682d07799c8f0ce4d02f3';
const expectedOutput={
  plan:'d9fa9701d688b996ad2d7b5c6d41194aff8110ed1c8d5dc4f28615fd34feb47a',
  placement:'e7e43b58a46c2d51a124e9cdcd0138927ec947cd1d6e7e4915e17ddf1ac5806f',
  paving:'5441370a33b2e220c19861870152f9e2e6ec1f7c6a7764707e699ced2878909a'
};
const parcel={id:'ochrespan-exact-sunneedle-held-apron',pose,approach,road,roadAnchor};
const same=(a,b)=>json(a)===json(b);
function open(image,mount=true){
  const storage=storageForVillageImage(scope.seed,image);
  const {world,source}=openM2World(storage,planM2WorldChoice(String(scope.seed)));
  assert.equal(source,'primary');
  if(mount)mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
  return {world,storage};
}

test('Prestige exact supported recess in held Ochrespan Town', async t=>{
  const archive=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz',import.meta.url));
  assert.equal(sha(archive),'df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942');
  const {placement,paving}=JSON.parse(gunzipSync(archive));
  assert.equal(sha(placement),'b357ba3391f567679315d865c4d631cca9eed6837845c4d97a8390faa08c0f13');
  assert.equal(sha(paving),'14e88e28dc3ffcbf07cf207c978173558e30165827b99ca3d869beabcab29735');
  assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
  const prior=openVillagePlacementStage(placement,scope).stage;
  const held=openVillagePlacementStage(paving,scope).stage;
  const site=discoverProceduralSettlementSite(open(prior.before,false).world,-3,-2);
  assert.deepEqual([site.id,site.classification,site.biome,site.center],[scope.site,'town','desert',[-1957,9,-1172]]);
  const {world,storage}=open(held.staged);
  const {catalog:ordinary}=await openOrdinaryDesertProduction({assets:new URL('http://127.0.0.1/assets/civilization/'),
    async fetcher(url){try{return new Response(await readFile(new URL('..'+new URL(url).pathname,import.meta.url)));}
      catch{return new Response(null,{status:404});}}});
  const {catalog:exact}=await openReviewedBoundedSettlementCatalog('http://localhost/recess-test/',{
    createBuildingCatalog,expectedScope:review.scope,expectedBuilderHead:review.builderHead,
    expectedIndexBytes:review.indexBytes,expectedIndexSha256:review.indexSha256,
    expectedApprovalBytes:review.approvalBytes,expectedApprovalSha256:review.approvalSha256,
    async fetchGeometry(url){const n=new URL(url).pathname.split('/').at(-1);
      return new Response(gunzipSync(await readFile(new URL('../assets/civilization/negative1247-v55-eastern-desert-town/'+n+'.gz',import.meta.url))));}
  });
  // Tracked reviewed geometry provides only exact source and receiving contract
  // for this detached test; no scoped historical site/receipt grants authority.
  const catalog={...exact,get:id=>id===original.canonicalId?exact.get(id):ordinary.get(id)};
  assert.equal(sha(json(catalog.get(original.canonicalId).placement)),'bb5aeede700835cc6c0a48eb624ebc119410d0f9ee94642a67ac3535c29eaf95');
  const blueprint=await catalog.loadBlueprint(original.canonicalId,{settlement:'town',version:original.sourceVersion});
  assert.equal(sha(json(blueprint)),original.sourceVersion);
  const overlay=bp=>buildReviewedHearthOverlay(bp,original.sourceVersion,{},buildHearthsDoorSuccessor);
  assert.deepEqual(overlay(blueprint).staticPlacements,blueprint.placements);
  const lots=held.plots.map(({canonicalId,sourceVersion,origin:[x,,z],turns})=>{
    const entry=ordinary.get(canonicalId);assert.equal(entry.sourceVersion,sourceVersion);
    const [w,,d]=entry.dimensions,s=entry.placement.setbacks;
    return [x-s,z-s,x+(turns%2?d:w)+s,z+(turns%2?w:d)+s];
  });
  const inLot=(x,z)=>lots.some(([a,b,c,d])=>x>=a&&z>=b&&x<c&&z<d);
  const otherOwner=(x,y,z)=>Boolean(world.manual14Layer.get([x,y,z])||world.pack5Layer.cell([x,y,z])||world.pack3Runtime?.get([x,y,z]));
  const reservedAt=(x,y,z)=>inLot(x,z)||otherOwner(x,y,z)||(!same([x,y,z],anchorFloor) &&
    (settlementCellProtected(world,x,y,z)||world.edits.has(worldKey(x,y,z))||
     world.base.edits.has(worldKey(x,y,z))||world.getPack2State(x,y,z)!==null));
  const snapshot=()=>readVillagePlacementSave(storage,scope.seed,{includePack3:true});
  const before=snapshot();
  assert.equal(sha(json(before)),expectedBefore);
  const preflightArgs={world,storage,site,catalog,original,beforeSha256:expectedBefore,reviewedParcels:[parcel],reservedAt};
  const proposal={kind:prestigeProposalKind,scope,original,beforeSha256:expectedBefore,pose,approach,road};
  const shared={world,storage,site,catalog,reservedAt,buildHearthsDoorSuccessor:overlay};
  let managedProposal;

  await t.test('managed preflight exposes one pending advisory without writing or accepting caller fill',async()=>{
    const result=await preflightPrestigeParcels(preflightArgs);
    assert.equal(result.state,'reviewed-parcel-preflight',json(result.candidates[0]?.conflicts));
    const row=result.candidates[0];
    assert.deepEqual(row.recessLandingAdvisory,{state:'pending-native-receiver',...exactLanding});
    assert.equal(row.firstExteriorSupportAdvisory,undefined);
    assert.equal(row.earthworkCells,row.writes.foundation.reduce((n,r)=>n+r.toYExclusive-r.fromY,0)+row.writes.cuts.length+1);
    managedProposal=result.proposal;
    assert.equal(managedProposal.approachFill,undefined);
    assert.equal(managedProposal.recessLanding,undefined);
    assert.deepEqual(snapshot(),before);
  });

  await t.test('native mount from managed proposal preserves exact plan and both stage digests; retained lots and cold fixtures confirmed',async()=>{
    const result=await preparePrestigeSettlement({...shared,proposal:managedProposal??proposal});
    assert.equal(result.ok,true,json(result));
    assert.equal(result.planSha256,expectedOutput.plan);assert.equal(sha(result.planBytes),expectedOutput.plan);
    assert.equal(sha(result.placement),expectedOutput.placement);assert.equal(sha(result.paving),expectedOutput.paving);
    assert.ok(consecutiveVillageRoadStages(result.placement,result.paving,scope));
    const placed=openVillagePlacementStage(result.placement,scope).stage;
    const paved=openVillagePlacementStage(result.paving,scope).stage;
    assert.deepEqual(placed.before,before);assert.deepEqual(paved.road,road.cells);
    const {world:cold}=open(paved.staged), plan=JSON.parse(result.planBytes);
    assert.deepEqual(plan.recessLanding,exactLanding);
    assert.equal(cold.get(...lip),BLOCK.STONE);assert.equal(world.get(...lip),BLOCK.AIR);
    for(const {at,state} of [...held.road,...paved.road]) {
      assert.deepEqual(cold.getPack2State(...at),state);assert.equal(cold.base.get(...at),BLOCK.AIR);
    }
    for(const r of blueprint.placements.filter(p=>p.asset==='pack4:030'))
      assert.equal(cold.manual14Layer.get(r.at.map((n,i)=>n+pose.origin[i]))?.asset,r.asset);
    assert.ok(hasWalkableSettlementEntrance(cold,{plan:{entrances:[{at:[-1873,14,-1065],facing:'north'}]},
      approaches:[[...plan.approaches[0],...road.route.slice(1)]]}));
    assert.deepEqual(snapshot(),before);
  });

  await t.test('reserved/edited/deep/cave/blocked lip and wrong portal cannot put a second block or grant an apron',async()=>{
    const low={world,site,catalog,blueprint,canonicalId:original.canonicalId,pose,approach,reservedAt,
      deferredRoad:road,prestige:true,preflight:true};
    const expect=(changes,reason='unverified-porch')=>{
      const r=prepareHillsideReceiver({...low,...changes});assert.equal(r.reason,reason);
      assert.equal(r.inspection?.recessLanding,undefined);assert.deepEqual(snapshot(),before);
    };
    const fake=structuredClone(blueprint);fake.portals.find(p=>p.from==='outside').at=[14,1,2];
    expect({blueprint:fake});
    expect({reservedAt:(...at)=>same(at,lip)||reservedAt(...at)});
    world.edits.set(worldKey(...lip),BLOCK.AIR);
    try{expect({});}finally{world.edits.delete(worldKey(...lip));}
    const get=world.get.bind(world),patch=(at,id)=>{world.get=(...p)=>same(p,at)?id:get(...p);};
    try{patch([-1873,12,-1066],BLOCK.AIR);expect({});patch([-1873,15,-1066],BLOCK.STONE);expect({});}
    finally{delete world.get;}
    const caves=world.base.environmentCaves;
    try{
      world.base.environmentCaves={get:(...a)=>same(a,[-1873,12,-1066])?BLOCK.AIR:caves.get(...a)};
      expect({});
    } finally {world.base.environmentCaves=caves;}
    const unpermitted=await preparePrestigeSettlement({...shared,proposal:{...proposal,approachFill:exactLanding.rows}});
    assert.equal(unpermitted.state,'unverified-paved-route-permit');
    assert.deepEqual(snapshot(),before);
  });
});
