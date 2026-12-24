import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalInstitutionPlacement} from '../src/civilization/original-institution.mjs';
import {planInstitutionHillCuts,authorizeOrdinaryInstitutionHill,prepareOrdinaryInstitutionHill,rederiveOrdinaryInstitutionHill,ordinaryInstitutionHillProbeCeiling,readOrdinaryInstitutionHillTreeProbe} from '../src/civilization/ordinary-theater-hill.mjs';

test('ordinary institution hill authorizes exact source and authored contract only; owned terrain and forged receipts cannot enter',async()=>{
 const blueprint={schema:'mythwrought.building-pool.roadmap-4b.v1',id:'r4:library:enchanted-forest:medium:01',
   type:'library',biome:'enchanted-forest',bounds:[3,4,3],dependencies:[],
   openings:[{kind:'entrance',facing:'north',at:[1,1,0]}],navigation:[{mode:'walk',at:[1,1,0]}],
   cells:[{role:'foundation',at:[1,0,0],asset:'live:wood'}]};
 const sourceVersion=createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
 const {placement:contract}=originalInstitutionPlacement(blueprint,sourceVersion);
 const site={id:'exact',classification:'village',biome:blueprint.biome},generator='mythwrought-world-ascension-v120';
 assert.ok(await authorizeOrdinaryInstitutionHill(site,blueprint,contract));
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...blueprint,navigation:[]},contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,setbacks:2}),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,classification:'town'},blueprint,contract),null);
 const world={seed:1,base:{generationProfile:{generator},edits:new Map([['2,2,2',1]])}};
 const req={scope:{site:site.id,seed:1,generator},before:'{}',site,blueprint,contract,
   pose:{origin:[0,1,0],turns:0},probes:[],reservedAt:()=>false,current:()=>true};
 assert.match((await prepareOrdinaryInstitutionHill(world,req)).reason,/unverified-pristine/);
 assert.equal(rederiveOrdinaryInstitutionHill({schema:'ordinary-institution-native-hill-v1'},world,req),null);
});

test('actual Forest Library protrusion is removable turf, while reservation and depth remain hard checks',async()=>{
 const {FourRegionWorld,fourRegionProfile}=await import('../src/manual-biomes/profile-world.mjs');
 const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
 const {mountSettlementConstruction}=await import('../src/civilization/settlement-materializer.mjs');
 const seed=1417612859,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120'))),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const at=[-299,10,1145], [x,y,z]=at, opts={x,y,z,width:1,depth:1,height:1,current:()=>true,reservedAt:()=>false};
 assert.equal(world.get(...at),405);
 const cut=planInstitutionHillCuts(world,opts);
 assert.ok(cut.ok,JSON.stringify(cut));
 assert.deepEqual(cut.cuts.find(c=>String(c.at)===String(at)),{at,material:405});
 assert.equal(planInstitutionHillCuts(world,{...opts,reservedAt:(...p)=>String(p)===String(at)}).reason,'reserved');
 assert.equal(planInstitutionHillCuts({get:(a,b,c)=>a===x&&b===y+5&&c===z?405:0},{...opts,height:6}).reason,'institution-cut-depth');
 assert.equal(planInstitutionHillCuts({get:(a,b,c)=>c===z&&b===y&&a===x?405:c===z&&b===y&&a===x+1?76:0},{...opts}).reason,'water-halo');
 assert.equal(world.get(...at),405);
});
test('an unrelated reserved intermediate cannot borrow the natural road start exception',async()=>{
 const {institutionRoadIntermediatesClear:clear}=await import('../tools/civilization/rank-local-road-outlets.mjs');
 const route=[[-292,10,1145],[-292,10,1144],[-293,10,1144],[-294,10,1144]];
 const legal=(reserved)=>(x,y,z)=>String([x,y+1,z])!==String(reserved);
 assert.equal(clear(route,legal(route[0])),true);
 assert.equal(clear(route,legal(route[2])),false);
});test('Temperate institution brush accepts only exact sources, not towns or foreign biomes',async()=>{
 const blueprint={schema:'mythwrought.building-pool.roadmap-4b.v1',id:'r4:schoolhouse:temperate:medium:01',
   type:'schoolhouse',biome:'temperate',bounds:[3,4,3],dependencies:[],
   openings:[{kind:'entrance',facing:'north',at:[1,1,0]}],navigation:[{mode:'walk',at:[1,1,0]}],
   cells:[{role:'foundation',at:[1,0,0],asset:'live:wood'}]};
 const sourceVersion=createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
 const {placement:contract}=originalInstitutionPlacement(blueprint,sourceVersion);
 const site={id:'civ:surface-v1:1:0:0',classification:'village',biome:'temperate'};
 assert.ok(await authorizeOrdinaryInstitutionHill(site,blueprint,contract));
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...blueprint,rooms:[]},contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,biome:'snow'},blueprint,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,classification:'town'},blueprint,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,{...contract,maxFoundationDepth:10}),null);
 const world={seed:1,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'},edits:new Map([['1,1,1',1]])}};
 const r=await prepareOrdinaryInstitutionHill(world,{scope:{site:site.id,seed:1,generator:'mythwrought-world-ascension-v120'},before:'{}',site,blueprint,contract,pose:{origin:[0,2,0],turns:0},probes:[],reservedAt:()=>false,current:()=>true});
 assert.match(r.reason,/unverified-pristine/);
});

