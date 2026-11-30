import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession04Commerce} from '../src/building-pool/builder-c-bastions/session4-commerce.mjs';
import {getBuilderCSession05Commerce} from '../src/building-pool/builder-c-bastions/session5-commerce.mjs';
import {getBuilderCSession05BookshopSuccessor} from '../src/building-pool/builder-c-bastions/session5-material-successors.mjs';
import {getBuilderCSession06Commerce} from '../src/building-pool/builder-c-bastions/session6-commerce.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
test('six C exterior paired door static physical states',()=>{for(const bp of [...getBuilderCSession04Commerce(),getBuilderCSession05BookshopSuccessor(),getBuilderCSession05Commerce()[1],...getBuilderCSession06Commerce()]){const p=planBuilderCExteriorDoorOverlay(bp,p2);assert.equal(p.originalId,bp.id);assert.equal(p.doorLeaves.length,4);assert.equal(p.openClear,true);assert.equal(p.closedBlocks,true);assert.ok(p.largestClosedProjectedGap<.56);assert.equal(p.quotaDelta,0);assert.equal(p.livePlaced,false);assert.equal(p.allVariants.filter(v=>v.openClear).length,1);}});
