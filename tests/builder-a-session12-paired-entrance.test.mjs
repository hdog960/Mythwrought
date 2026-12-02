import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession11} from '../src/building-pool/builder-a/session11-commerce.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S12 two opposing hinged entrance assemblies with released body dimensions',()=>{for(const bp of getBuilderASession11()){const r=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.equal(r.leaves.length,4);assert.equal(r.openClear,true);assert.equal(r.closedBlocks,true);assert.ok(r.largestClosedProjectedGap<.56);}});
