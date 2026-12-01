// S86 independent homogeneous clipping and screen-depth reconstruction.
// Captured clip-space coordinates come from the original GPU vertex shader.
// CPU clipping and raster coverage are independent of the GPU draw result.
const planes=[v=>v[3]+v[2],v=>v[3]-v[2],v=>v[3]+v[0],v=>v[3]-v[0],v=>v[3]+v[1],v=>v[3]-v[1]];
export function clipTriangle(tri,count=6){
 let poly=tri.map(v=>[...v]);for(const plane of planes.slice(0,count)){
  const next=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=plane(a),fb=plane(b);if(fa>=0)next.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);next.push(a.map((v,k)=>v+(b[k]-v)*t));}}poly=next;if(poly.length<3)return [];
 }return poly;
}
export function projectPolygon(poly,size,bits=null){
 const grid=bits===null?null:2**bits;
 return poly.map(v=>{if(v[3]<=0)throw Error('nonpositive w after clipping');const p=[(v[0]/v[3]+1)*size/2,(v[1]/v[3]+1)*size/2,(v[2]/v[3]+1)/2];if(grid){p[0]=Math.round(p[0]*grid)/grid;p[1]=Math.round(p[1]*grid)/grid;}return p;});
}
const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
const top=(a,b)=>b[1]<a[1]||(b[1]===a[1]&&b[0]<a[0]);
export function screenDepth(a,b,c,x,y,strict=true){
 let den=edge(a,b,c[0],c[1]);if(Math.abs(den)<1e-12)return null;if(den<0){[b,c]=[c,b];den=-den;}
 const e=[edge(b,c,x,y),edge(c,a,x,y),edge(a,b,x,y)],sides=[[b,c],[c,a],[a,b]];
 if(e.some((v,i)=>v< -1e-9||strict&&Math.abs(v)<=1e-9&&!top(...sides[i])))return null;
 return (e[0]*a[2]+e[1]*b[2]+e[2]*c[2])/den;
}
export function reconstructDepth(triangles,size,{bits=null,planes=6,strict=true}={}){
 const out=new Float64Array(size*size);out.fill(1);let clipped=0,projected=0,degenerate=0;
 for(const tri of triangles){const poly=clipTriangle(tri,planes);if(poly.length!==3||poly.some(v=>!tri.some(t=>t.every((x,i)=>x===v[i]))))clipped++;if(poly.length<3)continue;const p=projectPolygon(poly,size,bits);
  for(let i=1;i+1<p.length;i++){const a=p[0],b=p[i],c=p[i+1];if(Math.abs(edge(a,b,c[0],c[1]))<1e-12){degenerate++;continue;}projected++;
   const loX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),hiX=Math.min(size-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),loY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),hiY=Math.min(size-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
   for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const z=screenDepth(a,b,c,x+.5,y+.5,strict);if(z!==null&&z>=-1e-9&&z<=1+1e-9)out[y*size+x]=Math.min(out[y*size+x],Math.max(0,Math.min(1,z)));}
  }
 }return {depth:out,clipped,projected,degenerate};
}
