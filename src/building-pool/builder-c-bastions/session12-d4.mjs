// Original protected #241 m1-weave-diadem-folios.test.mjs normalized occupied XYZ D4 method.
const key=(x,y,z)=>x+','+y+','+z;
export function orientOccupied(b,t){const a=b.voxels.map(v=>{let x=v.x,z=v.z;switch(t%4){case 1:[x,z]=[-z,x];break;case 2:x=-x;z=-z;break;case 3:[x,z]=[z,-x];break;}if(t>=4)x=-x;return [x,v.y,z]});let xmin=Infinity,zmin=Infinity;for(const v of a){xmin=Math.min(xmin,v[0]);zmin=Math.min(zmin,v[2])}return new Set(a.map(([x,y,z])=>key(x-xmin,y,z-zmin)))}
export function occupiedD4(a,b){const one=orientOccupied(a,0);let max=0;for(let t=0;t<8;t++){const two=orientOccupied(b,t),small=one.size<two.size?one:two,big=small===one?two:one;let common=0;for(const x of small)if(big.has(x))common++;max=Math.max(max,common/(one.size+two.size-common))}return max}
