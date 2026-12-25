import test from 'node:test';
import assert from 'node:assert/strict';
import {createMountainV8CandidateWorld} from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains} from '../src/civilization/site-discovery.mjs';
import {scanVillageBearingTerrain} from '../src/civilization/settlement-foundation-centers.mjs';
import {planGeneratedTreeClearance} from '../src/civilization/prestige-generated-trees.mjs';
import {hillRefusalOwner,nominateClearHillCenters} from '../tools/civilization/clear-hill-centers.mjs';

// Exact stock numbers of r3:gatehouse:mountain:small:2: 45 by 65, one road gate on each short side.
const contract={dimensions:[45,25,65],setbacks:1,orientations:[0],entrances:[{at:[20,2,64],facing:'south',road:true},{at:[20,2,0],facing:'north',road:true}]};
const landmarks=['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant'];
async function open(seed,rx,rz,reach,biome='mountain'){
 const values=new Map(),storage={get length(){return values.size;},key:i=>[...values.keys()][i]??null,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
 const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,storage,generator:'mythwrought-world-ascension-v120',
  factory:{databases:async()=>[],open(){throw Error('Read-only test must not open IndexedDB');}},locks:{request:(name,{mode},run)=>run({name,mode})},
  allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
 mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true});
 const site=discoverProceduralSettlementSite(world,rx,rz,0);assert.deepEqual([site.classification,site.biome],['village',biome]);
 let terrain=null;if(reach){const scan=scanVillageBearingTerrain(world,site,(x,z)=>readSettlementPlotBearing(world,x,z,site.biome),()=>true,reach);let step=scan.next();while(!step.done)step=scan.next();terrain=step.value;}
 return {world,site,terrain,isReserved:(x,z)=>!settlementRegionContains(rx,rz,x,z)};
}

test('a named landmark stays refused and the refusal now names it',async()=>{
 const {world,terrain,isReserved}=await open(167826651,9,8,64),leaf=[7354,10,6498];
 assert.equal(world.get(...leaf),7);
 assert.deepEqual(planGeneratedTreeClearance(world,{probes:[leaf],reservedAt:()=>false,biome:'mountain'}).reason,'not-source-owned-mountain-tree');
 assert.equal(hillRefusalOwner(world,leaf),'fallenGiant');
 assert.equal(hillRefusalOwner(world,[7372,12,6527]),null,'open ground beside the Village centre has no owner');
 // This Village is crowded: nothing within the window leaves every landmark standing, so nothing is nominated.
 assert.deepEqual(nominateClearHillCenters(world,contract,terrain,{isReserved}).centers,[]);
});

test('a court beside the fill and an old landmark post are named apart from an unknown cell',async()=>{
 const {world}=await open(1417612859,0,6);
 assert.equal(world.get(461,8,4910),0);assert.equal(hillRefusalOwner(world,[461,8,4910]),'beside court');
 assert.equal(world.get(522,9,4873),4);assert.equal(hillRefusalOwner(world,[522,9,4873]),'legacy-landmark');
 assert.equal(planGeneratedTreeClearance(world,{probes:[[522,9,4873]],reservedAt:()=>false,biome:'mountain'}).reason,'unknown-tree-provenance');
});

test('a Forest surface landmark is named, stays refused and is kept clear of nominated ground',async()=>{
 const {world,terrain,isReserved}=await open(1417612859,0,5,96,'enchanted-forest'),pillar=[371,13,4164];
 assert.equal(world.get(...pillar),5);assert.equal(planGeneratedTreeClearance(world,{probes:[pillar],reservedAt:()=>false}).reason,'unknown-tree-provenance');
 assert.equal(hillRefusalOwner(world,pillar),'surface-landmark');
 // Exact stock numbers of r3:gatehouse:enchanted-forest:small:2.
 const wide={dimensions:[75,23,39],setbacks:1,orientations:[0],entrances:[{at:[38,2,38],facing:'south',road:true},{at:[38,2,0],facing:'north',road:true}]};
 const {centers}=nominateClearHillCenters(world,wide,terrain,{isReserved}),[w,,d]=wide.dimensions;assert(centers.length>0);
 for(const [cx,,cz] of centers){const x=cx-Math.floor(w/2),z=cz-Math.floor(d/2);assert(!(pillar[0]>=x-2&&pillar[0]<x+w+2&&pillar[2]>=z-2&&pillar[2]<z+d+2));
  for(let a=x-2;a<x+w+2;a++)for(let b=z-2;b<z+d+2;b++)for(let y=3;y<=27;y+=3)assert(!world.base.surfaceLandmarkReserved(a,y,b),'landmark walk-in '+a+','+b);}
});

test('nominated ground touches no landmark, stays spaced and meets both gates',async()=>{
 const {world,terrain,isReserved}=await open(1518278573,-1,0,64),{centers,refusals}=nominateClearHillCenters(world,contract,terrain,{isReserved,limit:4,spacing:10});
 assert(centers.length>0&&centers.length<=4&&refusals.landmark>0);
 const claimed=new Set(),seen=new Set(),[w,,d]=contract.dimensions;
 for(let x=terrain.startX-8;x<=terrain.startX+terrain.size+8;x+=4)for(let z=terrain.startZ-8;z<=terrain.startZ+terrain.size+8;z+=4){const district=world.base.liveDistrictAt(x,z);if(seen.has(district))continue;seen.add(district);
  for(const kind of landmarks)for(const [a,,b] of district[kind]?.cells??[])claimed.add(a+','+b);}
 for(const [cx,y,cz] of centers){const x=cx-Math.floor(w/2),z=cz-Math.floor(d/2);
  for(let a=x-2;a<x+w+2;a++)for(let b=z-2;b<z+d+2;b++)assert(!claimed.has(a+','+b),'landmark column '+a+','+b);
  for(const {at,facing} of contract.entrances){const ground=readSettlementPlotBearing(world,x+at[0],z+at[2]+(facing==='south'?5:-5),'mountain');assert(ground&&!ground.water&&ground.topY+1<=y+3);}}
 // The first choice needs no ramp: five steps out, natural ground is within the stock one-block steps of the raised floor.
 {const [cx,y,cz]=centers[0],x=cx-Math.floor(w/2),z=cz-Math.floor(d/2);for(const {at,facing} of contract.entrances)assert(readSettlementPlotBearing(world,x+at[0],z+at[2]+(facing==='south'?5:-5),'mountain').topY+1>=y-3);}
 for(const [i,a] of centers.entries())for(const b of centers.slice(i+1))assert(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[2]-b[2]))>=10);
 // A door that would open into thin air is never nominated, and an unreadable landmark source nominates nothing at all.
 const floating={...contract,entrances:contract.entrances.map(e=>({...e,at:[e.at[0],e.at[1]+12,e.at[2]]}))};
 assert.deepEqual(nominateClearHillCenters(world,floating,terrain,{isReserved}).centers,[]);
 const blind={base:new Proxy(world.base,{get:(target,key)=>key==='liveDistrictAt'?()=>({}):typeof target[key]==='function'?target[key].bind(target):target[key]})};
 assert.equal(nominateClearHillCenters(blind,contract,terrain,{isReserved}),null);
});
