// Independent bounded raster prediction from captured clip positions, never GPU winner IDs.
// Preserve original ray tolerance separately. Fixed top-left and D24 LESS rules.
const M=16777215,edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]),top=(a,b)=>b[1]<a[1]||(b[1]===a[1]&&b[0]<a[0]);
function clipped(t,sideClip,guardband){
 let p=t;const planes=[[2,1],[2,-1],...(sideClip?[[0,1],[0,-1],[1,1],[1,-1]]:[])];
 for(const [axis,sign] of planes){const next=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],scale=axis===2?1:guardband,fa=scale*a[3]+sign*a[axis],fb=scale*b[3]+sign*b[axis];if(fa>=0)next.push(a);if((fa>=0)!==(fb>=0)){const q=fa/(fa-fb),v=a.map((x,k)=>x+(b[k]-x)*q);v[axis]=-sign*scale*v[3];next.push(v);}}p=next;if(p.length<3)return [];}return p;
}
export function predictEdgeRaster(clip,N,bits,{sideClip=false,edgeRule='upper',guardband=1}={}){
 if(!Array.isArray(clip)&&!(clip instanceof Float32Array))throw Error('clip input');
 if(clip.length%12||clip.length>196608*24||!Number.isInteger(N)||N<1||N>128||!Number.isInteger(bits)||bits<0||bits>8||!clip.every(Number.isFinite))throw Error('raster bounds');
 if(!['upper','lower','upper-right','lower-left'].includes(edgeRule)||!Number.isFinite(guardband)||guardband<1||guardband>64)throw Error('edge model');
 const scale=2**bits,depth=new Float64Array(N*N),quant=new Uint32Array(N*N),winner=new Uint32Array(N*N),ties=new Map();depth.fill(1);quant.fill(M);
 let triangles=0,clippedPrimitives=0,projected=0,degenerate=0,fragments=0,edgeSamples=0,tieSamples=0;
 for(let k=0;k<clip.length;k+=12){triangles++;const t=Array.from({length:3},(_,i)=>Array.from(clip.slice(k+4*i,k+4*i+4))),p=clipped(t,sideClip,guardband);if(!p.length)continue;
 if(t.some(v=>Math.abs(v[2])>v[3]||sideClip&&(Math.abs(v[0])>v[3]||Math.abs(v[1])>v[3])))clippedPrimitives++;
 if(p.some(v=>v[3]<=0))continue;
 const q=p.map(v=>[Math.round((v[0]/v[3]+1)*N/2*scale),Math.round((v[1]/v[3]+1)*N/2*scale),(v[2]/v[3]+1)/2]);
 for(let j=1;j+1<q.length;j++){let [a,b,c]=[q[0],q[j],q[j+1]],den=edge(a,b,c[0],c[1]);if(!den){degenerate++;continue;}if(den<0){[b,c]=[c,b];den=-den;}projected++;
 const loX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])/scale-.5)),hiX=Math.min(N-1,Math.floor(Math.max(a[0],b[0],c[0])/scale-.5)),loY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])/scale-.5)),hiY=Math.min(N-1,Math.floor(Math.max(a[1],b[1],c[1])/scale-.5));
 const sides=[[b,c],[c,a],[a,b]],isTop=sides.map(([u,v])=>v[1]!==u[1]?(edgeRule==='upper'||edgeRule==='upper-right'?v[1]<u[1]:v[1]>u[1]):(edgeRule==='upper'||edgeRule==='lower-left'?v[0]<u[0]:v[0]>u[0]));
 for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const px=(x+.5)*scale,py=(y+.5)*scale,e=sides.map(([u,v])=>edge(u,v,px,py));if(e.some((v,i)=>v<0||v===0&&!isTop[i]))continue;
 if(e.some(v=>v===0))edgeSamples++;const z=(e[0]*a[2]+e[1]*b[2]+e[2]*c[2])/den;if(z<0||z>1)continue;fragments++;
 const i=x+N*y,d=Math.round(z*M);if(d<quant[i]){winner[i]=triangles;depth[i]=z;quant[i]=d;ties.delete(i);}else if(d===quant[i]&&winner[i]&&winner[i]!==triangles){tieSamples++;const set=ties.get(i)??[winner[i]];if(!set.includes(triangles))set.push(triangles);ties.set(i,set);}
 }}
 }
 return {winner,depth,quant,ties,stats:{triangles,clippedPrimitives,projected,degenerate,fragments,edgeSamples,tieSamples}};
}
