import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession13SupportSuccessors} from '../src/building-pool/builder-a/session13-support-successors.mjs';
import {getBuilderASession13} from '../src/building-pool/builder-a/session13-commerce.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S14 reinforced Silvercrag and new original static paired entrances',()=>{for(const bp of [...getBuilderASession13SupportSuccessors(),...getBuilderASession13()]){const x=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(x.openClear&&x.closedBlocks);assert.ok(x.largestClosedProjectedGap<.56);}});
