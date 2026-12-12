export const TREE_SPECIES=Object.freeze(['dreamwood-tree','silver-willow','lantern-lily']);
export const TREE_MATERIALS=Object.freeze([
 ['aw:dreamwood-trunk','#8b6945','#bfa06d'],['aw:dreamwood-canopy','#77bc62','#c5ef9d'],
 ['aw:silver-willow-trunk','#b2b9c2','#e4e8e9'],['aw:silver-willow-leaves','#80bfa9','#b9e7d1'],
 ['aw:lantern-lily-stem','#4b9a68','#8ac381'],['aw:lantern-lily-bloom','#ffcb65','#fff0b6']
].map(Object.freeze));
const th=(s,i,j)=>{let n=Math.imul(s^Math.imul(i,0x4f123bb5)^Math.imul(j,0x7139d29),0x85ebca6b);return(n^(n>>>16))>>>0;};
export function treePlan(seed,i,j,surface){
 const n=th(seed,i,j);if(n%3!==0)return null;
 const x=i*16+8,z=j*16+8,p=surface(x,z);
 if(Math.abs(((z%256)+256)%256-32)<=8||p.biome!=='verdant-highlands'||p.height>100)return null;
 for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const q=surface(x+dx,z+dz);if(q.biome!==p.biome||Math.abs(q.height-p.height)>1)return null;}
 return Object.freeze({x,z,y:p.height+1,species:TREE_SPECIES[(n>>>9)%3]});
}
export function treeCell(p,x,y,z){
 if(!p)return null;const u=x-p.x,v=z-p.z,t=y-p.y,r=Math.hypot(u,v);
 if(t<0||t>11||r>5)return null;
 if(p.species===TREE_SPECIES[0]){
 if(u===0&&v===0&&t<=8)return 'aw:dreamwood-trunk';
 if((r/4.5)**2+((t-8)/3)**2<1)return 'aw:dreamwood-canopy';
 }else if(p.species===TREE_SPECIES[1]){
 if(u===0&&v===0&&t<=7)return 'aw:silver-willow-trunk';
 if(t>=4&&t<=9&&r<4.5&&(t>=7||r>2.8))return 'aw:silver-willow-leaves';
 }else{
 if(u===0&&v===0&&t<=3)return 'aw:lantern-lily-stem';
 if(t>=3&&t<=5&&Math.abs(u)+Math.abs(v)<=3&&(t===4||r<1.5))return 'aw:lantern-lily-bloom';
 }
 return null;
}
export const TREE_HARVEST_PROPOSALS=Object.freeze([
 ['aw:dreamwood-trunk','dreamwood-log','natural timber'],
 ['aw:silver-willow-leaves','silver-willow-cutting','renewable cutting'],
 ['aw:lantern-lily-bloom','lantern-lily-pollen','mature harvest']
].map(([source,item,method])=>Object.freeze({source,item,method,status:'owner-item-and-transaction-unresolved'})));
