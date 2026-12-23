import test from'node:test';import assert from'node:assert/strict';import{openOrdinaryDesertAnimalShelter}from'../src/civilization/ordinary-desert-village.mjs';import{originalRegionalStableShelters}from'../src/civilization/original-stable-shelters.mjs';import{BLOCK}from'../src/voxel.mjs';import{getSpecies}from'../src/mobs/species.mjs';
const row=originalRegionalStableShelters.find(r=>r.canonicalId==='r1:stable:desert:small:004'),plot={canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,turns:0,origin:[100,10,200]},[ox,oy,oz]=plot.origin;
test('ordinary Desert Village uses exact prior regional shelter evaluator, not null; wrong source/class/current and missing canopy refuse',()=>{
 const blocks=new Map();for(const [x,z,y] of row.columns){blocks.set([ox+x,oy,oz+z].join(),BLOCK.STONE);blocks.set([ox+x,oy+y,oz+z].join(),BLOCK.WOOD);}const world={get:(...p)=>blocks.get(p.join())??BLOCK.AIR},query={grounded:()=>true},mob={species:getSpecies('cow'),position:[ox+3.5,oy+1,oz+5.5]},ports={world,plots:[plot],isCurrent:()=>true,classification:'village'};
 const reader=openOrdinaryDesertAnimalShelter(ports);assert.deepEqual(reader(mob,query),{id:row.canonicalId,label:row.label});
 assert.equal(openOrdinaryDesertAnimalShelter({...ports,plots:[{...plot,sourceVersion:'a'.repeat(64)}]}),null);
 assert.equal(openOrdinaryDesertAnimalShelter({...ports,classification:'city'}),null);
 assert.equal(openOrdinaryDesertAnimalShelter({...ports,isCurrent:()=>false})(mob,query),null);
 assert.equal(reader({...mob,position:[ox+3.5,oy+2,oz+5.5]},query),null);assert.equal(reader(mob,{grounded:()=>false}),null);
 const cover=row.columns.find(([x,z])=>x===3&&z===5);blocks.delete([ox+3,oy+cover[2],oz+5].join());assert.equal(reader(mob,query),null);
});