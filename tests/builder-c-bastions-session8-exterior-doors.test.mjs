import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession07Commerce} from '../src/building-pool/builder-c-bastions/session7-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
test('S07 new exterior paired static doors',()=>{for(const bp of getBuilderCSession07Commerce()){const p=planBuilderCExteriorDoorOverlay(bp,p2);assert.equal(p.doorLeaves.length,4);assert.ok(p.openClear&&p.closedBlocks);assert.ok(p.largestClosedProjectedGap<.56);assert.equal(p.allVariants.filter(v=>v.openClear).length,1);}});
