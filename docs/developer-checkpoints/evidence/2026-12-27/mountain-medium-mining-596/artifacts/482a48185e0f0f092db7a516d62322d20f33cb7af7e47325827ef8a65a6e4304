import {BIOMES} from './provider.mjs';
import {MATERIAL10} from './content-ten.mjs';
export const MATERIAL11=Object.freeze([
 ['aw:windstone','#b6c7c0','#e0e9cf'],['aw:meadow-timber','#97b67a','#d0d9a6'],['aw:cloud-ceramic','#d2e1da','#98b9b1'],
 ['aw:elder-heartbrick','#795f43','#c6a575'],['aw:root-weave','#8b7955','#b8aa7a'],['aw:canopy-glass','#91bb92','#d9e5b0'],
 ['aw:spore-brick','#b48fc4','#dbb9dc'],['aw:fungal-fiberboard','#789c8c','#b3d7ba'],['aw:cap-mosaic','#e2a2b5','#a67eaa'],
 ['aw:veil-brick','#52546a','#85859d'],['aw:mire-shale','#67767b','#a3b8b9'],['aw:dusk-timber','#74677e','#b7a5c0'],
 ['aw:facet-paver','#a1d6e0','#e6c9e7'],['aw:prism-ceramic','#8ab7cc','#d4e5e0'],['aw:opal-wood','#b6accf','#e7d6df'],
 ['aw:giant-bone','#d1bf9f','#f2e3bf'],['aw:sun-dressed-stone','#c58e50','#f1cb8a'],['aw:raider-adobe','#9a6946','#c9a06e']
].map(Object.freeze));
const key11=(x,y,z)=>[x,y,z].join(',');
export function skullRuin11(variant){
 if(!Number.isInteger(variant)||variant<0||variant>2)throw RangeError('variant');
 const cells=new Map(),put=(x,y,z,material)=>cells.set(key11(x,y,z),Object.freeze({x,y,z,material}));
 const rx=14+variant*3,rz=10+variant*2,H=18+variant*4,bone='aw:giant-bone',floor='aw:sun-dressed-stone';
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++)if((x/rx)**2+(z/rz)**2<=1)put(x,0,z,floor);
 // Broad cranial shell, separated paired sockets and a central nasal opening.
 for(let y=1;y<=H;y++)for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){
 const q=(x/rx)**2+(z/rz)**2+((y-H*.40)/(H*.62))**2;
 if(q>1||q<.69)continue;
 if(z>=rz*.35&&((Math.abs(Math.abs(x)-rx*.43)<3+variant&&y>=H*.43&&y<=H*.68)||(Math.abs(x)<2&&y>=3&&y<H*.46)))continue;
 if(Math.abs(x)<=2&&y<=3)continue;
 put(x,y,z,bone);
 }
 // Jaw rails and individual tooth pillars attached to solid ground.
 for(const side of [-1,1])for(let z=-2;z<=rz+4;z++)for(let x=side*(rx-3)-1;x<=side*(rx-3)+1;x++)put(x,0,z,bone);
 for(let x=-rx+3;x<=rx-3;x+=3)if(Math.abs(x)>2)for(let y=0;y<=3+variant;y++)put(x,y,rz+2,bone);
 // Unbroken approach through mouth; floor extends through front and rear.
 for(let z=-rz-2;z<=rz+5;z++)for(let x=-2;x<=2;x++)put(x,0,z,floor);
 return Object.freeze({id:'aw:skull:'+variant,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz-2},{x:0,y:1,z:rz+5}].map(Object.freeze)),height:H});
}
export function raiderCamp11(variant){
 if(!Number.isInteger(variant)||variant<0||variant>2)throw RangeError('variant');
 const rx=13+variant*2,rz=10+variant*2,cells=new Map(),put=(x,y,z,material)=>cells.set(key11(x,y,z),Object.freeze({x,y,z,material}));
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){put(x,0,z,'aw:sun-dressed-stone');if(Math.abs(x)===rx||Math.abs(z)===rz)for(let y=1;y<=4;y++)if(!(Math.abs(x)<=2&&y<=3))put(x,y,z,'aw:raider-adobe');}
 for(const side of [-1,1])for(const cz of [-4,4]){const cx=side*(rx-5);for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
 if(Math.abs(x-cx)===3||Math.abs(z-cz)===3)for(let y=1;y<=3;y++)if(!(x===cx-side*3&&z===cz&&y<=2))put(x,y,z,'aw:raider-adobe');
 put(x,4,z,'aw:dune-wood');
 }}
 return Object.freeze({id:'aw:raider-camp:'+variant,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
// Additional distinct original structures, local blueprint only.
export function architecture11(b,below=false){
 const rx=[8,10,9,8,12,11][b],rz=[8,7,10,6,8,9][b],h=below?4:7,cells=new Map(),[stone,trim,roof]=MATERIAL11.slice(b*3,b*3+3).map(v=>v[0]);
 const put=(x,y,z,material)=>cells.set(key11(x,y,z),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(b%2===0||Math.abs(x)+Math.abs(z)<=rx+rz-2);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,stone);const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,stone);
 // Side chambers or open pillars frame an unobstructed axial aisle.
 if(Math.abs(x)===3+b%3&&z%5===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 put(x,h,z,roof);
 if(!below&&Math.abs(z)%3===0)put(x,h+1,z,trim);
 }
 return Object.freeze({id:'aw:architecture11:'+b+':'+(+below),biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
