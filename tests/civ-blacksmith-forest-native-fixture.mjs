import fs from 'node:fs';import assert from 'node:assert/strict';import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';import {mountSettlementConstruction,originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';import {placeHouse} from '../src/civilization/hearth-materializer.mjs';import {familyForgeCandidates} from '../src/civilization/original-blacksmith-family-candidates.mjs';import {inspectOriginalBlacksmithWorkplace} from '../src/civilization/original-blacksmith-workplace.mjs';import {openPinnedBuilderSources,readPinnedBlueprint} from '../tools/civilization/pinned-builder-sources.mjs';import {tradePlacementTransform} from '../src/civilization/trade-materializer.mjs';const f=await openPinnedBuilderSources('D:/Mythwrought-Builder-Pinned-Theater-DotReview');let results=[];
for(const c of familyForgeCandidates.filter(c=>c.deck==='full-wood')){
 try{const {blueprint:b}=await readPinnedBlueprint(f.inherited,f.sources.get(c.canonicalId));const rows=originalModuleStaticPlacements(b,c.sourceVersion),origin=c.size==="medium"?[70,12,70]:[10,8,10],world=new Pack2LiveWorld(new FourRegionWorld(1417612859,fourRegionProfile(1417612859,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR))),mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};const plan={...c,origin,foundation:[],foundationCells:0,turns:0};const at=tradePlacementTransform({extents:{x:b.envelope.width,z:b.envelope.depth}},plan);
 // This is a controlled native fixture foundation, not a settlement/site qualification.
 for(let x=0;x<b.envelope.width;x++)for(let z=0;z<b.envelope.depth;z++){world.set(...at([x,-1,z]),BLOCK.STONE);for(let y=0;y<b.envelope.height;y++){const p=at([x,y,z]);if(world.get(...p)!==BLOCK.AIR)world.set(...p,BLOCK.AIR);}}
 const layers=mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:rows.some(x=>x.asset.startsWith('pack3:'))});
 placeHouse(world,layers,{staticPlacements:rows,doors:[],extents:{x:b.envelope.width,z:b.envelope.depth}},plan,at,[]);
 const course=inspectOriginalBlacksmithWorkplace(world,b,plan);assert(course,'actual mounted smith course refused');
 const anvil=course.anvil,deck=[anvil[0],anvil[1]-1,anvil[2]];assert.equal(world.get(...deck),59);assert.equal(world.getPack2State(...deck).id,59);assert(course.route.every(p=>!collides(world,...p)&&collides(world,p[0],p[1]-.002,p[2])));
 const support=world.getPack2State(...deck);const removed=world.set(...deck,BLOCK.AIR);assert(removed&&world.get(...deck)!==59,'scratch support deletion failed');assert.equal(inspectOriginalBlacksmithWorkplace(world,b,plan),null,'missing support wrongly passes');results.push({id:c.canonicalId,ok:true,removedSupportRefused:true,routePoints:course.route.length,course,support,staticCells:rows.length,hold:'native site/road, workday, trade, restock, Save/cold not yet verified'});
 }catch(e){results.push({id:c.canonicalId,ok:false,error:e.message,stack:e.stack});}
}
fs.writeFileSync(process.argv[2]??'forest-native-fixture-experiment.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({id,ok,error,routePoints,staticCells})=>({id,ok,error,routePoints,staticCells})),null,2));

import {Pack2LiveWorld} from '../src/pack2-world.mjs';


import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR} from '../src/environment-ground.mjs';





assert(results.every(x=>x.ok),'Forest mounted variant failed');
