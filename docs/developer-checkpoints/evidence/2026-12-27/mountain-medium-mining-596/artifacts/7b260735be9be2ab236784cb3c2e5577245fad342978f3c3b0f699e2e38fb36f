import {runtimeSectionBounds} from '../world-height.mjs';
// Owner-local visual priority selector. No physical authority.
// Cache only six bounds per immutable row; exact original ray semantics,
// stable source ordering, no per-face persistent data or source mutation.
export function createVeilreachViewPriority(rows){
  if(!Array.isArray(rows)||rows.length>6144)throw Error('invalid view rows');
  const bounds=new Float64Array(rows.length*6);let quads=0;
  for(let j=0;j<rows.length;j++){
    const row=rows[j],v=row.values;if(!v||v.length%54)throw Error('invalid view row');
    quads+=v.length/54;if(quads>6144)throw Error('view vertex cap');
    const k=j*6;bounds.fill(Infinity,k,k+3);bounds.fill(-Infinity,k+3,k+6);
    for(let i=0;i<v.length;i+=9)for(let axis=0;axis<3;axis++){
      const n=v[i+axis];if(!Number.isFinite(n))throw Error('nonfinite view coordinate');
      bounds[k+axis]=Math.min(bounds[k+axis],n);bounds[k+3+axis]=Math.max(bounds[k+3+axis],n);
    }
  }
  const axes=[[1,2],[0,2],[0,1]];
  function ray(eye,dir,masked=new Set(),far=128,material=false){
    let hit=null,best=far;
    for(let j=0;j<rows.length;j++){
      const row=rows[j];if(masked.has(row.key)||!row.values.length)continue;
      const k=j*6;let near=0,end=best,skip=false;
      for(let axis=0;axis<3;axis++){
        const d=dir[axis],p=eye[axis],lo=bounds[k+axis],hi=bounds[k+3+axis];
        if(d===0){if(p<lo||p>hi){skip=true;break;}continue;}
        const a=(lo-p)/d,b=(hi-p)/d;near=Math.max(near,Math.min(a,b));end=Math.min(end,Math.max(a,b));
        if(near>end){skip=true;break;}
      }
      if(skip||end<=0||near>=best)continue;
      const v=row.values;
      for(let i=0;i<v.length;i+=54){
        const ax=v[i+9]-v[i],ay=v[i+10]-v[i+1],az=v[i+11]-v[i+2],bx=v[i+18]-v[i],by=v[i+19]-v[i+1],bz=v[i+20]-v[i+2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const axis=nx!==0?(ny===0&&nz===0?0:-1):ny!==0?(nz===0?1:-1):nz!==0?2:-1;
        if(axis<0)continue;
        const normal=axis===0?nx:axis===1?ny:nz;if(normal*dir[axis]>=0)continue;
        const t=(v[i+axis]-eye[axis])/dir[axis];if(!(t>0&&t<best))continue;
        const [u,w]=axes[axis],a=eye[u]+dir[u]*t,b=eye[w]+dir[w]*t;
        if(a<Math.min(v[i+u],v[i+9+u],v[i+18+u])||a>=Math.max(v[i+u],v[i+9+u],v[i+18+u])||
           b<Math.min(v[i+w],v[i+9+w],v[i+18+w])||b>=Math.max(v[i+w],v[i+9+w],v[i+18+w]))continue;
        best=t;hit={key:row.key,t,axis,area:Math.abs(normal),nativeSectionShell:!!row.nativeSectionShell,...(material?{material:v[i+8]}:{})};
      }
    }
    return hit;
  }
  function select(eye,rays,masked=new Set()){
    if(!Array.isArray(rays)||rays.length>192)throw Error('view sample cap');
    const hits=new Map();let missing=0;
    for(const dir of rays){const h=ray(eye,dir,masked);if(!h){missing++;continue;}
      const k=hits.get(h.key)??{key:h.key,hits:0,largeFaces:0,maxArea:0,nativeSectionShell:h.nativeSectionShell};
      k.hits++;if(h.area>=16)k.largeFaces++;k.maxArea=Math.max(k.maxArea,h.area);hits.set(h.key,k);
    }
    const owners=[...hits.values()].sort((a,b)=>b.hits-a.hits);
    return {samples:rays.length,missing,owners,priorityOwners:owners.filter(o=>o.largeFaces>0).sort((a,b)=>b.largeFaces-a.largeFaces).map(o=>o.key).slice(0,16)};
  }
  // Source-aware ordering for the mounted natural visual lane. Only
  // sample the actual nearest visible proxy face, not hidden owners.
  // Two source cells per ray, no per-face cache, no collision authority.
  function selectSource(eye,rays,masked,{terrain,focus,protectedOwners=new Set(),editedTiles=new Set(),middleUnderside=false}){
    if(typeof terrain?.rock!=='function')return select(eye,rays,masked);
    if(!Array.isArray(rays)||rays.length>192)throw Error('view sample cap');
    const byKey=new Map(rows.map(r=>[r.key,r])),hits=new Map();
    let missing=0,sourceChecks=0,wrongFaces=0,excluded=0;
    for(const dir of rays){
      const h=ray(eye,dir,masked,128,true);if(!h){missing++;continue;}
      const row=byKey.get(h.key);
      const k=hits.get(h.key)??{key:h.key,hits:0,largeFaces:0,maxArea:0,nativeSectionShell:h.nativeSectionShell,wrongFaces:0,sourceChecks:0,eligible:false};
      k.hits++;if(h.area>=16)k.largeFaces++;k.maxArea=Math.max(k.maxArea,h.area);hits.set(h.key,k);
      if(h.material===516||h.material===530||!Number.isInteger(row.cx)||!Number.isInteger(row.cz)||!Number.isInteger(row.section)||
        protectedOwners.has(row.key)||[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>editedTiles.has((row.cx+x)+','+(row.cz+z)))){excluded++;continue;}
      const idx=rows.indexOf(row)*6;
      const distance=Math.hypot(...[focus.x,focus.feet,focus.z].map((n,i)=>Math.max(bounds[idx+i]-n,0,n-bounds[idx+3+i])));
      // Use true owner section distance for eligibility instead of
      // weakening the admission radius or treating the proxy as physics.
      const {minY,maxY}=runtimeSectionBounds(row.section);
      const ownerDistance=Math.hypot(Math.max(row.cx*16-focus.x,0,focus.x-(row.cx+1)*16),
        Math.max(minY-focus.feet,0,focus.feet-maxY-1),Math.max(row.cz*16-focus.z,0,focus.z-(row.cz+1)*16));
      // The middle contour lane already permits 128-block refinement;
      // the hybrid near-owner selector retains its original 48-block limit.
      if(ownerDistance>(middleUnderside===true?128:48)){excluded++;continue;}
      k.eligible=true;k.distance=distance;
      const p=eye.map((n,i)=>n+dir[i]*h.t),cell=p.map(Math.floor),plane=Math.round(p[h.axis]),positive=dir[h.axis]<0;
      // Solid is behind the front face; the other cell must be air.
      cell[h.axis]=plane-Number(positive);
      const adjacent=cell.slice();adjacent[h.axis]+=positive?1:-1;
      const solid=terrain.rock(...cell),outside=terrain.rock(...adjacent);
      sourceChecks+=2;k.sourceChecks+=2;
      if(!solid||outside){k.wrongFaces++;wrongFaces++;}
    }
    const owners=[...hits.values()].sort((a,b)=>b.hits-a.hits);
    const priorityOwners=owners.filter(o=>o.eligible&&(o.wrongFaces||o.largeFaces)).sort((a,b)=>b.wrongFaces-a.wrongFaces||b.largeFaces-a.largeFaces||b.hits-a.hits||a.distance-b.distance).map(o=>o.key).slice(0,16);
    return {samples:rays.length,missing,owners,priorityOwners,sourceChecks,wrongFaces,excluded};
  }
  return Object.freeze({ray,select,selectSource,bytes:bounds.byteLength});
}
