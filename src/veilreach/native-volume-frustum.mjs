// Draw-only visibility. Never changes owner admission, physical masks,
// geometry, collision, or clip-Z (the production shader has custom depth).
export function veilreachSideFrustum(vp){
  if(!vp||vp.length!==16||!Array.from(vp).every(Number.isFinite))throw Error('invalid draw projection');
  const planes=[];
  for(const axis of [0,1])for(const sign of [-1,1]){
    const p=Array.from({length:4},(_,i)=>vp[i*4+3]+sign*vp[i*4+axis]);
    // Include absolute magnitudes before cancellation in the tolerance.
    const m=Array.from({length:4},(_,i)=>Math.abs(vp[i*4+3])+Math.abs(vp[i*4+axis]));
    planes.push({p,m});
  }
  return planes;
}
export function veilreachOutsideSideFrustum(planes,bounds,offset=0){
  if(!bounds||bounds.length<offset+6)return false;
  const x=bounds[offset],y=bounds[offset+1],z=bounds[offset+2],X=bounds[offset+3],Y=bounds[offset+4],Z=bounds[offset+5];
  if(![x,y,z,X,Y,Z].every(Number.isFinite)||X<x||Y<y||Z<z)return false;
  for(const {p,m} of planes){
    const support=p[0]*(p[0]>=0?X:x)+p[1]*(p[1]>=0?Y:y)+p[2]*(p[2]>=0?Z:z)+p[3];
    // Deliberately conservative for Float32 projection and direct
    // eye-relative terrain arithmetic, including signed world positions.
    const margin=.001*(1+m[0]*Math.max(Math.abs(x),Math.abs(X))+m[1]*Math.max(Math.abs(y),Math.abs(Y))+m[2]*Math.max(Math.abs(z),Math.abs(Z))+m[3]);
    if(support < -margin)return true;
  }
  return false;
}

// Scan the actual uploaded interleaved Float32 positions, including shaped
// geometry extending past owner coordinates. Unknown input fails open.
export function veilreachUploadedBounds(vertices,fields=9){
  if(!vertices||!vertices.length||![6,8,9].includes(fields)||vertices.length%fields)return null;
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<vertices.length;i+=fields)for(let a=0;a<3;a++){
    const v=Math.fround(vertices[i+a]);if(!Number.isFinite(v))return null;
    bounds[a]=Math.min(bounds[a],v);bounds[a+3]=Math.max(bounds[a+3],v);
  }
  return bounds;
}
