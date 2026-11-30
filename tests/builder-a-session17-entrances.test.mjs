import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession16} from '../src/building-pool/builder-a/session16-commerce.mjs';
import {getBuilderASession16SupportSuccessors} from '../src/building-pool/builder-a/session16-support-successors.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S17 new and reinforced static entrances',()=>{for(const bp of [...getBuilderASession16(),...getBuilderASession16SupportSuccessors()]){const x=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(x.openClear&&x.closedBlocks&&x.largestClosedProjectedGap<.56);}});
