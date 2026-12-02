import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession15} from '../src/building-pool/builder-a/session15-commerce.mjs';
import {getBuilderASession15SupportSuccessors} from '../src/building-pool/builder-a/session15-support-successors.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S16 new and reinforced static paired entrances',()=>{for(const bp of [...getBuilderASession15(),...getBuilderASession15SupportSuccessors()]){const x=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(x.openClear&&x.closedBlocks&&x.largestClosedProjectedGap<.56);}});
