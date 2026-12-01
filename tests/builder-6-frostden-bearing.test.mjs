import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder6FrostdenComposedCandidate} from '../src/building-pool/builder-6/frostden-composed.mjs';
import {getFrostdenDoorSuccessor} from '../src/building-pool/builder-c-bastions/session31-frostden-door.mjs';
import {auditS16RoofPaths} from '../src/building-pool/builder-c-bastions/session17-roof-support.mjs';
test('corrected Frostden bearing path proxy',()=>{assert.deepEqual(auditS16RoofPaths(getFrostdenDoorSuccessor()),{"positions":1840,"over5":121,"max":9,"anchors":331});assert.deepEqual(auditS16RoofPaths(getBuilder6FrostdenComposedCandidate()),{"positions":1840,"over5":0,"max":5,"anchors":340});});
