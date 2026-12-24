import test from 'node:test';
import assert from 'node:assert/strict';
import {markSharedGroundStyleIndex,hasSharedGroundStyleIndex,isOwnedGroundStyledRoofPacket,validateUpperSectionGeometry,UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded} from '../src/world-height-budget.mjs';
import {PACK3_ROOF_INSTANCE_FIELDS,pack3RoofInstanceBytes} from '../src/builder-assets/pack3-roof-instancing.mjs';
test('exact shared ground style EBO is counted once without widening the resident cap',()=>{
 const indices=new Uint16Array([0,1,2]),positions=new Float32Array(9),styleIds=new Uint16Array(3),texels=new Float32Array(4096),roof=new Float32Array(PACK3_ROOF_INSTANCE_FIELDS);
 const packet={indices,positions,styleIds,texels,geometryBytes:indices.byteLength+positions.byteLength+styleIds.byteLength+texels.byteLength};
 const legacy=validateUpperSectionGeometry(new Float32Array(),new Float32Array(),indices,undefined,roof,false,packet);
 markSharedGroundStyleIndex(packet);assert(hasSharedGroundStyleIndex(packet));assert(!isOwnedGroundStyledRoofPacket(packet));
 const bytes=validateUpperSectionGeometry(new Float32Array(),new Float32Array(),indices,undefined,roof,false,packet);
 assert.equal(bytes,packet.geometryBytes+pack3RoofInstanceBytes(roof,false));assert.equal(legacy-bytes,indices.byteLength);
 const big={...packet,texels:new Float32Array(UPPER_SECTION_BYTES/4),geometryBytes:indices.byteLength+positions.byteLength+styleIds.byteLength+UPPER_SECTION_BYTES};
 markSharedGroundStyleIndex(big);assert.throws(()=>validateUpperSectionGeometry(new Float32Array(),new Float32Array(),indices,undefined,roof,false,big),UpperTerrainBudgetExceeded);
});
