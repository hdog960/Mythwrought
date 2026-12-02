// Isolated exact dyadic guard geometry; no registry, live mounting or saves.
import {crossesBox,overlaps} from './aw-side-panel-review.mjs';
const key=(x,y,z)=>[x,y,z].join(','),valid=b=>Array.isArray(b)&&b.length===6&&b.every(v=>Number.isSafeInteger(v*16))&&[0,1,2].every(i=>b[i]<b[i+3]);
export function buildGuardRepresentation(boxes,{maxTiles=200000,maxTriangles=200000}={}){
 if(!Array.isArray(boxes)||!boxes.length||boxes.length>256||!boxes.every(valid)||!Number.isInteger(maxTiles)||maxTiles<1||maxTiles>200000||!Number.isInteger(maxTriangles)||maxTriangles<1||maxTriangles>200000)throw Error('guard bounds');
 const collision=boxes.map(b=>Object.freeze(b.slice()));for(let i=0;i<collision.length;i++)for(let j=0;j<i;j++)if(overlaps(collision[i],collision[j]))throw Error('overlap');
 const axes=[0,1,2].map(i=>[...new Set(collision.flatMap(b=>[b[i],b[i+3]]))].sort((a,b)=>a-b)),occupied=new Set();
 for(const b of collision){const l=axes.map((a,i)=>a.indexOf(b[i])),r=axes.map((a,i)=>a.indexOf(b[i+3]));for(let i=l[0];i<r[0];i++)for(let j=l[1];j<r[1];j++)for(let k=l[2];k<r[2];k++){occupied.add(key(i,j,k));if(occupied.size>maxTiles)throw Error('tile cap');}}
 const triangles=[],faces=[];let area=0;
 for(const s of [...occupied].sort()){const p=s.split(',').map(Number);for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const q=p.slice();q[axis]+=sign;if(occupied.has(key(...q)))continue;
  const u=(axis+1)%3,v=(axis+2)%3,point=(a,b)=>{const t=p.map((n,i)=>axes[i][n]);t[axis]=axes[axis][p[axis]+(sign===1?1:0)];t[u]=axes[u][p[u]+a];t[v]=axes[v][p[v]+b];return Object.freeze(t);};
  const corners=[point(0,0),point(1,0),point(1,1),point(0,1)];if(sign<0)corners.reverse();
  const f=Object.freeze({axis,sign,corners:Object.freeze(corners)});faces.push(f);area+=(axes[u][p[u]+1]-axes[u][p[u]])*(axes[v][p[v]+1]-axes[v][p[v]]);
  triangles.push(Object.freeze([corners[0],corners[1],corners[2]]),Object.freeze([corners[0],corners[2],corners[3]]));if(triangles.length>maxTriangles)throw Error('triangle cap');
 }}
 const cast=(o,d,max=64)=>{if(![o,d].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||!Number.isFinite(max)||max<=0||Math.hypot(...d)===0)return null;let best=max,hit=null;
  for(const f of faces){const a=f.axis;if(Math.abs(d[a])<1e-12)continue;const t=(f.corners[0][a]-o[a])/d[a];if(t<0||t>best)continue;const p=o.map((v,i)=>v+d[i]*t);if([0,1,2].every(i=>i===a||p[i]>=Math.min(...f.corners.map(c=>c[i]))-1e-9&&p[i]<=Math.max(...f.corners.map(c=>c[i]))+1e-9)){best=t;hit={t,point:p,axis:a,sign:f.sign};}}return hit;};
 const sweep=(p,q,body)=>collision.some(b=>crossesBox(p,q,b,body));
 return Object.freeze({collision:Object.freeze(collision),triangles:Object.freeze(triangles),faces:Object.freeze(faces),tiles:occupied.size,area,cast,sweep,writeAuthorized:false});
}
