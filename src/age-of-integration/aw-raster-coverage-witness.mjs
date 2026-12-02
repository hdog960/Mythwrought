// S87 independent precision models; no per-pixel fitting to GPU observations.
const f=Math.fround,edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
const top=(a,b)=>b[1]<a[1]||(b[1]===a[1]&&b[0]<a[0]);
function clip(tri,{clipMode='double',fan=0,forcePlane=false,guard=Infinity}){
 const q=clipMode==='double'?x=>x:f;
 let poly=tri.map(v=>[...v]);
 const planes=[[2,1,1],[2,-1,1],...(Number.isFinite(guard)?[[0,1,guard],[0,-1,guard],[1,1,guard],[1,-1,guard]]:[])];
 for(const [axis,sign,scale] of planes){
  const next=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],fa=q(q(scale*a[3])+sign*a[axis]),fb=q(q(scale*b[3])+sign*b[axis]);
   if(fa>=0)next.push(a);
   if((fa>=0)!==(fb>=0)){
    const t=q(fa/q(fa-fb));let c;
    if(clipMode==='mix')c=a.map((v,k)=>q(q(v*q(1-t))+q(b[k]*t)));
    else if(clipMode==='reverse'){const t2=q(fb/q(fb-fa));c=b.map((v,k)=>q(v+q(q(a[k]-v)*t2)));}
    else c=a.map((v,k)=>q(v+q(q(b[k]-v)*t)));
    if(forcePlane)c[axis]=-sign*scale*c[3];next.push(c);
   }
  }poly=next;if(poly.length<3)return [];
 }if(fan&&poly.length>3)poly=poly.slice(fan%poly.length).concat(poly.slice(0,fan%poly.length));return poly;
}
function project(v,N,mode){
 if(mode==='double')return [(v[0]/v[3]+1)*N/2,(v[1]/v[3]+1)*N/2,(v[2]/v[3]+1)/2];
 const inv=f(1/v[3]),ndc=v.slice(0,3).map(a=>mode==='divide'?f(a/v[3]):f(a*inv));
 if(mode==='fma')return [f(ndc[0]*N/2+N/2),f(ndc[1]*N/2+N/2),f(ndc[2]*.5+.5)];
 return [f(f(ndc[0]*N/2)+N/2),f(f(ndc[1]*N/2)+N/2),f(f(ndc[2]*.5)+.5)];
}
function plane(a,b,c,mode){
 const q=mode==='plane64'?x=>x:f,dx1=q(b[0]-a[0]),dy1=q(b[1]-a[1]),dz1=q(b[2]-a[2]),dx2=q(c[0]-a[0]),dy2=q(c[1]-a[1]),dz2=q(c[2]-a[2]),det=q(q(dx1*dy2)-q(dx2*dy1));
 if(!det)return null;const inv=q(1/det),dx=q(q(q(dz1*dy2)-q(dz2*dy1))*inv),dy=q(q(q(dx1*dz2)-q(dx2*dz1))*inv),base=q(q(a[2]-q(dx*a[0]))-q(dy*a[1]));
 return {dx,dy,base,eval(x,y){if(mode==='planeFMA')return f(f(dx*x+base)+dy*y);if(mode==='planeAnchor')return q(q(a[2]+q(dx*q(x-a[0])))+q(dy*q(y-a[1])));if(mode==='planeReverse')return q(q(base+q(dy*y))+q(dx*x));return q(q(base+q(dx*x))+q(dy*y));}};
}
export function reconstructLocalizedPrecision(triangles,N,{bits=4,clipMode='double',projection='double',interp='bary',fan=0,forcePlane=false,guard=Infinity,depthBits=4,depthSource='clipped'}={}){
 const out=new Float64Array(N*N);out.fill(1);const grid=2**bits;let projected=0;const winner=new Int32Array(N*N);winner.fill(-1);
 for(const [index,t] of triangles.entries()){const poly=clip(t,{clipMode,fan,forcePlane,guard});if(poly.length<3)continue;
  const raw=poly.map(v=>project(v,N,projection)),p=raw.map(s=>[Math.round(s[0]*grid)/grid,Math.round(s[1]*grid)/grid,s[2]]);
  const snapDepth=s=>depthBits===null?s:[Math.round(s[0]*2**depthBits)/2**depthBits,Math.round(s[1]*2**depthBits)/2**depthBits,s[2]];
  const depthVertices=raw.map(snapDepth);
  const original=t.every(v=>v[3]>0)?t.map(v=>snapDepth(project(v,N,projection))):null;
  for(let i=1;i+1<p.length;i++){let [a,b,c]=[p[0],p[i],p[i+1]],den=edge(a,b,c[0],c[1]);if(Math.abs(den)<1e-12)continue;let d=[depthVertices[0],depthVertices[i],depthVertices[i+1]];if(den<0){[b,c]=[c,b];[d[1],d[2]]=[d[2],d[1]];den=-den;}projected++;
   const pl=interp==='bary'?null:plane(...(depthSource==='original'&&original?original:d),interp);if(interp!=='bary'&&!pl)continue;
   const loX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),hiX=Math.min(N-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),loY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),hiY=Math.min(N-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
   for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const px=x+.5,py=y+.5,e=[edge(b,c,px,py),edge(c,a,px,py),edge(a,b,px,py)],sides=[[b,c],[c,a],[a,b]];if(e.some((v,i)=>v< -1e-9||Math.abs(v)<=1e-9&&!top(...sides[i])))continue;
    const z=pl?pl.eval(px,py):(e[0]*a[2]+e[1]*b[2]+e[2]*c[2])/den;if(z>=-1e-6&&z<=1+1e-6){const depth=Math.max(0,Math.min(1,z)),i=y*N+x;if(depth<out[i]){out[i]=depth;winner[i]=index;}}
   }
  }
 }return {depth:out,projected,winner};
}

export function inspectCoverage(tri,N,x,y,{bits=4,clipMode='reverse',projection='reciprocal'}={}){
 const poly=clip(tri,{clipMode}),grid=2**bits,raw=poly.map(v=>project(v,N,projection)),p=raw.map(s=>[Math.round(s[0]*grid),Math.round(s[1]*grid),s[2]]),fans=[];
 for(let i=1;i+1<p.length;i++){let [a,b,c]=[p[0],p[i],p[i+1]],den=edge(a,b,c[0],c[1]);if(den<0){[b,c]=[c,b];den=-den;}const sides=[[b,c],[c,a],[a,b]],values=sides.map(([a,b])=>edge(a,b,(x+.5)*grid,(y+.5)*grid)),ties=sides.map(([a,b])=>top(a,b));fans.push({vertices:[a,b,c],area:den,edges:values,ties,inside:den>0&&values.every((v,j)=>v>0||v===0&&ties[j]),inclusive:den>0&&values.every(v=>v>=0),reverseTie:den>0&&values.every((v,j)=>v>0||v===0&&!ties[j])});}
 return {clipVertices:poly,projected:raw,fans};
}
