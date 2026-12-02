import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession18SupportSuccessors} from '../src/building-pool/builder-a/session18-support-successors.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S18 changed reinforced entrances',()=>{for(const bp of getBuilderASession18SupportSuccessors()){const x=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(x.openClear&&x.closedBlocks&&x.largestClosedProjectedGap<.56);}});
