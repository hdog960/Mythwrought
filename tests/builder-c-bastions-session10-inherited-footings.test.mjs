import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession10InheritedRepairs} from '../src/building-pool/builder-c-bastions/session10-inherited-footings.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import {getPack5Surface,PACK5_SURFACE_VARIANTS} from '../src/block-packs/pack-5/architectural-surfaces.mjs';
test('S10 inherited continuous bulkhead footing source contacts',()=>{const full=CORE_MASONRY.find(x=>x.roster===2).shape.boxes;assert.ok(full.some(b=>b.join(',')==='0,0,0,1,1,1'));for(const v of PACK5_SURFACE_VARIANTS['pack5:080'])assert.ok(getPack5Surface('pack5:080',v).parts[0].collisionBoxes.some(b=>b.join(',')==='0,0,0,1,1,1'));let n=0;for(const b of getBuilderCSession10InheritedRepairs()){const map=new Map(b.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(','),c])));for(const k of b.bulkheadFootingSuccessor.footings){const [x,y,z]=k.split(',').map(Number);assert.equal(map.get(k)[3],'pack1:002');assert.equal(map.get([x,y+1,z].join(','))[3],b.biome==='snow'?'pack1:002':'pack5:080');n++;}assert.equal(b.bulkheadFootingSuccessor.excludedInterruptedColumns.length,12);}assert.equal(n,336);});
