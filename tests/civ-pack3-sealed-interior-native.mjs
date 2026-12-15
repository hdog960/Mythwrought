import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { resolveAuthoredPack3Asset } from '../src/builder-assets/pack3.mjs';
import { meshPack3PhysicalAsset,pack3HasFullRoofUnderlay } from '../src/builder-assets/pack3-runtime.mjs';
import { removeHiddenRoofUnderlayFaces,touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';

const t0=performance.now();
const [fixturePath,output]=process.argv.slice(2);
assert.ok(fixturePath&&output,'Pass the authenticated Forest stock fixture and a new output path.');
const fixtureBytes=await readFile(fixturePath),fixture=JSON.parse(fixtureBytes),round=Math.fround;
assert.equal(fixture.id,'r1:house:enchanted-forest:small:006');
assert.equal(fixture.geometry.length,72);
const geometry=fixture.geometry.map(row=>({...row,yaw:row.orientation}));
const masks=touchingRoofUnderlays(geometry,pack3HasFullRoofUnderlay);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const three=[0,1,2];

function measure(cells,{contactMasks=null}={}){
  const boxes=cells.flatMap(({asset,yaw,at})=>resolveAuthoredPack3Asset(asset,yaw).parts.map(({box})=>box.map(
    (value,index)=>round(value+at[index%3]))));
  const bounds=three.map(axis=>{
    const values=boxes.flatMap(box=>[box[axis],box[axis+3]]);
    return [...new Set([...values,Math.min(...values)-1,Math.max(...values)+1])].sort((a,b)=>a-b);
  });
  const index=bounds.map(axis=>new Map(axis.map((value,i)=>[value,i])));
  const [sx,sy,sz]=bounds.map(axis=>axis.length-1),stride=[1,sx,sx*sy],grid=new Uint8Array(sx*sy*sz);
  const offset=(x,y,z)=>x+y*sx+z*sx*sy;
  for(const box of boxes){
    const min=three.map(i=>index[i].get(box[i])),max=three.map(i=>index[i].get(box[i+3]));
    for(let z=min[2];z<max[2];z++)for(let y=min[1];y<max[1];y++)for(let x=min[0];x<max[0];x++)grid[offset(x,y,z)]=1;
  }
  let head=0,tail=0;
  const pending=new Uint32Array(grid.length);
  function reach(x,y,z){
    if(x<0||x>=sx||y<0||y>=sy||z<0||z>=sz)return;
    const cell=offset(x,y,z);
    if(grid[cell]===0){grid[cell]=2;pending[tail++]=cell;}
  }
  reach(0,0,0);
  while(head<tail){
    const i=pending[head++],x=i%sx,y=Math.floor(i/sx)%sy,z=Math.floor(i/(sx*sy));
    reach(x-1,y,z);reach(x+1,y,z);reach(x,y-1,z);reach(x,y+1,z);reach(x,y,z-1);reach(x,y,z+1);
  }
  let closedAirCells=0,closedVolume=0;
  for(let i=0;i<grid.length;i++){
    if(grid[i]!==0)continue;
    const point=[i%sx,Math.floor(i/sx)%sy,Math.floor(i/(sx*sy))];
    closedAirCells++;
    closedVolume+=point.reduce((v,position,axis)=>v*(bounds[axis][position+1]-bounds[axis][position]),1);
  }

  const faces={visibleQuads:0,newFullyCoveredQuads:0,closedAirQuads:0,partialExteriorQuads:0};
  for(const row of cells){
    const full=meshPack3PhysicalAsset(row.asset,row.yaw,true).vertices, mask=contactMasks?.get(row);
    const kept=mask?removeHiddenRoofUnderlayFaces(full,mask):full;
    for(let face=0;face<kept.length;face+=54){
      const vertices=[0,1,2,5].map(vertex=>three.map(axis=>round(kept[face+vertex*9+axis]+row.at[axis])));
      assert.ok([0,1,2,3,4,5].every(i=>kept[face+9*i+8]===3));
      const [a,b,c]=vertices, u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const fixed=normal.findIndex(n=>n!==0);
      assert.ok(fixed>=0&&normal.filter(n=>n!==0).length===1);
      const [axis1,axis2]=three.filter(axis=>axis!==fixed),side=index[fixed].get(a[fixed])-Number(normal[fixed]<0);
      const min=three.map(axis=>index[axis].get(Math.min(...vertices.map(vert=>vert[axis]))));
      const max=three.map(axis=>index[axis].get(Math.max(...vertices.map(vert=>vert[axis]))));
      assert.ok(min.every(Number.isInteger)&&max.every(Number.isInteger)&&Number.isInteger(side));
      const occupancy=[0,0,0];
      for(let j=min[axis2];j<max[axis2];j++)for(let i=min[axis1];i<max[axis1];i++){
        const choice=side*stride[fixed]+i*stride[axis1]+j*stride[axis2];
        occupancy[grid[choice]]++;
      }
      assert.ok(occupancy[0]+occupancy[1]+occupancy[2]>0);
      faces.visibleQuads++;
      if(occupancy[2]===0){
        if(occupancy[0]>0)faces.closedAirQuads++;
        else faces.newFullyCoveredQuads++;
      }else if(occupancy[0]+occupancy[1]>0)faces.partialExteriorQuads++;
    }
  }
  return {partitionDimensions:[sx,sy,sz],closedAirCells,closedVolume,...faces};
}
const first=geometry[0],singleCell=measure([first]),pureSection=measure(geometry,{contactMasks:masks});
assert.equal(pureSection.visibleQuads*6,fixture.referenceInputs);
const report={scope:'Exact opaque Forest small-house roof section, physical AABB union and exterior flood. All external geometry is granted editable and absent.',
  fixtureSha256:hash(fixtureBytes),sourceId:fixture.id,sourceVersion:fixture.version,fixtures:geometry.length,
  stockOrderedInputs:fixture.referenceInputs,limit:24000,singleCell,pureSection,
  optimisticRemainingInputs:fixture.referenceInputs-6*(pureSection.closedAirQuads+pureSection.newFullyCoveredQuads),
  elapsedMs:Math.round(performance.now()-t0)};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report,null,2));
