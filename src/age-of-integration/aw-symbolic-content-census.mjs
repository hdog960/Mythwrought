// Isolated symbolic content inventory. No global ID allocation, world placement,
 // mutable registry, save or authority. Stable coordinate tuples avoid packed-key aliasing.
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function censusAWContent(rows,symbols,biomes){
 if(!Array.isArray(rows)||rows.length>1024||!Array.isArray(symbols)||new Set(symbols).size!==symbols.length||!Array.isArray(biomes))throw Error('invalid census inputs');
 const known=new Set(symbols),ids=new Set(),materials=new Map(),regions=new Map(biomes.map(b=>[b,{buildings:0,cells:0,stations:0,aerial:0,materials:new Set()}])),plans=[],roles=new Map();
 for(const raw of rows){
  const special=/^aw:(?:skull|raider-camp):[0-2]$/.test(raw?.id??'');
  const r=special?{...raw,biome:'golden-savannah'}:raw;
  if(!r||typeof r.id!=='string'||ids.has(r.id)||!regions.has(r.biome)||!Array.isArray(r.cells)||!r.cells.length||r.cells.length>50000)throw Error('invalid plan '+r?.id);
  ids.add(r.id);const cells=new Set(),local=new Map(),region=regions.get(r.biome),tuples=[];
  for(const c of r.cells){
   if(![c.x,c.y,c.z].every(Number.isSafeInteger)||!known.has(c.material)||c.material==='aw:air')throw Error('invalid material or coordinate '+r.id+' '+c.material);
   const key=[c.x,c.y,c.z].join(',');if(cells.has(key))throw Error('duplicate coordinate '+r.id);cells.add(key);
   local.set(c.material,(local.get(c.material)??0)+1);tuples.push([c.x,c.y,c.z,c.material]);region.materials.add(c.material);
  }
  for(const [id,count] of local){if(!materials.has(id))materials.set(id,{cells:0,plans:0,biomes:new Set()});const m=materials.get(id);m.cells+=count;m.plans++;m.biomes.add(r.biome);}
  const stations=Array.isArray(r.stations)?r.stations:[];for(const s of stations){if(typeof s.kind!=='string')throw Error('station kind');roles.set(s.kind,(roles.get(s.kind)??0)+1);}
  region.buildings++;region.cells+=cells.size;region.stations+=stations.length;region.aerial+=r.aerial===true;
  plans.push({id:r.id,biome:r.biome,cells:cells.size,stationCount:stations.length,materialCounts:[...local].sort((a,b)=>cmp(a[0],b[0])),tuples:tuples.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||cmp(a[3],b[3]))});
 }
 return {plans:plans.sort((a,b)=>cmp(a.id,b.id)),materials:[...materials].sort((a,b)=>cmp(a[0],b[0])).map(([id,m])=>({id,cells:m.cells,plans:m.plans,biomes:[...m.biomes].sort(cmp)})),regions:[...regions].map(([biome,r])=>({...r,biome,materials:[...r.materials].sort(cmp)})),stationRoles:[...roles].sort((a,b)=>cmp(a[0],b[0])),unreferencedSymbols:symbols.filter(x=>!materials.has(x)).sort(cmp),registered:false,placed:false};
}
