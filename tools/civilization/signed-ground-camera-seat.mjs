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

/** Granitevial's exact Mountain native hill camera proof: no edit authority.
 * Calls must independently authenticate the consecutive placement/paving pair. */
export function verifySignedMountainHillCameraSeat({seat,detail,before,placed,paved,geometry,foreignReview,pairSha256,expectedPairSha256}){
 assert.deepEqual([geometry.owner,geometry.version,geometry.seed,geometry.site,geometry.origin,geometry.turns,geometry.dimensions],['r2:potion-shop:mountain:medium:01','2f1c6a4883e8f43072ddf62c02462e01088dadc5579204e92ad8eaf8ac94d96b',27051,'civ:surface-v1:27051:-1:0',[-468,13,213],0,[68,8,62]]);
 assert.deepEqual(detail.at,seat);assert(detail.clear===true&&detail.ground===true&&detail.water===0);assert.deepEqual(detail.cells.slice(1),[0,0]);assert.equal(pairSha256,expectedPairSha256);assert.equal(pairSha256,'ff464d1d1af03220a4f1e800c6613ed4df9e672ff48681c76c06bfa55ab15fd6');
 assert(!foreignReview.conflicts.length&&!foreignReview.hints.length&&!foreignReview.unresolved.length);
 const [x,y,z]=seat,inside=x>=geometry.origin[0]&&x<geometry.origin[0]+geometry.dimensions[0]&&z>=geometry.origin[2]&&z<geometry.origin[2]+geometry.dimensions[2],road=geometry.road.some(([a,,b])=>a===x&&b===z);assert(inside||road,'Exact signed terrain or plot column required');
 const edits=b=>JSON.parse(b.base[0]).edits,rows=(b,p)=>edits(b).filter(r=>r.slice(0,3).every((v,i)=>v===p[i])),changes=[];
 assert.equal(detail.provenance.length,3);
 for(const [i,cell]of detail.provenance.entries()){
  const at=[x,y-1+i,z];assert.deepEqual(cell.at,at);assert(!cell.underworld&&!Object.hasOwn(cell,'cave')&&!cell.surfaceLandmark&&!cell.shattered&&!cell.manual&&!cell.pack3&&!cell.pack5);assert.deepEqual(rows(before,at),[]);
  if(cell.edit){
   if(i===0)assert(seat.join()==='-464,13,262'&&cell.natural===0&&cell.editValue===402&&detail.cells[i]===402&&detail.protect[i]===true);
   else assert(seat.join()==='-465,13,212'&&[500,505].includes(cell.natural)&&cell.editValue===0&&detail.cells[i]===0&&detail.protect[i]===true);
   const signed=[...at,cell.editValue];assert.deepEqual(rows(placed,at),[signed]);assert.deepEqual(rows(paved,at),[signed]);changes.push({at,from:cell.natural,to:cell.editValue});
  }else{assert(cell.natural===detail.cells[i]&&detail.protect[i]===false);assert.deepEqual(rows(placed,at),[]);assert.deepEqual(rows(paved,at),[]);}
 }
 assert(changes.length=== (seat.join()==='-465,13,212'?2:1));return {cameraOnly:true,terrainEditAuthorized:false,seat,changes,pairSha256,bodyClear:true,grounded:true,water:0,foreignClear:true};
}
