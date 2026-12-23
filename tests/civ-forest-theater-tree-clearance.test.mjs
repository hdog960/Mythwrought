import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openBankSite} from '../tools/civilization/prestige-site-bank.mjs';
import {settlementCellProtected,readSettlementPlotBearing} from '../src/civilization/site-discovery.mjs';
import {createGeneratedTreeBearingReader,generatedTreeClearanceView,planGeneratedTreeClearance} from '../src/civilization/prestige-generated-trees.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';

test('Forest theater uses whole-source trees for a real dry column without clearing an owned cell or bank',()=>{
  const q=JSON.parse(fs.readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/suppressed-forest-cut/request.json',import.meta.url)));
  const {world}=openBankSite(q), at=[1074,15,-1174], before=JSON.stringify(world.save());
  const reserved=(...c)=>settlementCellProtected(world,...c);
  assert.equal(world.get(...at),410);
  assert.equal(readSettlementPlotBearing(world,at[0],at[2],'enchanted-forest'),null);
  const found=createGeneratedTreeBearingReader(world,{reservedAt:reserved}).read(at[0],at[2]);
  assert.deepEqual(found.bearing,{topY:7,id:403});
  assert.equal(found.plan.trees.length,2);
  const keys=new Set(found.plan.cells.map(({at})=>worldKey(...at)));
  const view=generatedTreeClearanceView(world,(...c)=>keys.has(worldKey(...c)));
  assert.equal(view.get(...at),BLOCK.AIR);
  assert.equal(view.get(at[0],7,at[2]),403);
  assert.equal(view.set(...at,BLOCK.STONE),false);
  const protectedCell=found.plan.cells.find(c=>c.at.join()!==at.join()).at;
  const refuse=planGeneratedTreeClearance(world,{probes:[at],reservedAt:(...c)=>reserved(...c)||c.join()===protectedCell.join()});
  assert.equal(refuse.ok,false);
  // The former ambiguity is an actual unedited, source-owned Titanveil, not a landmark.
  const fungusProbe=[1071,19,-1167],fungus=planGeneratedTreeClearance(world,{probes:[fungusProbe],reservedAt:reserved});
  assert.equal(fungus.ok,true);assert.equal(fungus.trees[0].family,'Titanveil');assert.equal(fungus.cells.length,804);
  assert(fungus.cells.every(({at,material})=>world.get(...at)===material&&world.base.naturalAndLandmarkBlock(...at)===material&&!reserved(...at)));
  const held=planGeneratedTreeClearance(world,{probes:[fungusProbe],reservedAt:(...c)=>reserved(...c)||c.join()===fungusProbe.join()});
  assert.equal(held.ok,false);
  assert.equal(world.get(...at),410);
  assert.equal(JSON.stringify(world.save()),before);
  assert.equal(world.edits.size,0);
});
