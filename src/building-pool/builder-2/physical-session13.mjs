// S14 new owned service physical producer qualification; unchanged S11 audit contract.
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {resolvePack4BuilderBlueprint} from '../../block-packs/pack-4/builder-handoff.mjs';
const K=p=>p.join(','),eps=1e-8,full=[0,0,0,1,1,1];
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>eps);
const world=(a,p)=>a.map((v,i)=>v+p[i%3]);
export function auditSession13Physical(bp){
 if(!['r1:harbor-office:mountain:large:003','r1:stable:enchanted-forest:large:004'].includes(bp.id))throw Error('ownership fence');
 const oak=resolvePack2BuilderAsset('pack2:013','none'),roofs=new Map([['pack3:023',pack3RoofById(109)],['pack3:025',pack3RoofById(111)],['pack3:026',pack3RoofById(112)]]);
 if(JSON.stringify(oak.shape.boxes)!==JSON.stringify([full])||[...roofs].some(([k,v])=>v.roster!==Number(k.slice(-3))))throw Error('producer drift');
 const cells=new Map(),fixed=[],pack4=[],stats={id:bp.id,sourceCells:bp.placements.length,oakCells:0,roofCells:0,roofBoxes:0,roofBackings:0,foundationCells:0,fixtureCount:0,fixtureBoxes:0,visibleBoxes:0,windowFrames:0,fixtureMounts:0,fixtureSolidComparisons:0,fixtureFixtureComparisons:0,bodyComparisons:0,bodyPositions:0,bodySweeps:0,footSupport:0,conflicts:[],loadQualified:false,livePlaced:false};
 const record=(p,boxes)=>{if(cells.has(K(p)))throw Error('duplicate');cells.set(K(p),boxes);};
 for(const p of bp.placements){let b;if(p.asset==='pack2:013'){b=oak.shape.boxes;stats.oakCells++;}else if(roofs.has(p.asset)){b=roofs.get(p.asset).collision.boxes;stats.roofCells++;stats.roofBoxes+=b.length;}else if(p.asset==='live:stone'){b=[full];if(p.role==='foundation')stats.foundationCells++;}else if(p.asset.startsWith('pack4:')){pack4.push(p);continue;}else throw Error('unknown asset '+p.asset);record(p.at,b);if(b===oak.shape.boxes||p.asset==='live:stone')fixed.push(p.at);}
 const resolved=resolvePack4BuilderBlueprint(bp,{fixedSupportCells:fixed,requireSupport:true});
 for(const p of resolved.placements){stats.fixtureCount++;stats.fixtureMounts+=p.supportVerified?1:0;stats.fixtureBoxes+=p.physical.collision.length;stats.visibleBoxes+=p.physical.visible.length;record(p.at,p.physical.collision);}
 const map=new Map(bp.placements.map(p=>[K(p.at),p]));
 for(const p of bp.placements)if(p.role==='roof'){const [x,y,z]=p.at;if(map.get(K([x,y-1,z]))?.asset!=='pack2:013')throw Error('missing roof backing');stats.roofBackings++;}
 for(const p of pack4.filter(p=>p.role==='window')){const [x,y,z]=p.at;if(!cells.has(K([x,y-1,z]))||!cells.has(K([x,y+1,z])))throw Error('window lintel/sill absent');stats.windowFrames++;}
 function probe(box,skip,field,label){for(let x=Math.floor(box[0]);x<=Math.floor(box[3]-eps);x++)for(let y=Math.floor(box[1]);y<=Math.floor(box[4]-eps);y++)for(let z=Math.floor(box[2]);z<=Math.floor(box[5]-eps);z++){const at=[x,y,z];if(K(at)===skip)continue;for(const b of cells.get(K(at))??[]){stats[field]++;if(overlap(box,world(b,at)))stats.conflicts.push({label,at,box});}}}
 // Compare fixtures to adjacent solid/fixture producers with an independent full-box scan.
 for(const p of resolved.placements)for(const b of p.physical.collision){const a=world(b,p.at);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dy&&!dz)continue;const at=[p.at[0]+dx,p.at[1]+dy,p.at[2]+dz],key=K(at),q=map.get(key);for(const o of cells.get(key)??[]){stats[q?.asset.startsWith('pack4:')?'fixtureFixtureComparisons':'fixtureSolidComparisons']++;if(overlap(a,world(o,at)))stats.conflicts.push({label:'fixture',at,box:a});}}}
 const walk=new Set(bp.walkable.map(K)),R=.28,H=1.78;
 for(const [x,y,z] of bp.walkable){const box=[x+.5-R,y,z+.5-R,x+.5+R,y+H,z+.5+R];stats.bodyPositions++;if(JSON.stringify(cells.get(K([x,y-1,z])))!==JSON.stringify([full]))throw Error('missing full floor');stats.footSupport++;probe(box,'','bodyComparisons','body');for(const [dx,dz] of [[1,0],[0,1]])if(walk.has(K([x+dx,y,z+dz]))){stats.bodySweeps++;probe([box[0],box[1],box[2],box[3]+dx,box[4],box[5]+dz],'','bodyComparisons','sweep');}}
 return stats;
}
