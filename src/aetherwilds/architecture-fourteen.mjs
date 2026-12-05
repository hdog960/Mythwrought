import {BIOMES} from './provider.mjs';
export const MATERIAL14=Object.freeze([
 ['aw:petal-brick','#a8be88','#efdfb8'],['aw:wind-rune-stone','#bacbd0','#e3e9e0'],['aw:meadow-shingle','#8da677','#c9d4a0'],
 ['aw:root-porcelain','#ad9069','#dfcbaa'],['aw:elder-braid','#85734d','#cabd83'],['aw:canopy-shingle','#8ca764','#c5dba1'],
 ['aw:spore-marble','#bda0cc','#e9c3d8'],['aw:cap-rune-stone','#9874b0','#c4e0d2'],['aw:mycelium-shingle','#86a6a2','#c0d9cb'],
 ['aw:mire-marble','#696976','#a7a2b8'],['aw:shadow-rune-stone','#535369','#a69cba'],['aw:veil-shingle','#7a8587','#b8c5c1'],
 ['aw:aurora-brick','#a5cddd','#f1d2ea'],['aw:lumen-rune-stone','#a9a3d9','#e6e4bf'],['aw:prism-shingle','#8ebbc8','#d3e6e9'],
 ['aw:bone-brick','#cfbd99','#f3e4c0'],['aw:titan-rune-stone','#a78354','#e9c991'],['aw:sun-shingle','#c5a36c','#edd3a2']
].map(Object.freeze));
const names14=[['Petal hospice','Wind chime court','Cloud granary','Buried meadow shrine'],['Root infirmary','Canopy dining hall','Bark granary','Root memory vault'],['Spore apothecary','Cap festival court','Mycelium granary','Spore memory vault'],['Mist hospice','Veil memorial court','Dusk storehouse','Shadow ossuary'],['Prism infirmary','Aurora music court','Lumen storehouse','Crystal reliquary'],['Sun hospice','Titan memorial court','Dune granary','Bone sanctuary']];
export function architecture14(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>3)throw RangeError('shape');
 const rx=9+b+(k===1?3:0),rz=9+(b%3)+k,h=k===1?5:k===3?5:7,below=k===3;
 const [wall,trim,roof]=MATERIAL14.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-2||Math.abs(z)<=rz-3:k===1?(x/rx)**2+(z/rz)**2<=1.04:k===2?Math.abs(x)+Math.abs(z)<=rx+rz-3:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,Math.abs(x)<=1?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 if(k!==1||Math.abs(x)>=rx-3||Math.abs(z)>=rz-3)put(x,h,z,roof);
 if(k===0&&Math.abs(x)===rx-4&&Math.abs(z)%5===0&&Math.abs(z)<rz-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===1&&Math.abs(x)===rx-4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===2&&Math.abs(x)===rx-5&&Math.abs(z)%4<=1&&Math.abs(z)<rz-4)for(let y=1;y<=2;y++)put(x,y,z,trim);
 if(k===3&&z===0&&Math.abs(x)>2&&Math.abs(x)<rx-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:architecture14:'+b+':'+k,name:names14[b][k],biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
