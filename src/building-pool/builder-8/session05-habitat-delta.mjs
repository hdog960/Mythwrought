// Check only changed cells and previously untested alternative hinge orientations; retain prior EN49/S04 evidence.
export function verifyHabitatDelta(old,now,pairs,api){
const k=v=>[v.x,v.y,v.z].join(','),oldMap=new Map(old.voxels.map(v=>[k(v),v])),newMap=new Map(now.voxels.map(v=>[k(v),v]));if(oldMap.size!==old.voxels.length||newMap.size!==now.voxels.length||old.id!==now.id)throw Error('identity or coordinate overlap');let unchanged=0;for(let [id,v] of oldMap){if(JSON.stringify(newMap.get(id))!==JSON.stringify(v))throw Error('original cell changed');unchanged++;}
const additions=now.voxels.filter(v=>!oldMap.has(k(v)));if(additions.some(v=>v.material!=='pack2:013'||v.role!=='B8 S04 grounded bearing pier'))throw Error('unexpected addition');
for(let name of ['rooms','openings','circulation','routeTargets','unresolvedDependencies'])if(JSON.stringify(old[name])!==JSON.stringify(now[name]))throw Error('source contract drift '+name);
const hit=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8),boxes=[],alternate=[];
for(let p of pairs){for(let v of p.variants){if(v.rotations.join(',')===p.chosen.rotations.join(','))continue;alternate.push({at:p.at,rotations:v.rotations,priorOpenClear:v.openClear,priorClosedBlocks:v.closedBlocks});for(let i=0;i<2;i++)for(let dy=0;dy<3;dy++)for(let open of [false,true])for(let b of api.joineryShape(67,{rotation:v.rotations[i],open}).boxes)boxes.push(b.map((n,j)=>n+p.at[i][j%3]+(j%3===1?dy:0)));}}
let checks=0,conflicts=[];for(let v of additions)for(let b of boxes){checks++;if(hit([v.x,v.y,v.z,v.x+1,v.y+1,v.z+1],b))conflicts.push(k(v));}
return {id:now.id,unchanged,added:additions.length,alternate,alternateBoxes:boxes.length,checks,conflicts,scope:'unchanged original cell and route contract proof, incremental alternate endpoint leaf clearance only; prior nonpassing alternate open routes remain nonpassing'};
}
