// Isolated read-only local source voxel exterior; no synthetic occluder planes.
export function buildSourceVoxelExterior(readSolid,min,max){
 if(typeof readSolid!=='function'||![min,max].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)))throw Error('source bounds');
 const d=max.map((v,i)=>v-min[i]);if(d.some(v=>v<1||v>64)||d.reduce((a,b)=>a*b,1)>32768)throw Error('source volume cap');
 const halo=d.map(v=>v+2),idx=(x,y,z)=>x+1+halo[0]*(y+1+halo[1]*(z+1)),cells=new Uint8Array(halo.reduce((a,b)=>a*b,1));
 let reads=0,solids=0;
 for(let z=-1;z<=d[2];z++)for(let y=-1;y<=d[1];y++)for(let x=-1;x<=d[0];x++){const s=readSolid(x+min[0],y+min[1],z+min[2]);if(typeof s!=='boolean')throw Error('source solidity');cells[idx(x,y,z)]=Number(s);reads++;}
 const verts=[];let faces=0;
 for(let z=0;z<d[2];z++)for(let y=0;y<d[1];y++)for(let x=0;x<d[0];x++){const p=[x,y,z];if(!cells[idx(...p)])continue;solids++;
  for(let a=0;a<3;a++)for(const sign of [-1,1]){const q=p.slice();q[a]+=sign;if(cells[idx(...q)])continue;
   const u=(a+1)%3,v=(a+2)%3,point=(i,j)=>{const t=p.slice();t[a]+=sign===1?1:0;t[u]+=i;t[v]+=j;return t;};
   const c=[point(0,0),point(1,0),point(1,1),point(0,1)];if(sign<0)c.reverse();
   for(const k of [0,1,2,0,2,3])verts.push(...c[k]);faces++;if(faces>196608)throw Error('source mesh cap');
  }
 }
 return Object.freeze({origin:Object.freeze(min.slice()),vertices:new Float32Array(verts),faces,solids,reads,writeAuthorized:false});
}
