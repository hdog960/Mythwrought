import assert from 'node:assert/strict';
import test from 'node:test';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {chunkMesh,VEILREACH_DISTANCE_OFFSET} from '../src/veilreach/distance.mjs';
const key=(x,z)=>x+','+z;
const finish=g=>{let r;do{r=g.next();}while(!r.done);return r.value;};
function sample(terrain,x,z,width,grid){
  const bx=Math.floor(x/width)*width,bz=Math.floor(z/width)*width;
  let sx=bx+Math.floor(width/2),sz=bz+Math.floor(width/2);
  const span=terrain.rockSpan(sx,sz);
  if(width>=4){
    const root=(grid?terrain.treeSample(bx,bz,width,grid):null)??(width<=8?terrain.treeSample(bx,bz,width):null);
    if(root&&(!span||root.top-span.maxY>=3)){sx=root.x;sz=root.z;}
  }
  return [sx,sz];
}
for(const [family,cx,cz] of [['Verdant',-118,-18],['Shatterpeaks',-118,25],['Moonveil',-36,-120]])
test(family+' mixed-step rock seams use reciprocal source sampling',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  for(const [axis,w1,w2,g1,g2] of [[0,4,8,16,48],[0,2,16,48,16],[2,8,4,48,24],[2,16,2,24,48]]){
    const a=[cx,cz],b=[cx+Number(axis===0),cz+Number(axis===2)];
    const plane=(axis===0?cx+1:cz+1)*16,along0=(axis===0?cz:cx)*16;
    const widths=new Map([[key(...a),w1],[key(...b),w2]]),grids=new Map([[key(...a),g1],[key(...b),g2]]);
    const rows=[...finish(chunkMesh(terrain,...a,w1,new Map(),{foliageGrid:g1,stepAt:(x,z)=>widths.get(key(x,z))??w1,neighborSampling:grids})),
      ...finish(chunkMesh(terrain,...b,w2,new Map(),{foliageGrid:g2,stepAt:(x,z)=>widths.get(key(x,z))??w2,neighborSampling:grids}))];
    const seen=new Map();
    for(const row of rows)for(let i=0;i<row.values.length;i+=54){
      const v=row.values,tag=v[i+8]-VEILREACH_DISTANCE_OFFSET;
      if(tag===4||tag===18)continue;
      const pts=[0,9,18,27,36,45].map(j=>v.slice(i+j,i+j+3));
      if(!pts.every(p=>p[axis]===plane))continue;
      const [p,q,r]=pts;
      const normal=axis===0?(q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]):
        (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      if(!normal)continue;
      const t=axis===0?2:0;
      for(let u=Math.min(...pts.map(p=>p[t]));u<Math.max(...pts.map(p=>p[t]));u++)
        for(let y=Math.min(...pts.map(p=>p[1]));y<Math.max(...pts.map(p=>p[1]));y++){
          const k=u+','+y+','+Math.sign(normal);seen.set(k,(seen.get(k)??0)+1);
        }
    }
    for(let u=along0;u<along0+16;u++){
      const left=sample(terrain,axis===0?plane-1:u,axis===2?plane-1:u,w1,g1);
      const right=sample(terrain,axis===0?plane:u,axis===2?plane:u,w2,g2);
      for(let y=20;y<=256;y++){
        const l=Boolean(terrain.rock(left[0],y,left[1])),r=Boolean(terrain.rock(right[0],y,right[1]));
        for(const sign of [1,-1])assert.equal(seen.get(u+','+y+','+sign)??0,
          Number(sign===1?l&&!r:r&&!l),family+' '+axis+' '+w1+'/'+w2+' '+u+','+y+','+sign);
      }
    }
  }
});
