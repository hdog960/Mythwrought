import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDrainingS48RegionalIndex} from '../src/building-pool/builder-2/draining-regional-index.mjs';
import {readFileSync} from 'node:fs';
const oracle=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-2/session13-index-producer-oracle.json',import.meta.url),'utf8'));
test('draining S48 source enters actual direct index with no retained source payload',()=>{for(const [i,id,cells,bytes,sections] of [[0,'r3:city-wall:snow:large:1',668396,464190,696],[1,'r3:city-wall:mountain:large:3',751360,431820,712]]){const x=buildDrainingS48RegionalIndex(i,oracle.crates.find(c=>c.id===id));try{assert.equal(x.stats.verifiedCells,cells);assert.equal(x.stats.backingBytes,bytes);assert.equal(x.stats.sectionCount,sections);assert.equal(x.stats.packedSourceAfterAdmission.remainingSourcePayloadBytes,0);assert.equal(x.stats.sidecar.remainingOccupancyBytes,0);assert.equal(x.stats.remainingIntervalCapacityBytes,0);}finally{assert.equal(x.dispose(),0);}}});
