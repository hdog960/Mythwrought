import {createManual14Layer} from '../src/builder-assets/manual14-layer.mjs';import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';import {resolveManualFivePackAsset} from '../src/builder-assets/manual-five-pack.mjs';import {BLOCK} from '../src/voxel.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {readReviewedGeneralStore} from '../src/civilization/ordinary-reviewed-general-store.mjs';
import {reviewedGeneralStoreWares} from '../src/civilization/original-shop-wares.mjs';
import {deliveryStockForPolicy,merchantRestockQuantity} from '../src/age-of-discovery/commerce-settlement.mjs';
import {matchesServiceFloor} from '../src/civilization/grounded-service-visit.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
import {reviewedCurioStackDescriptor,getShopFixture,shopBoxMesh} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {pack5FloorSupports} from '../src/block-packs/pack-5/fixture.mjs';
test('exact approved daily goods buy120 sell80 and stock8 only after a new completed shift; no generic source claims',async()=>{
 for(const s of generalStoreSources.filter(s=>!s.category)){const d=deliveryStockForPolicy(s.stockPolicyRevision),ware=reviewedGeneralStoreWares.find(w=>w.canonicalId===s.canonicalId);
  assert.deepEqual(d,{canonicalId:s.canonicalId,itemId:s.itemId,capacity:8,dailyTopUp:true});assert.equal(ware.item.id,s.itemId);
  const terms={...redwashTerms,itemId:d.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:7,revision:0,quantity:1};
  assert.equal(priceQuote({...terms,side:'buy'},()=>true).unitUnits,120);
  assert.equal(priceQuote({...terms,side:'sell'},()=>true).unitUnits,80);
  assert.equal(merchantRestockQuantity(terms,0,0,0),0);
  assert.equal(merchantRestockQuantity(terms,0,0,1),8);
  assert.equal(merchantRestockQuantity(terms,3,1,1),0);
  assert.equal(merchantRestockQuantity(terms,3,1,2),5);
  assert.equal(await prepareReviewedGeneralStore({id:s.canonicalId,category:'general-store',biome:s.biome,size:'small'},s.sourceVersion),null);
 }
 assert.equal(await readReviewedGeneralStore({},null,[],null,()=>false),null);
});
test('Desert bookshops keep the existing bookseller stock: one travel volume for each finished workday, never a daily top-up',async()=>{
 const shops=generalStoreSources.filter(s=>s.category==='bookshop');assert.deepEqual(shops.map(s=>[s.canonicalId,s.category,s.occupation]),[['r2:bookshop:desert:small:01','bookshop','bookseller'],['r2:bookshop:desert:small:04','bookshop','bookseller'],
  ['r2:bookshop:desert:large:04','bookshop','bookseller']]);
 const existing=deliveryStockForPolicy('adventure:ad6:ochreprint-workday-v1');
 for(const s of shops){const d=deliveryStockForPolicy(s.stockPolicyRevision);assert.deepEqual(d,{...existing,canonicalId:s.canonicalId});assert.equal(d.itemId,s.itemId);
  const terms={...redwashTerms,itemId:d.itemId,merchantId:s.canonicalId,stockCapacity:8,stockPolicyRevision:s.stockPolicyRevision,stock:1,revision:0,quantity:1};
  assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).unitUnits),[120,80]);
  assert.deepEqual([[0,0,0],[0,0,1],[0,1,2],[3,7,8],[0,8,9]].map(row=>merchantRestockQuantity(terms,...row)),[0,1,1,1,0]);
  assert.equal(await prepareReviewedGeneralStore({id:s.canonicalId,category:'general-store',biome:s.biome,size:'small'},s.sourceVersion),null);
 }
});
test('a shop floor may join its two authored materials, and still refuses any other',()=>{
 let floor=59;const world={get:()=>floor},either=[59,{asset:'pack1:005',variant:'lower'}];
 assert(matchesServiceFloor(world,[1,2,1],either));floor=4;assert(!matchesServiceFloor(world,[1,2,1],either));
 world.manual14Layer={get:()=>({asset:'pack1:005',variant:'lower'})};assert(matchesServiceFloor(world,[1,2,1],either));assert(!matchesServiceFloor(world,[1,2,1],59));
});
test('mixed Festival counter and Curio upper retain both original geometries and real contact at four rotations',()=>{
 const d=reviewedCurioStackDescriptor(true);assert.equal(d.symbolicId,'pack5:086');assert.equal(d.variant,'festival-curio-stack');
 const base=getShopFixture('pack5:086','festival-fascia'),top=getShopFixture('pack5:087','curio-arcade');
 assert.deepEqual(d.parts[0].boxes.slice(0,base.parts[0].boxes.length),base.parts[0].boxes);
 assert.deepEqual(d.parts[1].boxes.slice(0,top.parts[0].boxes.length),top.parts[0].boxes);
 for(let r=0;r<4;r++){assert.deepEqual(pack5FloorSupports(d,r),[[0,-1,0]]);assert.equal(shopBoxMesh(d,{rotation:r}).vertexCount,1656);}
});

