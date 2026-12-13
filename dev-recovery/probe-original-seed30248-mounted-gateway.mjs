import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, proofFile, stockFile, output, mode] = process.argv.slice(2);
assert.ok(mode===undefined||mode==='--actual-profile');
const actual=mode==='--actual-profile';
const source=pathToFileURL(`${checkout}/src/`);
const proof=JSON.parse(await readFile(proofFile,'utf8'));
const prefix=JSON.parse(await readFile(stockFile,'utf8'));
const {seed,fit,accepted}=proof;
const expectedOriginal='mythwrought-world-ascension-v56';
assert.deepEqual([seed,prefix.seed,prefix.generator],[30248,30248,expectedOriginal]);
assert.ok(accepted&&prefix.forward.ok&&prefix.reverse.ok&&prefix.terrainAndPack2Exact);
const proposal={site:fit.origin,occupied:fit.occupied,artifactEligible:true,naturalThresholds:true};
const registry=await import(new URL('environment-ground.mjs',source));
const generator=actual?registry.WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR:
  registry.WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR;
const gateModule=new URL('world-ascension/aetherwilds-gateway.mjs',source);
const profileModule=new URL('manual-biomes/profile-world.mjs',source);
const selector=`seed===${seed}&&identity.generator===${JSON.stringify(generator)}`;
const gateMarker='seed === GENERATED_AETHERWILDS_GATEWAY_SEED && generatedSite;';
const profileMarker='if(isSurveyedFrontierGenerator(identity.generator)){';
const hooks=actual?null:registerHooks({load(url,context,nextLoad){
  const result=nextLoad(url,context);
  if(url!==gateModule.href&&url!==profileModule.href)return result;
  const code=Buffer.from(result.source).toString();
  if(url===gateModule.href){
    assert.equal(code.split(gateMarker).length,2);
    return {...result,source:code.replace(gateMarker,
      `seed===${seed}&&generator===${JSON.stringify(generator)}?${JSON.stringify(proposal)}:${gateMarker}`)};
  }
  assert.equal(code.split(profileMarker).length,2);
  return {...result,source:code.replace(profileMarker,`if(isSurveyedFrontierGenerator(identity.generator)||(${selector})){`)};
}});
const [{FourRegionWorld,fourRegionProfile},{Pack2LiveWorld},{mountClosedV41Entrance},{planEnvironmentalScenery},
  {createCandidateScene},{newPlayer,stepPlayer},{BLOCK,collides,terrainHeight,raycast},{traverseRetainedDescent},
  {observeAetherwildsPedestal}]=await Promise.all([
  import(profileModule),import(new URL('pack2-world.mjs',source)),import(new URL('forgotten-depths/closed-v41-entrance.mjs',source)),
  import(new URL('nonblock/staged-habitats.mjs',source)),import(new URL('nonblock/candidate-scene.mjs',source)),
  import(new URL('physics.mjs',source)),import(new URL('voxel.mjs',source)),
  import(new URL('living-underworld/retained-switchback-descent-route.mjs',source)),
  import(new URL('world-ascension/aetherwilds-relic-claim.mjs',source)),
]);
hooks?.deregister();
const original=new FourRegionWorld(seed,fourRegionProfile(seed,expectedOriginal));
const candidate=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
assert.deepEqual(candidate.celestialFrontierGate,original.celestialFrontierGate);
assert.deepEqual(candidate.celestialFrontierRavine,original.celestialFrontierRavine);
assert.deepEqual(candidate.generatedDungeonSite,original.generatedDungeonSite);
assert.deepEqual([...candidate.generatedUnderworldCutKeys()],[...original.generatedUnderworldCutKeys()]);
const site=candidate.aetherwildsGatewaySite;
assert.equal(site.id,fit.id);
assert.equal(site.artifactEligible,true);
const live=new Pack2LiveWorld(candidate);
const untouched=JSON.stringify({terrain:live.save(),pack2:live.pack2Snapshot()});
const storage={getItem:()=>null,setItem(){throw Error('Read-only in-memory owner verification');},removeItem(){throw Error('Read-only in-memory owner verification');}};
const world=mountClosedV41Entrance(live,storage);
const spawn=newPlayer(world);
assert.deepEqual([spawn.x,spawn.feet,spawn.z],[prefix.spawn.x,prefix.spawn.feet,prefix.spawn.z]);
const scenes=new Map(), occupied=(...cell)=>Boolean(world.getPack2State(...cell));
let scene;
const deps={storage,voxelPick:(...args)=>raycast(world,...args),
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
world.stagedNonblockCollision=body=>scene?.bodyIntersects(body)??false;
function select(x,feet,z){
  const cx=Math.floor(x/16),cz=Math.floor(z/16),
    section=feet<terrainHeight(Math.floor(x),Math.floor(z),seed)-2?Math.floor(feet/8):null;
  const key=[cx,cz,section].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,
    planEnvironmentalScenery(candidate,cx,cz,{occupied,caveSection:section}),deps));
  scene=scenes.get(key);
}
const cell=({x,feet,z})=>[x,feet,z];
const local=accepted.witness.routes.find(({route})=>route.at(-1).z>site.origin.z).route;
const mouth=accepted.witness.surfaceAccess.projected.route;
assert.deepEqual(prefix.route.at(-1),cell(mouth[0]));
assert.deepEqual(cell(mouth.at(-1)),cell(local[0]));
const {x,y,z}=site.origin;
const route=[...prefix.route,...mouth.slice(1).map(cell),...local.slice(1).map(cell),[x,y+1,z+3],[x,y+1,z+2]];
const pose=([x,feet,z])=>({x,feet,z});
const controller={collides,stepPlayer(world,player,input,seconds){select(player.x,player.feet,player.z);stepPlayer(world,player,input,seconds);}};
function walk(course){
  const [x,feet,z]=course[0];select(x+.5,feet,z+.5);
  return traverseRetainedDescent(world,course.map(pose),controller);
}
const forward=walk(route),reverse=walk(route.toReversed());
assert.equal(JSON.stringify({terrain:live.save(),pack2:live.pack2Snapshot()}),untouched);
let originalRelicRay;
if(forward.ok&&reverse.ok){
  const player={x:x+.5,feet:y+1,z:z+2.5,onGround:true};
  select(player.x,player.feet,player.z);
  const eye=[player.x,player.feet+1.55,player.z];
  const delta=[site.pedestal.x+.5,site.pedestal.y+.5,site.pedestal.z+.5].map((value,index)=>value-eye[index]);
  const length=Math.hypot(...delta);
  originalRelicRay=observeAetherwildsPedestal(world,player,eye,delta.map(value=>value/length),()=>true,()=>0)?.site?.id===site.id;
}
const report={seed,generator,scope:actual?'Actual native new gate and original scenery stock approach':
  'Temporary new-seed mount through original gateway and scenery owners',site,route,
  routeSha256:createHash('sha256').update(JSON.stringify(route)).digest('hex'),forward,reverse,originalRelicRay,
  exactOriginalFrontierAndDungeon:true,terrainAndPack2Exact:true};
if(actual)Object.assign(report,{gateway:site.id,surface:cell(mouth[0]),spawn,nativeForward:forward,nativeBackward:reverse,terrainSaveExact:true});
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,positions:route.length,forward,reverse,originalRelicRay,terrainAndPack2Exact:true}));
if(!(forward.ok&&reverse.ok&&originalRelicRay))process.exitCode=1;
