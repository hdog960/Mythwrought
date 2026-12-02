// B2 S14 inherited snow medium and enchanted small barracks same-ID physical candidates. Sources unchanged.
// Only grounded floor slabs and hidden stacked roof underlayers are eligible.
import {CORE_MASONRY} from '../../block-packs/pack-1/core-masonry.mjs';
import {stoneShapeDescriptor} from '../../block-packs/pack-1/stone-shapes.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
const K=(x,y,z)=>[x,y,z].join(','),EPS=1e-8;
const touch=(a,b)=>a.some(x=>Math.abs(x[4]-1)<EPS&&b.some(y=>Math.abs(y[1])<EPS&&Math.min(x[3],y[3])-Math.max(x[0],y[0])>EPS&&Math.min(x[5],y[5])-Math.max(x[2],y[2])>EPS));
const topFull=a=>a.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[5]===1&&b[4]===1);
export function repairVariant2BarracksBearing(bp){
 if(!['r3:barracks:snow:medium:2','r3:barracks:enchanted-forest:small:2'].includes(bp.id)||bp.status!=='theoretical'||bp.activated!==false)throw Error('ownership fence');
 const full=CORE_MASONRY.find(a=>a.roster===2).collision.boxes,slab=stoneShapeDescriptor(15,{rotation:0,variant:'lower'}).boxes,roofRefs=[...new Set(bp.modules.filter(m=>m.role==='roof'||m.role==='source-bearing-roof-mass').flatMap(m=>m.cells.map(c=>c[3])))],roofRef=roofRefs[0],roofIds={'pack3:023':109,'pack3:025':111,'pack3:026':112},roof=pack3RoofById(roofIds[roofRef]).collision.boxes;
 if(roofRefs.length!==1||!roofIds[roofRef])throw Error('mixed/unrecognized roof family');
 if(JSON.stringify(full)!=='[[0,0,0,1,1,1]]'||topFull(slab))throw Error('producer drift');
 const cells=new Map(),changes=new Map(),roofRoles=new Set(['roof','source-bearing-roof-mass']);
 let sourceRoofPairs=0,sourceRoofGaps=0,afterRoofGaps=0,regressedRoofPairs=0,routePositions=0,sourceFullRoute=0,afterFullRoute=0,clearanceCells=0;
 for(const m of bp.modules)for(const c of m.cells){const k=K(...c.slice(0,3));if(cells.has(k))throw Error('duplicate source');cells.set(k,{c,role:m.role});}
 const isRoof=q=>q&&roofRoles.has(q.role)&&q.c[3]===roofRef;
 for(const [k,q] of cells){const [x,y,z,ref]=q.c;if(q.role==='floor'&&ref==='pack1:007'&&cells.get(K(x,y-1,z))?.c[3]==='builtin:stone')changes.set(k,{at:[x,y,z],from:ref,to:'pack1:002',reason:'full level floor support'});if(isRoof(q)&&isRoof(cells.get(K(x,y+1,z)))){sourceRoofPairs++;if(!touch(roof,roof)){sourceRoofGaps++;if(touch(full,roof))changes.set(k,{at:[x,y,z],from:ref,to:'pack1:002',reason:'hidden stacked roof bearing'});}}}
 const shape=q=>changes.has(K(...q.c.slice(0,3)))?full:roof;
 for(const q of cells.values())if(isRoof(q)){const [x,y,z]=q.c,above=cells.get(K(x,y+1,z));if(isRoof(above)){const old=touch(roof,roof),next=touch(shape(q),shape(above));if(!next)afterRoofGaps++;if(old&&!next)regressedRoofPairs++;}}
 for(const q of bp.clearances)for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){let k=K(x,q.y-1,z),c=cells.get(k);if(c?.role==='floor'&&c.c[3]==='pack1:007'){routePositions++;sourceFullRoute+=+topFull(slab);afterFullRoute+=+topFull(changes.has(k)?full:slab);}for(let y=q.y;y<q.y+q.height;y++){clearanceCells++;if(changes.has(K(x,y,z)))throw Error('repair intersects source clearance');}}
 if(regressedRoofPairs||afterFullRoute!==routePositions||afterRoofGaps>sourceRoofGaps)throw Error('bearing regression');
 const modules=bp.modules.map(m=>({...m,cells:m.cells.map(c=>{const a=changes.get(K(...c.slice(0,3)));return a?[...c.slice(0,3),a.to]:c.slice();})}));
 const successor={...bp,modules,architecture:{...bp.architecture,isolatedBearingCandidate:true,structuralLoadApproved:false,creatorApproved:false,worldPlaced:false},dependencies:[...new Set([...bp.dependencies,'pack1:002','isolated bearing material acceptance, native collision, load, weather, visuals pending'])]};
 return {successor,changes:[...changes.values()],stats:{id:bp.id,sourceCells:cells.size,changedFloor:[...changes.values()].filter(c=>c.reason==='full level floor support').length,changedRoof:[...changes.values()].filter(c=>c.reason==='hidden stacked roof bearing').length,sourceRoofPairs,sourceRoofGaps,afterRoofGaps,regressedRoofPairs,routePositions,sourceFullRoute,afterFullRoute,clearanceCells,loadQualified:false,livePlaced:false}};
}
