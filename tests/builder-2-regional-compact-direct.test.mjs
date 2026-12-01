import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDirectRegionalIndex} from '../src/building-pool/builder-2/regional-direct-index.mjs';
const bp={id:'r3:city-wall:snow:large:1',modules:[{role:'roof',cells:[[-1,15,-1,'pack3:023']]},{role:'wall',cells:[[-1,16,-1,'biome130:094'],[0,15,0,'pack1:002']]}]},plan={path:[[0,0],[0,4],[4,4]]};
test('compact occupancy wired into direct index',()=>{const x=buildDirectRegionalIndex(bp,plan,{});assert.equal(x.stats.sourceCells,3);assert.equal(x.stats.verifiedCells,3);assert.equal(x.stats.sidecar.yielded,3);assert.equal(x.stats.sidecar.remainingOccupancyBytes,0);assert.equal(x.stats.sidecar.remainingYawEntries,0);assert.ok(x.get(-1,16,-1).length);assert.ok(x.get(-1,15,-1).length);assert.equal(x.get(-1,17,-1),undefined);assert.equal(x.dispose(),0);});
