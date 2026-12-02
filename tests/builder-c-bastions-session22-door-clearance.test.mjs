import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {SPECS as S10} from '../src/building-pool/builder-c-bastions/session10-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
const pierBoxes=bp=>bp.roofBearingSuccessor.increment.piers.flatMap(({x,z})=>[2,3,4,5].map(y=>[x,y,z,x+1,y+1,z+1]));
const overlap=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-7&&a[i]<b[i+3]-1e-7),shift=(b,at)=>b.map((v,i)=>v+at[i%3]);
export function checkS22DoorClearance(assert){const bp=getBuilderCSession22Moonvine(),spec=S10.find(s=>['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':')===bp.id),p=pierBoxes(bp),e=planBuilderCExteriorDoorOverlay(bp,p2),i=planInteriorPairs(bp,spec,p2);assert.ok(e.openClear&&e.closedBlocks);assert.equal(i.unresolved.length,0);const boxes=[...e.leaves.flatMap(l=>[false,true].flatMap(open=>p2.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>shift(b,l.at)))),...i.pairs.flatMap(p=>[...p.opened,...p.closed])],sweeps=[e.sweep,...i.pairs.map(p=>p.sweep)];let conflicts=0;for(const a of p)for(const b of [...boxes,...sweeps])if(overlap(a,b))conflicts++;return {id:bp.id,pierCells:p.length,doorBoxes:boxes.length,sweeps:sweeps.length,boxComparisons:p.length*boxes.length,sweepComparisons:p.length*sweeps.length,conflicts};}
test('actual S22 Moonvine incremental static door and swept clearance',()=>{const a=checkS22DoorClearance(assert);assert.deepEqual(a,{"id":"r2:market-square:enchanted-forest:medium:03","pierCells":4,"doorBoxes":168,"sweeps":7,"boxComparisons":672,"sweepComparisons":28,"conflicts":0});assert.equal(a.conflicts,0);});
