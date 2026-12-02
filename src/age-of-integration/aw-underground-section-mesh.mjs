// Read-only transient section mesh; no global IDs, world writes, registry or persistent cache.
const N=8,index=(x,y,z)=>x+N*y+N*N*z;
const coord=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isSafeInteger(v)&&v%N===0&&Math.abs(v)<=9999992);
export function buildUndergroundSectionMesh(reader,origin,isSolid){
 if(!reader||reader.authority?.readOnly!==true||reader.authority?.writeAuthorized!==false||!coord(origin)||typeof isSolid!=='function')throw Error('mesh boundary');
 const center=reader.section(origin),faces=[],vertices=[],halo=[];
 if(!(center instanceof Uint16Array)||center.length!==512)throw Error('section payload');
 const solid=v=>{const r=isSolid(v);if(typeof r!=='boolean')throw Error('unknown ordinal');return r;};
 for(let a=0;a<3;a++)for(const sign of [-1,1]){
  const q=origin.slice();q[a]+=sign*N;const n=reader.section(q);if(!(n instanceof Uint16Array)||n.length!==512)throw Error('halo payload');
  const h=new Uint16Array(64),u=(a+1)%3,v=(a+2)%3;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=[0,0,0];p[a]=sign<0?7:0;p[u]=i;p[v]=j;h[i+8*j]=n[index(...p)];}halo.push(h);
 }
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=[x,y,z],material=center[index(...p)];if(!solid(material))continue;
  for(let a=0;a<3;a++)for(const sign of [-1,1]){
   const q=p.slice();q[a]+=sign;const u=(a+1)%3,v=(a+2)%3;
   const adjacent=q[a]<0||q[a]>=N?halo[2*a+(sign===1?1:0)][p[u]+N*p[v]]:center[index(...q)];
   if(solid(adjacent))continue;
   faces.push(Object.freeze([x,y,z,a,sign,material]));
   const point=(i,j)=>{const t=p.slice();t[a]+=sign>0?1:0;t[u]+=i;t[v]+=j;return t;};
   const c=[point(0,0),point(1,0),point(1,1),point(0,1)];if(sign<0)c.reverse();
   for(const k of [0,1,2,0,2,3])vertices.push(...c[k]);
  }
 }
 // Revalidate through the original reader after all halo/mesh work. Never grant authority here.
 const end=reader.section(origin);if(end.some((v,i)=>v!==center[i]))throw Error('section changed');
 if(faces.length>3072)throw Error('mesh cap');
 return Object.freeze({origin:Object.freeze(origin.slice()),faces:Object.freeze(faces),vertices:new Float32Array(vertices),haloBytes:768,writeAuthorized:false});
}
