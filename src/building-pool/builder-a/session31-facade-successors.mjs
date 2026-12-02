import {getBuilderASession30} from './session30-commerce.mjs';
const moves={
 'r2:magic-shop:snow:small:03':[[36,24,36,23]],
 'r2:potion-shop:temperate:small:01':[[5,5,6,5],[5,15,5,14]]
};
export function repairFacade(bp){
 const placements=moves[bp.id];if(!placements)throw Error('unexpected facade identity');
 const k=(x,y,z)=>[x,y,z].join(','),cells=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v]));
 const openings=bp.openings.map(o=>({...o}));
 for(const [x,z,nx,nz] of placements){
  const a=k(x,3,z),b=k(nx,3,nz),v=cells.get(a),w=cells.get(b);
  if(v?.kind!=='window'||w?.kind!=='wall'||w.role!=='exterior')throw Error('invalid facade move');
  cells.set(a,{...w,x,z});cells.set(b,{...v,x:nx,z:nz});
  const o=openings.find(o=>o.type==='window'&&o.x===x&&o.z===z);if(!o)throw Error('missing window metadata');o.x=nx;o.z=nz;
 }
 return {...bp,voxels:[...cells.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),openings,facadeSuccessor:{sameId:bp.id,quotaDelta:0,placements,originalPreserved:true}};
}
export function getBuilderASession31FacadeSuccessors(){return getBuilderASession30().map(repairFacade);}
