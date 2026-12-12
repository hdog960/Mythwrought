import assert from 'node:assert/strict';
import test from 'node:test';
import {VoxelWorld,chunkWindow,meshChunk} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {physicalBodyRegions,runtimeMeshKey,upperOccupancy,UPPER_MIN_Y} from '../src/world-height.mjs';
import {admitUpperGpuBatch,upperGpuStats,UPPER_GPU_OWNERS,UPPER_RESIDENT_BYTES,UPPER_STAGE_BYTES} from '../src/world-height-budget.mjs';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {planVeilreachFlightStream,planVeilreachRetirement} from '../src/veilreach/flight-stream.mjs';
import {openFrontierArchipelago,openFrontierLandform} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {openFrontierHabitat} from '../src/veilreach-expansion/frontier-habitat-survey.mjs';
import {openArchipelagoStructure} from '../src/veilreach-expansion/frontier-archipelago-structures.mjs';
import {openArchipelagoDungeon} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {buildFrontierEncounterModel,planFrontierEncounter} from '../src/veilreach-expansion/frontier-encounters.mjs';
import {createArchipelagoWildlifeModels} from '../src/veilreach-expansion/frontier-archipelago-wildlife.mjs';

const seed=27206;
const natural=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const empty=new Float32Array();
const meshKey=({cx,cz,section})=>runtimeMeshKey(cx,cz,section);
const islandRoute=source=>source.archipelago.islands.map(({x,floor,z})=>[x,floor+1,z]);
const landingRoute=source=>{
  const [{x,floor,z,radius}]=source.archipelago.islands;
  return [[x-radius,floor+1,z],[x-Math.floor(radius/2),floor+1,z],[x,floor+1,z]];
};

test('the production upper stream admits all required owners across seven Frontier scene types',t=>{
  const wildlife=()=>createArchipelagoWildlifeModels().get('frontier-verdant-driftstilt').byteLength;
  const boss=()=>buildFrontierEncounterModel('frontier-cloudwell-rim-resonator').byteLength;
  const scenePlans=[
    ['sparse island',()=>openFrontierLandform(seed,natural,'shore-needle'),landingRoute],
    ['dense archipelago',()=>openFrontierArchipelago(seed,natural,'lattice-sound'),islandRoute],
    ['monumental terrain',()=>openFrontierLandform(seed,natural,'stone-sheets-above-the-bowl'),landingRoute],
    ['native vegetation and creature',()=>openFrontierHabitat(seed,natural,'lattice-sound'),islandRoute,wildlife],
    ['supported structure',()=>openArchipelagoStructure(seed,natural,'whiteglass-reeved-deck'),s=>[s.structure.approach,...s.structure.walk]],
    ['aerial dungeon',()=>openArchipelagoDungeon(seed,natural,'veilreach:cloudwell-sounding-vault'),s=>[
      s.dungeon.approach,...s.dungeon.rooms.filter(room=>!room.optional).map(room=>room.point)]],
    ['boss arena',()=>openFrontierArchipelago(seed,natural,'cloudwell-ring'),
      s=>{const plan=planFrontierEncounter(s,'frontier-cloudwell-rim-resonator');return [plan.anchor,...plan.retreat];},boss]
  ];
  for(const [name,open,points,modelBytes] of scenePlans){
    const source=open(),probe=points(source),chunks=new Map();
    const world=new class extends VoxelWorld{
      upperSourceProfile=source.profile;
      upperNaturalOccupied(key){return source.occupied(key);}
      skyIslandSectionMask(cx,cz,cachedOnly){return source.sectionMask(cx,cz,cachedOnly);}
      naturalAndLandmarkBlock(x,y,z){return y>=UPPER_MIN_Y?source.get(x,y,z):natural.get(x,y,z);}
    }(seed);
    let maxOwners=0,maxUpper=0,maxResidentBytes=0,maxStage=0,uploadBytes=0,swaps=0;
    const work=[];
    for(const [x,feet,z] of probe){
      const pose={x:x+.5,feet,z:z+.5},legacy=chunkWindow(pose.x,pose.z).map(c=>({...c,section:0}));
      const body=new Set(physicalBodyRegions(pose).map(region=>region.key));
      const lowerPlan=planHeightStream(world,pose,legacy);
      const plan=planVeilreachFlightStream(world,pose,lowerPlan,body,null,chunks,[]);
      const wanted=new Set(plan.map(meshKey));
      assert.ok(plan.length<=25,name);
      assert.ok([...body].every(key=>wanted.has(key)),name);
      for(const [key,cell] of chunks)
        if(!wanted.has(key)&&(cell.section===0||!cell.count))chunks.delete(key);
      for(const cell of plan){
        const key=meshKey(cell);
        if(chunks.has(key))continue;
        const start=performance.now();
        const {cx,cz,section}=cell;
        const vertices=section>0&&upperOccupancy(world,key)?meshChunk(world,cx,cz,section):empty;
        const bytes=vertices.byteLength;
        const retiring=planVeilreachRetirement(chunks,wanted,pose,{section,bytes});
        swaps+=retiring.length;
        for(const retired of retiring)chunks.delete(retired);
        const admission=admitUpperGpuBatch(chunks,[{key,section,vertices,water:empty}]);
        chunks.set(key,{section,x:cx,z:cz,count:vertices.length/9,waterCount:0});
        const live=upperGpuStats(chunks);
        maxOwners=Math.max(maxOwners,chunks.size);
        maxUpper=Math.max(maxUpper,live.owners);
        maxResidentBytes=Math.max(maxResidentBytes,live.bytes);
        maxStage=Math.max(maxStage,admission.staged);
        if(bytes){
          uploadBytes+=bytes;
          work.push(performance.now()-start);
        }
      }
    }
    assert.ok(maxOwners<=25&&maxUpper>0&&maxUpper<=UPPER_GPU_OWNERS&&work.length>0,name);
    assert.ok(maxResidentBytes<=UPPER_RESIDENT_BYTES&&maxStage<=UPPER_STAGE_BYTES,name);
    work.sort((a,b)=>a-b);
    const ms=p=>Number(work[Math.ceil(work.length*p)-1].toFixed(3));
    t.diagnostic(JSON.stringify({name,profile:source.profile.sourceVersion,poses:probe.length,maxOwners,maxUpper,maxResidentBytes,
      maxStage,uploadBytes,swaps,modelBytes:modelBytes?.()??0,meshSamples:work.length,meshMs:{p50:ms(.5),p95:ms(.95),p99:ms(.99),max:ms(1)}}));
  }
});