test('ordinary road lane ignores untouched above-body canopy, but detects lower tree obstruction',()=>{
 const pose={origin:[-4325,6,-1976],turns:0},contract={dimensions:[43,15,40],entrances:[{at:[20,2,1],facing:'north'}],orientations:[0]};
 const [x,z]=[-4305,-1981],high=[x,17,z].join(','),low=[x,9,z].join(','),ground=[x,5,z].join(',');
 const cells=new Map([[high,7],[ground,1]]);const world={get:(...a)=>cells.get(a.join(','))??0};
 assert(ordinaryInstitutionHillProbeCeiling(contract,pose,x,z)<17);
 assert.equal(readOrdinaryInstitutionHillTreeProbe(world,'temperate',contract,pose,x,z),null);
 assert.equal(cells.get(high),7);
 cells.set(low,4);
 assert.deepEqual(readOrdinaryInstitutionHillTreeProbe(world,'temperate',contract,pose,x,z),[x,9,z]);
 for(const protectedMaterial of [76,30]){
  cells.set(low,protectedMaterial);
  assert.equal(readOrdinaryInstitutionHillTreeProbe(world,'temperate',contract,pose,x,z),null);
  assert.equal(cells.get(low),protectedMaterial);
 }
 assert.equal(ordinaryInstitutionHillProbeCeiling(contract,pose,x,-1976),20);
 assert.equal(ordinaryInstitutionHillProbeCeiling(contract,pose,0,0),null);
});
test('actual Mountain school flower is cut as an authenticated pair, never when either cell is reserved',async()=>{
 const {FourRegionWorld,fourRegionProfile}=await import('../src/manual-biomes/profile-world.mjs');
 const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
 const {mountSettlementConstruction}=await import('../src/civilization/settlement-materializer.mjs');
 const seed=1417612859,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120'))),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const stem=[-5878,14,5108], bloom=[-5878,15,5108], [x,y,z]=stem;
 assert.deepEqual([world.get(...stem),world.get(...bloom)],[507,508]);
 const opts={x,y,z,width:1,depth:1,height:2,current:()=>true,reservedAt:()=>false};
 const cut=planInstitutionHillCuts(world,opts);
 assert.ok(cut.ok,JSON.stringify(cut));
 assert.deepEqual(cut.cuts.filter(c=>String(c.at)===String(stem)||String(c.at)===String(bloom)),[{at:stem,material:507},{at:bloom,material:508}]);
 for(const at of [stem,bloom])assert.equal(planInstitutionHillCuts(world,{...opts,reservedAt:(...p)=>String(p)===String(at)}).ok,false);
 assert.deepEqual([world.get(...stem),world.get(...bloom)],[507,508]);
});

test('exact Alpha large Town institution can use the stock hill issuer, without opening city or foreign source access',async()=>{
 const {readFileSync}=await import('node:fs');
 const v='d387c3a7374004704549f278d822bda8ee06c6dec8fc482a1d5f4562db562e1b';
 const bp=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-enchanted-forest-large-01/'+v+'.json',import.meta.url)));
 const {placement:contract}=originalInstitutionPlacement(bp,v);
 const site={id:'civ:surface-v1:1417612859:-3:-3',classification:'town',biome:'enchanted-forest'};
 assert.ok(await authorizeOrdinaryInstitutionHill(site,bp,contract));
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,classification:'city'},bp,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...site,biome:'mountain'},bp,contract),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,bp,{...contract,sourceVersion:'0'.repeat(64)}),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(site,{...bp,cells:[]},contract),null);
});

 test('Forest tall institution reads both separated generated canopies inside exact footprint, without widening lane or clearance ownership',async()=>{
 const {readOrdinaryInstitutionHillTreeProbes}=await import('../src/civilization/ordinary-theater-hill.mjs');
 const pose={origin:[-1937,10,-2702],turns:0},contract={dimensions:[35,24,29],entrances:[{at:[17,1,0],facing:'north'}],orientations:[0]};
 const x=-1903,z=-2678,canopy=new Set([13,14,15,30]);const w={get:(a,b,c)=>a===x&&c===z&&canopy.has(b)?409:0};
 assert.deepEqual(readOrdinaryInstitutionHillTreeProbes(w,'enchanted-forest',contract,pose,x,z),[[x,30,z],[x,15,z]]);
 assert.deepEqual(readOrdinaryInstitutionHillTreeProbes(w,'enchanted-forest',contract,pose,x+50,z),[]);
 assert.deepEqual(readOrdinaryInstitutionHillTreeProbes(w,'mountain',contract,pose,x,z),[]);
 });

// The candidate planner only proposes alternative centers; independent native issuer retains full protection and the existing lot deadline.
test('wide institution with no stock flat center tries bounded deterministic shifts without reserving a blocked center',async()=>{const {ordinaryInstitutionHillCenters}=await import('../src/civilization/ordinary-theater-hill.mjs');const rows=ordinaryInstitutionHillCenters([0,8,0],[],{outsideSearch:(x,z)=>x===-16||Math.abs(x)>20||Math.abs(z)>20});assert.deepEqual(rows.slice(0,4),[[0,8,0],[16,8,0],[0,8,-16],[0,8,16]]);assert(rows.every(([x,,z])=>Math.abs(x)<=20&&Math.abs(z)<=20&&x!==-16));assert.equal(new Set(rows.map(([x,,z])=>x+','+z)).size,rows.length);assert.deepEqual(ordinaryInstitutionHillCenters([0,8,0],[[0,8,0]])[0],[0,8,0]);assert.equal(ordinaryInstitutionHillCenters([0,8,0],[],{outsideSearch:()=>true}).length,0);});
