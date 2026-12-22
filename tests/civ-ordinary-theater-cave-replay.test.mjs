import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openBankSite} from '../tools/civilization/prestige-site-bank.mjs';
import {planPrestigeBearingGap,rederivePrestigeBearingGaps,prestigeBearingGapView} from '../src/civilization/prestige-bearing-gap.mjs';
import {settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {BLOCK} from '../src/voxel.mjs';
test('held Forest theater cave columns rederive exactly, reject reservations, partial and invented cells',()=>{
  const fixture=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/suppressed-forest-cut/request.json',import.meta.url)));
  const {world}=openBankSite(fixture), site={biome:'enchanted-forest'}, before=JSON.stringify(world.save());
  const at=[-417,6,1113], blocked=(...c)=>settlementCellProtected(world,...c);
  const fills=[1113,1114,1115].flatMap(z=>{
    const p=planPrestigeBearingGap(world,site,-417,z,{reservedAt:blocked});assert(p.ok&&p.fills.length===5,JSON.stringify(p));return p.fills;
  });
  assert.deepEqual(rederivePrestigeBearingGaps(world,site,fills,{reservedAt:blocked}),{columns:3,fills});
  assert.equal(rederivePrestigeBearingGaps(world,site,fills.slice(1),{reservedAt:blocked}),null);
  assert.equal(rederivePrestigeBearingGaps(world,site,[...fills,fills[0]],{reservedAt:blocked}),null);
  assert.equal(rederivePrestigeBearingGaps(world,site,[{...fills[0],fill:BLOCK.DIRT},...fills.slice(1)],{reservedAt:blocked}),null);
  assert.equal(rederivePrestigeBearingGaps(world,site,fills,{reservedAt:(...c)=>blocked(...c)||c.join()===at.join()}),null);
  assert.equal(prestigeBearingGapView(world,fills).get(...at),BLOCK.STONE);
  assert.equal(world.get(...at),BLOCK.AIR);
  assert.equal(JSON.stringify(world.save()),before);
});
