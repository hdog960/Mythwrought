// S13 additive same-ID low stair side barriers, no runtime admission.
export function buildSunspireLowGuardCandidate(bp){
 if(bp.id!=='r1:lighthouse:desert:medium:003'||bp.placements.length!==5558)throw Error('wrong S12 candidate');
 const K=p=>p.join(','),map=new Map(bp.placements.map(p=>[K(p.at),p])),newCells=[],removed=new Set();
 for(const z of [27,30])for(const [x,top] of [[30,3],[31,4]]){
  if(map.get(K([x,0,z]))?.role!=='foundation')throw Error('unanchored');
  for(let y=1;y<=top;y++){const at=[x,y,z];if(map.has(K(at)))throw Error('occupied guard');newCells.push({at,role:'support',asset:'live:stone',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},lowGuardCandidate:true});}
  removed.add(K([x,1,z]));
 }
 return {out:{...bp,placements:[...bp.placements,...newCells],walkable:bp.walkable.filter(p=>!removed.has(K(p))),architecturalIdentity:{...bp.architecturalIdentity,lowGuardCandidate:true},upperNavigation:{...bp.upperNavigation,lowGuardCandidate:true,controllerQualified:false}},newCells};
}
