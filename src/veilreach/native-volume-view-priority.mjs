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
  function ray(eye,dir,masked=new Set(),far=128){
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
        best=t;hit={key:row.key,t,axis,area:Math.abs(normal),nativeSectionShell:!!row.nativeSectionShell};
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
  return Object.freeze({ray,select,bytes:bounds.byteLength});
}
