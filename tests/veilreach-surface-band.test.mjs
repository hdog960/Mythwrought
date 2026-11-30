import assert from 'node:assert/strict';
import test from 'node:test';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {chunkMesh,veilreachSurfaceBandColumn,veilreachTileTopFidelity,veilreachEdgeFaces,veilreachRootContacts,prepareAtlas,veilreachAtlasStorageBytes,veilreachTileBottomFidelity} from '../src/veilreach/distance.mjs';
const finish=g=>{let r;do{r=g.next();}while(!r.done);return r.value;};
const vertices=rows=>rows.reduce((n,r)=>n+r.values.length/9,0);
function column(lo,hi,id,holes=[]){
  const values=new Uint16Array(257);
  for(let y=lo;y<=hi;y++)values[y]=id;
  for(const y of holes)values[y]=0;
  return {values,minY:lo,maxY:hi};
}
test('surface band preserves fine rim and deep source voids; never bridges disjoint spans',()=>{
  const fine=column(40,90,3,[81]),coarse=column(25,75,2,[50]);
  const result=veilreachSurfaceBandColumn(fine,coarse);
  assert.equal(result.minY,25);assert.equal(result.maxY,90);
  assert.deepEqual([result.values[30],result.values[50],result.values[66],result.values[67],result.values[81],result.values[90]],[2,0,2,3,0,3]);
  assert.equal(fine.values[30],0);assert.equal(coarse.values[67],2);
  const separate=column(80,100,3);assert.equal(veilreachSurfaceBandColumn(separate,coarse),separate);
  const empty=column(257,19,3);assert.equal(veilreachSurfaceBandColumn(empty,coarse),empty);
  assert.throws(()=>veilreachSurfaceBandColumn(fine,coarse,0));
});
const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
for(const [cx,cz,coarse,fine,grid] of [[3,3,4,1,16],[-39,-123,4,1,16],[-118,25,8,2,48],[-36,-122,8,2,48],[2,2,4,1,16]])
test('surface band retains source top fidelity at '+cx+','+cz,()=>{
  const original=finish(chunkMesh(terrain,cx,cz,coarse,new Map(),{foliageGrid:grid,stepAt:()=>coarse}));
  const opt={foliageGrid:grid,stepAt:(x,z)=>x===cx&&z===cz?fine:coarse,interiorBaseStep:coarse};
  const full=finish(chunkMesh(terrain,cx,cz,fine,new Map(),opt));
  const band=finish(chunkMesh(terrain,cx,cz,fine,new Map(),{...opt,surfaceBand:8}));
  const before=veilreachTileTopFidelity(terrain,cx,cz,original),after=veilreachTileTopFidelity(terrain,cx,cz,band);
  assert.deepEqual(after,veilreachTileTopFidelity(terrain,cx,cz,full));
  assert.ok(after.score<before.score&&after.missing<=before.missing&&after.phantom<=before.phantom&&after.severe<=before.severe);
  assert.ok(vertices(band)<vertices(full));
  const e=veilreachEdgeFaces(original,cx,cz),b=veilreachEdgeFaces(band,cx,cz);
  assert.equal(e.size,b.size);assert.ok([...e].every(([k,n])=>b.get(k)===n));
  assert.ok(original.every(row=>band.some(r=>r.key===row.key)));
  const roots=veilreachRootContacts(terrain,cx,cz,original),newRoots=veilreachRootContacts(terrain,cx,cz,band);
  for(const [key,grounded] of roots)assert.ok(newRoots.has(key)&&(!grounded||newRoots.get(key)));
});

test('guarded successor preserves V4 section identities and admits useful surface bands',()=>{
  const fixtures=[
    [104,184,56,189,3,['sky:1,2,2']],
    [88,184,88,184,3,['sky:3,2,2','sky:3,2,3','sky:2,2,1','sky:1,0,4']],
    [24,184,88,206,3,[]],
    [56,120,40,188,1,[]]
  ];
  for(const [x,feet,z,floor,accepted,protectedKeys] of fixtures){
    const stats={},rows=finish(prepareAtlas(terrain,x,z,undefined,feet,stats));
    const keys=new Set(rows.map(r=>r.key));
    assert.equal(keys.size,rows.length);
    assert.ok(keys.size>=floor);
    for(const key of protectedKeys)assert.ok(keys.has(key),key);
    assert.equal(stats.surfaceBandAccepted,accepted);
    assert.ok(stats.surfaceBandAttempts<=4&&stats.surfaceBandErrorReduction>0);
    assert.ok(vertices(rows)<=36864&&veilreachAtlasStorageBytes(vertices(rows))<=884736);
    if(x===56&&z===40){
      const tile=rows.filter(r=>r.cx===4&&r.cz===6);
      const bottom=veilreachTileBottomFidelity(terrain,4,6,tile);
      const top=veilreachTileTopFidelity(terrain,4,6,tile);
      assert.equal(bottom.missing,0);assert.equal(bottom.phantom,0);
      assert.ok(bottom.error<=1077&&bottom.severe<=51);
      assert.ok(top.error<=1220&&top.severe<=59);
      // Preserve the previously admitted bottom sample at each of the four
      // columns that crossed the severe-error threshold in the far crop.
      for(const [px,pz,expected] of [[71,107,100],[72,101,90],[72,107,102],[73,107,102]]){
        let lowest=Infinity;
        for(const {values:v} of tile)for(let i=0;i<v.length;i+=54){
          if(v[i+8]===516||v[i+8]===530)continue;
          const x0=v[i],y=v[i+1],z0=v[i+2];
          if(v[i+10]!==y||v[i+19]!==y)continue;
          const ny=(v[i+11]-z0)*(v[i+18]-x0)-(v[i+9]-x0)*(v[i+20]-z0);
          if(ny>=0)continue;
          const xs=[],zs=[];
          for(let k=0;k<6;k++){xs.push(v[i+k*9]);zs.push(v[i+k*9+2]);}
          if(px>=Math.min(...xs)&&px<Math.max(...xs)&&pz>=Math.min(...zs)&&pz<Math.max(...zs))
            lowest=Math.min(lowest,y);
        }
        assert.equal(lowest,expected,px+','+pz);
      }
    }
  }
});
