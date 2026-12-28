import assert from'node:assert/strict';
/** Camera-only proof: ordinary feet may stand on its own signed placement fill.
 * Never supplies brush, cut, fill, or terrain mutation authority. */
export function verifySignedGroundCameraSeat({seat,detail,before,placed,paved,geometry,foreignReview,pairSha256,expectedPairSha256}){
 assert.deepEqual(detail.at,seat);assert(detail.clear===true&&detail.ground===true&&detail.water===0,'Grounded clear dry camera required');
 assert.deepEqual(detail.cells.slice(1),[0,0]);assert.deepEqual(detail.protect,[true,false,false]);assert.equal(pairSha256,expectedPairSha256);
 assert(foreignReview.conflicts.length===0&&foreignReview.hints.length===0&&foreignReview.unresolved.length===0,'Foreign or unknown owner');
 const ground=[seat[0],seat[1]-1,seat[2]],matches=(r,p)=>r.slice(0,3).every((v,i)=>v===p[i]),edits=b=>JSON.parse(b.base[0]).edits;
 const [g,...air]=detail.provenance;assert.deepEqual(g.at,ground);assert.equal(g.edit,true);assert.equal(g.natural,0);assert.equal(g.editValue,272);assert.equal(detail.cells[0],272);
 for(const cell of [g,...air])assert(!cell.underworld&&!Object.hasOwn(cell,'cave')&&!cell.surfaceLandmark&&!cell.shattered&&!cell.manual&&!cell.pack3&&!cell.pack5,'Landmark/cave/overlay unsafe');
 assert(air.every(c=>!c.edit&&c.natural===0));assert(!edits(before).some(r=>matches(r,ground)),'Ground already edited before exact placement');
 const signed=[...ground,272];assert.deepEqual(edits(placed).filter(r=>matches(r,ground)),[signed]);assert.deepEqual(edits(paved).filter(r=>matches(r,ground)),[signed]);
 assert(geometry.road.some(([x,,z])=>x===seat[0]&&z===seat[2]),'Not exact signed own terrain column');
 return{cameraOnly:true,terrainEditAuthorized:false,ground,signed,pairSha256,originallyAir:true,bodyClear:true,grounded:true,water:0,foreignClear:true};
}
