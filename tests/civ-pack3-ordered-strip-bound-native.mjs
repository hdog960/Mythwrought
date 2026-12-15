import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { meshPack3PhysicalAsset, pack3HasFullRoofUnderlay } from '../src/builder-assets/pack3-runtime.mjs';
import { removeHiddenRoofUnderlayFaces } from '../src/builder-assets/pack3-roof-contact.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';

const t0=performance.now();
const [builder,archive,out]=process.argv.slice(2);
assert.ok(builder&&archive&&out,'Pass the pinned Builder checkout, the existing exact neighbor-screen gzip and a fresh output.');
const screen=JSON.parse(gunzipSync(await readFile(archive)));
const {builderHead,builderTree,sources,inherited}=await openPinnedBuilderSources(builder);
assert.deepEqual([builderHead,builderTree],[screen.builderHead,screen.builderTree]);
const directions=[[-1,0],[1,0],[0,-1],[0,1]];
const limit=24000;
const key=at=>at.join(',');
const geometryCache=new Map();
const same=(a,b)=>key(a)===key(b);
function degenerate(a,b,c){
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  return u[1]*v[2]===u[2]*v[1]&&u[2]*v[0]===u[0]*v[2]&&u[0]*v[1]===u[1]*v[0];
}
function savings([p2,p3],[q1,q0]){
  if(same(p2,q1)&&same(p3,q0))return 4;
  return degenerate(p2,p3,q1)&&degenerate(p3,q1,q0)?2:0;
}
const perms=(v)=>v.length===0?[[]]:v.flatMap((x,i)=>perms(v.filter((_,j)=>i!==j)).map(rest=>[x,...rest]));
const strip=range=>range.slice(2).map((last,i)=>(i%2?[range[i+1],range[i],last]:[range[i],range[i+1],last]));
const target=[[0,1,2],[0,2,3]];
assert.equal(perms([0,1,2,3]).filter(sequence=>JSON.stringify(strip(sequence))===JSON.stringify(target)).length,0);
assert.deepEqual(strip([1,1,0,2,3]).slice(1),target);

function sectionAsset(cell){
  const id=cell.asset+':'+cell.yaw;
  if(geometryCache.has(id))return geometryCache.get(id);
  const full=meshPack3PhysicalAsset(cell.asset,cell.yaw,true).vertices;
  const hasUnderlay=pack3HasFullRoofUnderlay(cell);
  const variants=Array.from({length:16},(_,mask)=>{
    const source=mask&&hasUnderlay?removeHiddenRoofUnderlayFaces(full,mask):full;
    const point=(face,corner)=>Array.from(source.subarray(face+9*corner,face+9*corner+3));
    const quadCount=source.length/54;
    const faces=Array.from({length:quadCount},(_,f)=>[0,1,2,5].map(i=>point(f*54,i)));
    let internalSavings=0;
    for(let i=1;i<faces.length;i++) internalSavings+=savings([faces[i-1][2],faces[i-1][3]],[faces[i][1],faces[i][0]]);
    return {quadCount,internalSavings,head:[faces[0][1],faces[0][0]],tail:[faces.at(-1)[2],faces.at(-1)[3]]};
  });
  const result={hasUnderlay,variants};
  geometryCache.set(id,result);
  return result;
}

const results=[];
for(const previous of screen.results.filter(row=>row.id.startsWith('r1:house:'))){
  const source=sources.get(previous.id);
  assert.equal(source.version,previous.version);
  const {blueprint}=await readPinnedBlueprint(inherited,source);
  const cells=(blueprint.placements??blueprint.voxels).flatMap(row=>{
    const asset=row.asset??row.material;
    if(!asset.startsWith('pack3:'))return [];
    const cell={asset,yaw:row.orientation??'north',at:row.at??[row.x,row.y,row.z],authoredRoof:true};
    return [{...cell,...sectionAsset(cell)}];
  }).sort(({at:a},{at:b})=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  const byCell=new Map(cells.map((entry,i)=>[key(entry.at),i]));
  const masks=cells.map(({at:[x,y,z],hasUnderlay})=>directions.map(([dx,dz])=>{
    const i=byCell.get(key([x+dx,y,z+dz]));
    return hasUnderlay&&i!==undefined&&cells[i].hasUnderlay?i:-1;
  }));
  const partitions=new Map();
  for(let y=4;y<=22;y++){
    const sections=cells.map(({at})=>runtimeSectionForY(at[1]+y));
    if(!partitions.has(sections.join(',')))partitions.set(sections.join(','),{y,sections});
  }
  const toEdge=(edge,at)=>edge.map(point=>point.map((value,i)=>value+at[i]));
  const transformed=cells.map(cell=>cell.variants.map(variant=>({
    ...variant,head:toEdge(variant.head,cell.at),tail:toEdge(variant.tail,cell.at)
  })));
  let minimumRaw=Infinity,minimumOptimistic=Infinity,minimizer=null,largestIndexReduction=0,alignmentsWithin=0;
  for(const {y,sections} of partitions.values())for(let x=0;x<16;x++)for(let z=0;z<16;z++){
    const sectionsByCell=cells.map(({at},index)=>[Math.floor((at[0]+x)/16),sections[index],Math.floor((at[2]+z)/16)].join(','));
    const totals=new Map();
    for(const [i,section] of sectionsByCell.entries()){
      let mask=0;
      for(const [d,neighbor] of masks[i].entries())if(neighbor>=0&&section===sectionsByCell[neighbor])mask|=1<<d;
      const face=transformed[i][mask];
      if(!totals.has(section))totals.set(section,{raw:0,internal:0,crossCell:0,last:null});
      const stats=totals.get(section);
      stats.raw+=face.quadCount*6;
      stats.internal+=face.internalSavings;
      if(stats.last)stats.crossCell+=savings(stats.last,face.head);
      stats.last=face.tail;
    }
    const rawPeak=Math.max(...[...totals.values()].map(section=>section.raw));
    const optimisticPeak=Math.max(...[...totals.values()].map(section=>section.raw-section.internal-section.crossCell-1));
    minimumRaw=Math.min(minimumRaw,rawPeak);
    if(optimisticPeak<minimumOptimistic){
      minimumOptimistic=optimisticPeak;
      minimizer={at:[x,y,z],sections:[...totals].map(([section,s])=>[section,s.raw,s.internal,s.crossCell])};
    }
    largestIndexReduction=Math.max(largestIndexReduction,...[...totals.values()].map(s=>s.internal+s.crossCell+1));
    if(optimisticPeak<=limit)alignmentsWithin++;
  }
  assert.equal(minimumRaw,previous.metrics.current.minimum);
  results.push({id:previous.id,version:source.version,roofCells:cells.length,uniquePartitions:partitions.size,
    combinations:256*partitions.size,minimumRaw,minimumOptimistic,largestIndexReduction,alignmentsWithin,minimizer});
}
const report={scope:'Optimistic ordered strip bound for one draw per section. Grants any geometric degenerate bridge, ignores appearance fields, and omits the final restart. Distinct collinear positions may rasterize differently; the optimistic bound still counts them as degenerate.',
  builderHead,builderTree,limit,elapsedMs:Math.round(performance.now()-t0),results};
await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(results.map(({id,minimumRaw,minimumOptimistic,largestIndexReduction,alignmentsWithin})=>({id,minimumRaw,minimumOptimistic,largestIndexReduction,alignmentsWithin}))));
