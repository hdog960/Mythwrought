// AW01/AW02 candidate: independent natural provider, not mounted into the host.
export const DIMENSION='aetherwilds_v1';
export const REVISION=2;
export const BIOMES=Object.freeze(['verdant-highlands','elderwood','fungal-expanse','dreadmire','prismatic-valley','golden-savannah']);
export const BOUNDS=Object.freeze({minY:-210,maxY:256});
const LIMIT=2**30-1, SIZE=768;
const safe=Number.isSafeInteger;
function coord(v){if(!safe(v)||Math.abs(v)>LIMIT)throw RangeError('coordinate outside candidate envelope');return v;}
function seed32(v){if(!safe(v))throw TypeError('integer world seed required');return mix((v|0)^mix(Math.floor(v/4294967296)|0)^0x5a71d3e1);}
function mix(v){v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return (v^(v>>>16))>>>0;}
function hash(s,x,z,k){return mix(s^Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^k);}
const unit=n=>n/4294967296;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function noise(s,x,z,scale,k){const u=x/scale,v=z/scale,a=Math.floor(u),b=Math.floor(v),f=smooth(u-a),g=smooth(v-b);
  return lerp(lerp(unit(hash(s,a,b,k)),unit(hash(s,a+1,b,k)),f),lerp(unit(hash(s,a,b+1,k)),unit(hash(s,a+1,b+1,k)),f),g);}
function label(s,i,j){ // rejection avoids modulo bias; separately salted from center/height
  let n=hash(s,i,j,0x32b17e93), attempt=0;
  while(n>=4294967292){n=hash(s,i,j,0x32b17e93^mix(++attempt));}
  return n%6;
}
function site(s,i,j){return {i,j,x:(i+.2+.6*unit(hash(s,i,j,0x46280ad1)))*SIZE,z:(j+.2+.6*unit(hash(s,i,j,0x71b572cf)))*SIZE,biome:label(s,i,j)};}
function nearest(s,x,z){const i=Math.floor(x/SIZE),j=Math.floor(z/SIZE), rows=[];
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const p=site(s,i+dx,j+dz);rows.push({...p,d:(x-p.x)**2+(z-p.z)**2});}
  rows.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);return rows;}
const profiles=Object.freeze([
  ['dreamwood','verdant-stone',30,10,5],
  ['living-bark','rootstone',43,16,7],
  ['cyan-mycelium','glowing-fungal-stone',35,13,10],
  ['bog-clay','cursed-stone',20,5,3],
  ['radiant-moss','refracted-marble',39,17,7],
  ['woven-grass','gold-sandstone',29,11,6]
]);
export function dimensionChunkKey(d,cx,cz,section){if(d!=='main'&&d!==DIMENSION)throw TypeError('unknown dimension');return [d,coord(cx),coord(cz),coord(section)].join(':');}
export function candidateMetadata(seed){return Object.freeze({dimension:DIMENSION,revision:REVISION,seed:seed32(seed)});}
export function createAetherwildsProvider({worldSeed,isolatedCandidate=false}={}){
  if(isolatedCandidate!==true)throw Error('candidate not enabled');
  const metadata=candidateMetadata(worldSeed),s=metadata.seed;
  function surface(x,z){coord(x);coord(z);
    const rows=nearest(s,x,z),a=rows[0],p=profiles[a.biome];
    const near=Math.sqrt(a.d),weights=rows.map(v=>smooth(Math.max(0,1-(Math.sqrt(v.d)-near)/100)));
    const total=weights.reduce((a,b)=>a+b,0),blend=k=>rows.reduce((sum,v,i)=>sum+weights[i]*profiles[v.biome][k],0)/total;
    const large=noise(s,x,z,164,0x51c930c5)*2-1,small=noise(s,x,z,27,0x22b4a713)*2-1;
    const elevation=blend(2)+large*blend(3)+small*blend(4),height=Math.floor(elevation);
    return Object.freeze({biome:BIOMES[a.biome],region:[a.i,a.j].join(':'),height,elevation,verdantWeight:rows.reduce((sum,v,i)=>sum+(v.biome===0?weights[i]:0),0)/total,biomeWeights:Object.freeze(BIOMES.map((_,b)=>rows.reduce((sum,v,i)=>sum+(v.biome===b?weights[i]:0),0)/total)),top:'aw:'+p[0],stone:'aw:'+p[1]});}
  function cell(x,y,z){coord(y);if(y<BOUNDS.minY||y>BOUNDS.maxY)throw RangeError('outside physical height');const p=surface(x,z);
    if(y===BOUNDS.minY)return 'aw:deep-aetherstone';
    if(y>p.height)return 'aw:air';
    return y===p.height?p.top:y>=p.height-3?'aw:subsoil':p.stone;}
  function arrival(){ // search real generated Verdant sites, never override the sampler.
    for(let radius=0;radius<=24;radius++)for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
      if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;
      const p=site(s,i,j);if(p.biome!==0)continue;
      for(let oz=-48;oz<=48;oz+=8)for(let ox=-48;ox<=48;ox+=8){
        const x=Math.floor(p.x)+ox,z=Math.floor(p.z)+oz,h=surface(x,z).height;
        let ok=true;
        for(let dz=-2;dz<=2&&ok;dz++)for(let dx=-2;dx<=2;dx++){const c=surface(x+dx,z+dz);if(c.biome!==BIOMES[0]||Math.abs(c.height-h)>1){ok=false;break;}}
        if(ok)return Object.freeze({dimension:DIMENSION,x:x+.5,feet:h+1,z:z+.5});
      }
    }
    throw Error('no safe candidate arrival in bounded search');
  }
  return Object.freeze({metadata,surface,cell,arrival,chunkKey:(cx,cz,section)=>dimensionChunkKey(DIMENSION,cx,cz,section)});
}
