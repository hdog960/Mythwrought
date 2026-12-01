import assert from 'node:assert/strict';
import {BIOMES,BOUNDS,DIMENSION,candidateMetadata,createAetherwildsProvider,dimensionChunkKey} from '../src/aetherwilds/provider.mjs';
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const ok=v=>{assert.ok(v);checks++;};
assert.throws(()=>createAetherwildsProvider({worldSeed:0}));checks++;
assert.throws(()=>candidateMetadata(NaN));checks++;
assert.throws(()=>dimensionChunkKey('bad',0,0,0));checks++;
ok(dimensionChunkKey('main',-1,2,0)!==dimensionChunkKey(DIMENSION,-1,2,0));
ok(candidateMetadata(0).seed!==candidateMetadata(4294967296).seed);
const counts=Object.fromEntries(BIOMES.map(b=>[b,0]));
for(let seed=0;seed<32;seed++){
  const p=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true});
  const q=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true});
  const a=p.arrival(),x=Math.floor(a.x),z=Math.floor(a.z);
  eq(a,q.arrival());eq(p.surface(x,z).biome,BIOMES[0]);eq(p.cell(x,a.feet,z),'aw:air');ok(p.cell(x,a.feet-1,z)!=='aw:air');
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const s=p.surface(x+dx,z+dz);eq(s.biome,BIOMES[0]);ok(Math.abs(s.height-(a.feet-1))<=1);}
  for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){const xx=i*997+37,zz=j*1031-81,s=p.surface(xx,zz);counts[s.biome]++;eq(s,q.surface(xx,zz));ok(s.height>BOUNDS.minY&&s.height<BOUNDS.maxY);}
  eq(p.cell(-17,BOUNDS.minY,-1),'aw:deep-aetherstone');eq(p.cell(-17,BOUNDS.maxY,-1),'aw:air');
}
for(const b of BIOMES)ok(counts[b]>0);
console.log(JSON.stringify({checks,counts,samples:2048}));
