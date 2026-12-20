import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {createBuildingCatalog} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {review} from '../assets/civilization/seed180-snow/review.mjs';
import {openReviewedBoundedSettlementCatalog} from '../src/civilization/bounded-building-source.mjs';
import {readVillagePlacementSave,villagePlacementSaveKeys} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite} from '../src/civilization/site-discovery.mjs';
import {BLOCK,baseBlock} from '../src/voxel.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const source={canonicalId:'r1:greenhouse:snow:small:001',
  sourceVersion:'8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd',
  placementContractSha256:'29166787d39caf383db1d5bf920956a8a86a745c45f3da62a472f11261eb547c'};

// Synthetic depression under the exact frozen original. Real catalog, brush,
// protection, bearing, approach physics and paving. No save or staged output.
function fixture(catalog,obstacle) {
  const seed=-1763390187, district={trees:[],get:(_x,_y,_z,legacy)=>legacy};
  const pit=(x,z)=>x>=2747&&x<=2755&&z>=1143&&z<=1147;
  const get=(x,y,z)=>obstacle==='water'&&x===2738&&y===18&&z===1142?76:
    y<=(pit(x,z)?10:18)?BLOCK.STONE:BLOCK.AIR;
  const base={seed,edits:new Map(),generationProfile:{generator:'mythwrought-world-ascension-v120'},
    naturalUnderworldCutAt:()=>false,environmentCaves:{get:()=>undefined},shatteredPeaksTerraceTopY:()=>undefined,
    shatteredPeaksDiscoveryReserves:()=>false,liveDistrictAt:()=>district,naturalAndLandmarkBlock:get,
    surfaceLandmarkReserved:(x,y,z)=>obstacle==='protected'&&x===2753&&y===17&&z===1144,
    legacyBlockAt:(x,y,z)=>baseBlock(x,y,z,seed)};
  const world={base,seed,get,edits:base.edits,pack2Cells:new Map(),getPack2State:(...at)=>get(...at)===76?{id:76,source:true}:null,
    pack2Snapshot:()=>({cells:[]}),save:()=>({edits:[],control:true})};
  const key=villagePlacementSaveKeys(seed).base[0];
  const storage={getItem:k=>k===key?JSON.stringify(world.save()):null,
    setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('remove')};
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const beforeSha256=hash(readVillagePlacementSave(storage,seed,{includePack3:true}));
  const site=discoverProceduralSettlementSite(world,3,1);
  return {catalog,world,storage,site,source,siteSha256:hash(site),beforeSha256,
    bounds:{radius:1,maxColumns:1024,targetScores:4,maxChecks:4},
    buildHearthsDoorSuccessor:()=>assert.fail('a hill preview cannot stage a placement')};
}

test('ordinary ranking reaches a bounded unsigned hill only after shallow refusal and respects owner and water exclusions',async t=>{
  const {catalog}=await openReviewedBoundedSettlementCatalog('http://localhost/snow-source/',{
    createBuildingCatalog,expectedScope:review.scope,expectedBuilderHead:review.builderHead,
    expectedIndexBytes:review.indexBytes,expectedIndexSha256:review.indexSha256,
    expectedApprovalBytes:review.approvalBytes,expectedApprovalSha256:review.approvalSha256,
    async fetchGeometry(url){
      const file=new URL(url).pathname.split('/').at(-1);
      return new Response(gunzipSync(await readFile(new URL('../assets/civilization/seed180-snow/'+file+'.gz',import.meta.url))));
    }});
  const input=fixture(catalog);
  const result=await planInitialPrestigeFrontage(input);
  assert.equal(result.state,'hill-proposal-needs-independent-review',JSON.stringify(result.metrics));
  assert.equal(result.ok,false);
  assert.equal(result.pair,undefined);
  const p=result.hillPreview;
  assert.equal(p.grantsAuthority,false);
  assert.equal(p.checkedContacts,303);
  assert.equal(p.brush.edits.length,360);
  assert.ok(p.brush.edits.every(e=>input.world.get(...e.at)===BLOCK.AIR));
  assert.ok(p.road.cells.length>0&&p.walk.forward.ok&&p.walk.reverse.ok);
  t.diagnostic(JSON.stringify({terrain:'synthetic',contacts:p.checkedContacts,work:p.brush.work,
    approach:p.approach,road:p.road.route,cobbles:p.road.cells.length,
    inward:p.walk.forward.ok,outward:p.walk.reverse.ok,previewSha256:hash(p)}));
  assert.equal(result.metrics.scored,0);
  assert.ok(result.metrics.brush.deepSamples>0);
  assert.equal(result.metrics.sampleSurvivors,0);
  assert.equal(result.metrics.brush.attempts.length,1);
  assert.equal(result.metrics.brush.attempts[0].proposalSha256,hash(p));
  assert.equal(input.beforeSha256,hash(readVillagePlacementSave(input.storage,input.world.seed,{includePack3:true})));
  for(const obstacle of ['protected','water']){
    const refusal=await planInitialPrestigeFrontage(fixture(catalog,obstacle));
    assert.equal(refusal.state,'no-verified-frontage-within-bounds',obstacle+' '+JSON.stringify(refusal.metrics.brush));
    if(obstacle==='water')assert.ok(refusal.metrics.brush.blocked.some(({conflict})=>
      conflict.reason==='water-or-unknown-halo'&&conflict.at[0]===2739&&conflict.column[0]===2738));
    else assert.ok(refusal.metrics.brush.attempts.some(row=>row.reason==='protected-fill'));
    assert.equal(refusal.hillPreview,undefined);
    assert.equal(refusal.pair,undefined);
  }
});
