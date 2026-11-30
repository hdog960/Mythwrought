import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession21RoofSuccessors} from '../src/building-pool/builder-c-bastions/session21-roof-support.mjs';
import {SPECS as S16} from '../src/building-pool/builder-c-bastions/session16-commerce.mjs';
import {SPECS as S17} from '../src/building-pool/builder-c-bastions/session17-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
const pierBoxes=bp=>bp.roofBearingSuccessor.increment.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>[x,y,z,x+1,y+1,z+1]));
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS21DoorClearance(assert){return getBuilderCSession21RoofSuccessors().map(bp=>{const spec=bp.id==='r2:jeweler:desert:large:04'?S16[0]:bp.id==='r2:butcher:enchanted-forest:medium:03'?S17[0]:S17[1],p=pierBoxes(bp),e=planBuilderCExteriorDoorOverlay(bp,p2),i=planInteriorPairs(bp,spec,p2);assert.ok(e.openClear&&e.closedBlocks);assert.equal(i.unresolved.length,0);const boxes=[...e.leaves.flatMap(l=>[false,true].flatMap(open=>p2.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>shift(b,l.at)))),...i.pairs.flatMap(p=>[...p.opened,...p.closed])],sweeps=[e.sweep,...i.pairs.map(p=>p.sweep)];let conflicts=0;for(const a of p)for(const b of [...boxes,...sweeps])if(overlap(a,b))conflicts++;return {id:bp.id,pierCells:p.length,doorBoxes:boxes.length,sweeps:sweeps.length,boxComparisons:p.length*boxes.length,sweepComparisons:p.length*sweeps.length,conflicts};});}
test('actual S21 incremental static door boxes and swept clearance',()=>{const a=checkS21DoorClearance(assert);assert.deepEqual(a,[{"id":"r2:jeweler:desert:large:04","pierCells":4,"doorBoxes":240,"sweeps":10,"boxComparisons":960,"sweepComparisons":40,"conflicts":0},{"id":"r2:butcher:enchanted-forest:medium:03","pierCells":4,"doorBoxes":168,"sweeps":7,"boxComparisons":672,"sweepComparisons":28,"conflicts":0},{"id":"r2:jeweler:snow:medium:04","pierCells":8,"doorBoxes":216,"sweeps":9,"boxComparisons":1728,"sweepComparisons":72,"conflicts":0}]);for(const x of a)assert.equal(x.conflicts,0);});
