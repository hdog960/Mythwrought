import test from 'node:test';import assert from 'node:assert/strict';import {openPendingTheater,theaterInputs} from '../tools/civilization/paired-theater-frontage.mjs';import {readPreparedAuthoredStageStairs} from '../src/civilization/authored-stage-stair-receiving.mjs';import {tradePlacementTransform,orientedTradeShape} from '../src/civilization/trade-materializer.mjs';import {checkStageStairRoute} from '../tools/civilization/authored-stage-stairs.mjs';import {replayStockGroundedStops} from '../tools/civilization/native-lighthouse-route-replay.mjs';import {BLOCK} from '../src/voxel.mjs';
const builder=process.env.BUILDER;
const source={canonicalId:'r2:theater:enchanted-forest:medium:01',sourceVersion:'4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13',placementContractSha256:'dffc30800730e6aa7634c58391b9bc299ad2fa51ce98f1a6bbee5a2478772fe1',turnContracts:[{turns:0,placementContractSha256:'dffc30800730e6aa7634c58391b9bc299ad2fa51ce98f1a6bbee5a2478772fe1'},{turns:1,placementContractSha256:'918704bc15ad73ed749a7e6dc369816909487f03c00da0645b2d1115b5296864'},{turns:2,placementContractSha256:'3a73730c6cd083fce73a17786bd066ae79ddee07dd5a32d444f664e53edf2c48'},{turns:3,placementContractSha256:'fcd0f19f0a7d4dafca681bd04fbad38ae43fe715027455cfc21895c65b8e8818'}]};
const site={id:'civ:surface-v1:1417612859:1:-2',classification:'village',biome:'enchanted-forest',center:[1087,6,-1163],radius:16,minY:3,maxY:8,bearingSamples:20,surfaceMaterials:[403,404,405],waterSamples:0};
const pose={origin:[1082,8,-1175],turns:3};
test('exact mirrored Whisperroot source-local collision reproducer reaches both original high treads without widening success, absent tread refuses',{skip:!builder},async()=>{
 const {blueprint}=theaterInputs(await openPendingTheater(builder,source),source,site),choices=readPreparedAuthoredStageStairs(blueprint,source.sourceVersion),at=tradePlacementTransform(blueprint,pose);
 assert.equal(choices.length,2);
 for(const choice of choices){
  const [x,y,z]=choice.at,rows=blueprint.voxels.filter(v=>Math.abs(v.x-x)<=3&&Math.abs(v.z-z)<=3&&v.y>=y-2&&v.y<y+4);
  const boxes=rows.flatMap(v=>{const fix=choices.find(c=>String(c.at)===String([v.x,v.y,v.z])),origin=at([v.x,v.y,v.z]);return orientedTradeShape(v.material,fix?.orientation??v.orientation??0,pose.turns,fix?.variant??v.physicalVariant).collisionBoxes.map(b=>({high:fix===choice&&b[1]===.5&&b[4]===1,box:b.map((n,i)=>n+origin[i%3])}));});
  const fixture=all=>({get:()=>BLOCK.AIR,stagedNonblockCollision:q=>all.some(({box:r})=>[0,1,2].every(i=>q[i+3]>r[i]+1e-5&&q[i]<r[i+3]-1e-5))});
  const world=fixture(boxes),points=checkStageStairRoute(world,at,choice,true).forward,compact=points.filter((v,i)=>i===0||i===points.length-1||v[1]!==points[i-1][1]||v[1]!==points[i+1][1]||[0,2].some(a=>Math.abs((v[a]-points[i-1][a])-(points[i+1][a]-v[a]))>.001));
  assert.equal(compact.length,7);const good=replayStockGroundedStops(world,compact,320);assert(good.ok,JSON.stringify(good.inward.blocked??good.outward?.blocked));assert.equal(good.inward.completed.length,7);assert.equal(good.outward.completed.length,7);assert(good.steps>=2);
  for(const v of [...good.inward.completed,...good.outward.completed])assert(Math.abs(v.reached[1]-v.point[1])<=.025);
  const absent=fixture(boxes.filter(b=>!b.high));assert.equal(replayStockGroundedStops(absent,compact,320).ok,false);
  console.log(JSON.stringify({authored:choice.at,actual:at(choice.at),frames:good.frames,steps:good.steps,routeSha256:good.routeSha256}));
 }
});
