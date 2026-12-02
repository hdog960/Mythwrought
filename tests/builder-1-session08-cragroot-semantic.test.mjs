import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder1Session07Services} from '../src/building-pool/builder-1/session07-services.mjs';
import {getCragrootSemanticSuccessor} from '../src/building-pool/builder-1/session08-cragroot-semantic.mjs';
test('Cragroot exact single label change, full source parity otherwise',()=>{const b=getBuilder1Session07Services().find(x=>x.id==='r1:greenhouse:mountain:large:003');const a=getCragrootSemanticSuccessor();const changed=a.placements.filter((p,i)=>JSON.stringify(p)!==JSON.stringify(b.placements[i]));assert.equal(changed.length,1);assert.equal(changed[0].label,'seed-storage-crate');assert.deepEqual({...a,placements:a.placements.map((p,i)=>({...p,label:b.placements[i].label}))},b);});
