import {enchantedTreeCandidateAtSite,planEnvironmentalColumn,keepLegacyGroveTree} from '../l9-game/src/manual-biomes/environment-v7.mjs';
import {VoxelWorld,baseBlock,terrainHeight,chunkCoord,CHUNK_SIZE}from '../l9-game/src/voxel.mjs';
import {voxelLandmarksForChunk} from '../l9-game/src/voxel-landmarks.mjs';
import {v6BiomeAt}from '../l9-game/src/manual-biomes/v6-balanced-biomes.mjs';
import {readFileSync as read} from 'node:fs';
const registrations=[JSON.parse(read('moonbough.json'))];
import {settlementClassAtRegion,matchesPrimarySettlementBiome}from'../l9-game/src/civilization/site-discovery.mjs';
const [seed,begin,end,firstW]=process.argv.slice(2).map(Number);
function roll(x,z,seed){
 let n=Math.imul(x,0x7feb352d)^Math.imul(z,0x846ca68b)^(seed|0);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
// Ranking only. Full native bearing, tree, water, foundation and legal door checks follow.
function estimate(x,z,seed){
 const source=v6BiomeAt(x,z,seed);if(source?.name!=='enchanted')return -100;
 const t=Math.min(1,Math.max(0,(source.weight-.35)/.65)),blend=t*t*(3-2*t);
 const old=terrainHeight(x,z,seed),phase=(seed%223)*.19;
 const wind=.5+.5*Math.sin(x*.06+z*.022+phase+Math.sin(z*.025)*.75);
 return Math.round(old+2.1*wind*blend)
}
let n=0;
for(let rx=begin;rx<end;rx++)for(let rz=+process.argv[6];rz<=+process.argv[7];rz++){
 if(settlementClassAtRegion(seed,rx,rz)!=='village'||!matchesPrimarySettlementBiome(seed,rx,rz,'enchanted-forest'))continue;
 const W=768,X=rx*W,Z=rz*W;
 const T=performance.now();
 const R=W+1,tot=new Int32Array(R*R),tot2=new Int32Array(R*R);
 for(let i=0;i<W/8;i++)for(let j=0;j<W/8;j++){
   const tx=rx*96+i,tz=rz*96+j;
   const x=tx*8+2+Math.floor(roll(tx,tz,seed+51)*4),z=tz*8+2+Math.floor(roll(tx,tz,seed+89)*4);
   const b=v6BiomeAt(x,z,seed),k=(x-X+1)*R+z-Z+1;
   if(!b||b.name!=='enchanted'){tot[k]=100;continue;}
   if(b.weight<.65||roll(tx,tz,seed)>=.52)continue;
   tot[k]=1;
 }
 for(let k=R+1;k<tot.length;k++)if(k%R)tot[k]+=tot[k-1]+tot[k-R]-tot[k-R-1];
 const offers=[];
 const memo=new Map(),top=(x,z)=>{const k=x*1e6+z;if(!memo.has(k))memo.set(k,estimate(x,z,seed));return memo.get(k);};
 for(const c of registrations.filter(c=>c.dimensions[0]>=firstW)){
  const [width,,depth]=c.dimensions,w=width+2*c.setbacks,h=depth+2*c.setbacks;
  const prospects=[];
  for(let i=8;i<=W-w-8;i++)if((i+1)%16===8||(i+1)%16===9)for(let j=15;j<=W-h-8;j++)if((j+1)%16===1){
   const k=i*R+j,v=tot[k]+tot[k+w*R+h]-tot[k+w*R]-tot[k+h];
   if(v>0)continue;
   const x=X+i+c.setbacks,z=Z+j+c.setbacks;
   if(Math.abs(Math.floor((x+29)/16)-Math.floor((x+54)/16))>1||Math.abs(Math.floor((z+46)/16)-Math.floor((z+15)/16))>1)continue;let lo=99,hi=0;
   outer:for(let u=-1;u<=width;u+=6)for(let a=-1;a<=depth;a+=6){const y=top(x+u,z+a);hi=Math.max(hi,y);lo=Math.min(lo,y);if(hi-lo>5)break outer}
   if(hi-lo>5)continue;
   const sides=[[-1,-1],[width,-1],[width,depth],[-1,depth]];
   for (const [u,v]of sides) {const y=top(x+u,z+v);hi=Math.max(hi,y);lo=Math.min(lo,y);}
   if(hi-lo>5)continue;
   let l=99;
   for(let u=3;u<width-3;u+=4)for(let a=4;a<depth-3;a+=4){
     const yy=top(x+u,z+a);l=Math.min(l,yy);hi=Math.max(hi,yy);
   }
   if(hi-l>5)continue;
   const apron=estimate(x+23,z-2,seed);if(hi-apron>5)continue;prospects.push({x,z,raw:v,grade:hi-lo,score:hi-lo+Math.max(0,hi-apron)*.35});
  }
  if(prospects.length)offers.push({width,depth,prospects:prospects.sort((a,b)=>a.score-b.score).slice(0,400)});
 }
 if(offers.length)console.log(JSON.stringify({seed,rx,rz,offers}));
 if(++n>=6400)process.exit(0);if(n%200===0)console.error(n,rx,rz);
}