test('front stock fixture has four real physical top contacts directly below the creator-approved oak lantern support',()=>{
 const wood=new Set(),world={seed:42,get(x,y,z){return y===1&&(x===2||x===9)&&z===3?BLOCK.STONE:wood.has([x,y,z].join(','))?BLOCK.WOOD:BLOCK.AIR;}};
 const pack=createPack5ConstructionLayer(world);world.pack5Layer=pack;const manual=createManual14Layer(world);world.manual14Layer=manual;
 for(const [x,asset,variant] of [[2,'pack5:087','curio-arcade-stack'],[9,'pack5:086','festival-curio-stack']]){
  assert(pack.place(asset,[x,2,3],2,variant).ok);const geometry=resolveManualFivePackAsset(asset,{variant,orientation:2});
  assert.equal(geometry.collisionBoxes.filter(b=>b[4]===2&&b[1]>=1.95&&b[3]-b[0]>.07&&b[5]-b[2]>.07).length,4);
  const lantern={at:[x,5,3],asset:'pack4:037',numericId:167,orientation:0};
  assert.throws(()=>manual.placeMany([lantern]),/Missing certified structural mount/);wood.add([x,4,3].join(','));
  assert.equal(manual.placeMany([lantern]),1);assert.equal(manual.get(lantern.at).numericId,167);
 }
});
import {biome130Block} from '../src/biome130-registry.mjs';
test('a medium Exchange lantern stands on two oak blocks over the mounted stack, or on one over its solid authored office wall',()=>{
 assert.deepEqual(generalStoreSources.filter(s=>s.size==='medium'&&!s.category).map(s=>[s.canonicalId,s.itemId,s.lanternWall,s.lanternSupports]),
  [['r2:general-store:desert:medium:01','artifice:material:dried-produce','biome130:091',[[2,6,3],[13,6,3]]],['r2:general-store:mountain:medium:01','artifice:material:mountain-provisions','pack1:005',[[2,6,3],[13,6,3]]]]);
 const wood=new Set(),adobe=biome130Block('biome130:091').blockId,world={seed:42,get(x,y,z){return y===1&&x===2&&z===3?BLOCK.STONE:x===13&&z===3&&y<=4?adobe:wood.has([x,y,z].join(','))?BLOCK.WOOD:BLOCK.AIR;}};
 const pack=createPack5ConstructionLayer(world);world.pack5Layer=pack;const manual=createManual14Layer(world);world.manual14Layer=manual;
 assert(pack.place('pack5:087',[2,2,3],3,'curio-arcade-stack').ok);
 for(const [x,post] of [[2,[4,5]],[13,[5]]]){const lantern={at:[x,6,3],asset:'pack4:037',numericId:167,orientation:0};
  for(const y of post){assert.throws(()=>manual.placeMany([lantern]),/Missing certified structural mount/);wood.add([x,y,3].join(','));}
  assert.equal(manual.placeMany([lantern]),1);}
});

import {reviewedGeneralStoreStreet} from '../src/civilization/ordinary-reviewed-general-store.mjs';
import {groundCell} from '../src/block-packs/pack-2/ground.mjs';
test('merchant road uses actual Highcrag full mounted floor and stock entrance and rejects blocked or foreign pavers',()=>{
 const source=generalStoreSources[1],plot={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,origin:[4856,9,8170],turns:0};
 const scope={site:'civ:surface-v1:1518278573:6:10',seed:1518278573},cobble=groundCell(71,0);
 const keys=new Set(['4862,9,8168','4862,9,8167']),foreign=new Set();let closed=false;
 const world={seed:scope.seed,get(x,y,z){if(closed&&x===4862&&z===8170&&y>=11&&y<=12)return BLOCK.STONE;
  if(keys.has([x,y,z].join(',')))return 71;return y<=9?BLOCK.STONE:BLOCK.AIR;},
  getPack2State(...at){const k=at.join(',');return keys.has(k)&&!foreign.has(k)?cobble:null;}};
 const layer=createManual14Layer(world);world.manual14Layer=layer;world.manual14Collision=layer.collision;
 const slab=resolveManualFivePackAsset('pack1:005',{variant:'lower',orientation:0});
 layer.placeMany([8170,8171].map(z=>({asset:'pack1:005',numericId:slab.numericId,variant:'lower',orientation:0,at:[4862,10,z]})));
 assert.equal(reviewedGeneralStoreStreet(world,scope,plot,[...keys]),true);
 closed=true;assert.equal(reviewedGeneralStoreStreet(world,scope,plot,[...keys]),false);closed=false;
 layer.remove([4862,10,8170]);layer.remove([4862,10,8171]);
 layer.placeMany([8170,8171].map(z=>({asset:'pack1:007',numericId:15,orientation:0,at:[4862,10,z]})));
 assert.equal(reviewedGeneralStoreStreet(world,scope,plot,[...keys]),true);
 assert.equal(reviewedGeneralStoreStreet(world,scope,{...plot,sourceVersion:'0'.repeat(64)},[...keys]),false);
 keys.clear();assert.equal(reviewedGeneralStoreStreet(world,scope,plot,['4862,9,8168','4862,9,8167']),false);
});