// Exact integer occupied-volume D4, translation normalized, sparse columns of two 32-bit Y masks.
// No scaling, resampling, material reassignment or omitted cells. Supports height <=64.
export function packWallVolume(b){
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(const m of b.modules)for(const [x,y,z] of m.cells){minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);}
 const w=maxX-minX+1,d=maxZ-minZ+1,h=maxY-minY+1;
 if(!Number.isSafeInteger(w*d)||h<1||h>64||w<1||d<1)throw Error('unsupported occupied envelope');
 const masks=new Uint32Array(w*d*2);let count=0;
 for(const m of b.modules)for(const [x,y,z] of m.cells){const yy=y-minY,i=2*((z-minZ)*w+x-minX)+(yy>>>5),bit=1<<(yy&31);if(masks[i]&bit)throw Error('duplicate occupied cell');masks[i]|=bit;count++;}
 const cols=[];for(let i=0;i<w*d;i++)if(masks[2*i]||masks[2*i+1])cols.push(i);
 return {id:b.id,w,d,h,count,masks,cols:Uint32Array.from(cols)};
}
function pop(x){x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24;}
export function comparePackedWallVolumes(a,b){
 const scores=[],intersections=[];
 for(const mirror of [false,true])for(let turn=0;turn<4;turn++){
 let overlap=0;for(const i of b.cols){let x=i%b.w,z=Math.floor(i/b.w);if(mirror)x=b.w-1-x;
 let u,v;switch(turn){case 0:u=x;v=z;break;case 1:u=b.d-1-z;v=x;break;case 2:u=b.w-1-x;v=b.d-1-z;break;case 3:u=z;v=b.w-1-x;break;}
 if(u>=a.w||v>=a.d)continue;const j=2*(v*a.w+u);overlap+=pop(a.masks[j]&b.masks[2*i])+pop(a.masks[j+1]&b.masks[2*i+1]);}
 intersections.push(overlap);scores.push(overlap/(a.count+b.count-overlap));
 }
 return {a:a.id,b:b.id,aCells:a.count,bCells:b.count,intersections,scores,max:Math.max(...scores)};
}
