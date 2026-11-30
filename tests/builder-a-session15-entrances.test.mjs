import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession14} from '../src/building-pool/builder-a/session14-commerce.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S15 S14 static paired entrances',()=>{for(const bp of getBuilderASession14()){const x=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(x.openClear&&x.closedBlocks&&x.largestClosedProjectedGap<.56);}});
