import test from 'node:test';
import assert from 'node:assert/strict';
import {getSession19SeatedLighthouses} from '../src/building-pool/builder-2/session19-seated-lighthouse.mjs';
test('effective isolated seated lighthouse contact graph and mesh',()=>{const rows=getSession19SeatedLighthouses();assert.equal(rows.length,2);for(const r of rows){assert.equal(r.stats.rooted,r.stats.cells);assert.deepEqual(r.stats.conflicts,[]);assert.equal(r.stats.windowInternalConnected,r.stats.windows);assert.equal(r.stats.seatTriangles,24*r.stats.windows);assert.equal(r.stats.selectionChecks,2*r.stats.windows);assert.equal(r.stats.productionPlaced,false);}});
