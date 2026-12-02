import test from 'node:test';
import assert from 'node:assert/strict';
import {PackedWallCells} from '../src/building-pool/builder-2/packed-wall-cells.mjs';
test('packed ordered role streams, duplicate and disposal',()=>{const s=new PackedWallCells(32,32,32);s.put('roof',31,17,16,'a');s.put('wall',0,0,0,'b');s.put('roof',16,15,31,'b');assert.throws(()=>s.put('roof',31,17,16,'a'),/duplicate/);const m=s.seal();assert.deepEqual([...m[0].cells],[[31,17,16,'a'],[16,15,31,'b']]);assert.deepEqual([...m[1].cells],[[0,0,0,'b']]);assert.equal(s.stats().remainingConstructionOccupancyBytes,0);assert.equal(s.dispose().remainingSourcePayloadBytes,0);assert.throws(()=>[...m[0].cells],/disposed/);});
