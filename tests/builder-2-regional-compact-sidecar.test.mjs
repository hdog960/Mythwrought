import test from 'node:test';
import assert from 'node:assert/strict';
import {compactWallMaterialSidecar} from '../src/building-pool/builder-2/regional-compact-sidecar.mjs';
import {wallMaterialSidecar} from '../src/building-pool/builder-a/session49-wall-material-sidecar.mjs';
const bp={"modules":[{"role":"roof","cells":[[-1,15,-1,"pack3:023"],[0,15,0,"pack3:070"]]},{"role":"pillar","cells":[[-1,16,-1,"pack3:071"],[0,16,0,"builtin:stone"],[1,0,1,"biome130:094"]]}]},p={"path":[[0,0],[0,4],[4,4]]};
test('negative coordinates, upper section halo, duplicate and early release',()=>{const stats={};assert.deepEqual([...compactWallMaterialSidecar(bp,p,stats)],[...wallMaterialSidecar(bp,p)]);assert.equal(stats.remainingOccupancyBytes,0);assert.equal(stats.remainingYawEntries,0);assert.throws(()=>[...compactWallMaterialSidecar({modules:[{role:'floor',cells:[[0,0,0,'pack1:007'],[0,0,0,'pack1:007']]}]},p)],/duplicate/);const g=compactWallMaterialSidecar(bp,p,stats);g.next();g.return();assert.equal(stats.remainingOccupancyBytes,0);assert.equal(stats.remainingYawEntries,0);});
