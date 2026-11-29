import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ownerIndex} from '../src/building-pool/builder-a/ownership.mjs';
const ledger=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-a/allocation.json',import.meta.url),'utf8'));
test('allocation matches original quota tuples without claiming vacancy',()=>{const counts=[0,0,0,0],seen=new Set();for(const lane of ledger.lanes){const lc=[0,0,0,0];for(const cat of lane.categories){const cc=[0,0,0,0],a=[];for(const biome of ledger.biomes)for(const size of ledger.sizes)for(let ordinal=1;ordinal<=cat.maxOrdinal;ordinal++){const key=JSON.stringify([lane.lane,cat.category,biome,size,ordinal]);assert(!seen.has(key));seen.add(key);const owner=ownerIndex(biome,size,ordinal,cat.maxOrdinal);counts[owner]++;lc[owner]++;cc[owner]++;if(owner===0)a.push([biome,size,ordinal]);}assert.deepEqual(cc,cat.counts);assert.deepEqual(a,cat.builderA);assert.equal(cc.reduce((x,y)=>x+y,0),cat.total);}assert.deepEqual(lc,lane.counts);}assert.equal(seen.size,3030);assert.deepEqual(counts,[759,759,768,744]);});
test('reject unresolved manifest slot values',()=>{for(const args of [['bogus','small',1,4],['temperate','bogus',1,4],['temperate','small',0,4],['temperate','small',5,4],['temperate','small',1.5,4],['temperate','small',1,0]])assert.throws(()=>ownerIndex(...args),RangeError);});
