import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../src/voxel.mjs';
import {inspectWalkableSettlementEntrance} from '../src/civilization/village-connection.mjs';
import {hasSingleTheaterEntrance} from '../tools/civilization/derived-trade-contract.mjs';

test('recessed apron stays exterior; ungrounded or obstructed stock courses refuse',()=>{
  const entry={type:'entrance',x:21,y:2,z:2,doorSymbol:'pack2:020',clearHeightCells:3};
  const blueprint={category:'theater',openings:[entry],extents:{x:47},
    voxels:[{x:21,y:1,z:2,kind:'floor'}]};
  assert.ok(hasSingleTheaterEntrance(blueprint));
  assert.equal(hasSingleTheaterEntrance({...blueprint,voxels:[]}),false);
  assert.equal(hasSingleTheaterEntrance({...blueprint,voxels:[...blueprint.voxels,{x:21,y:2,z:1,kind:'wall'}]}),false);
  const door={at:[21,2,2],facing:'north',road:true};
  const candidate={plan:{entrances:[door]},approaches:[[1,0,-1,-2,-3].map(z=>[21,2,z])]};
  const ground=(mode)=>({get(x,y,z){
    if(mode==='wall'&&z===1&&y>=2&&y<=3)return BLOCK.STONE;
    if(mode==='gap'&&(z===0||z===1))return BLOCK.AIR;
    return y<=1?BLOCK.STONE:BLOCK.AIR;
  }});
  const ok=inspectWalkableSettlementEntrance(ground('solid'),candidate,door);
  assert(ok?.forward.ok&&ok.reverse.ok);
  assert.equal(inspectWalkableSettlementEntrance(ground('gap'),candidate,door),null);
  assert.equal(inspectWalkableSettlementEntrance(ground('wall'),candidate,door),null);
});
