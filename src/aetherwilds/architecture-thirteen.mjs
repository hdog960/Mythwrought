import {BIOMES} from './provider.mjs';
export const MATERIAL13=Object.freeze([
 ['aw:meadow-marble','#b9cdb5','#e4e7c8'],['aw:wind-woven-panel','#a2be88','#dbe6b9'],['aw:cloudstone-inlay','#c0d7d2','#ecf0de'],
 ['aw:rootstone-tile','#796448','#c4a376'],['aw:elder-sapwood','#ad875b','#e0c69a'],['aw:canopy-mosaic','#83a86d','#d3c68f'],
 ['aw:sporestone-tile','#b28dc3','#e5bed8'],['aw:mycelium-plaster','#81b7a5','#d5e2be'],['aw:parasol-inlay','#d495b7','#a874a9'],
 ['aw:hauntstone-tile','#53596a','#9390a6'],['aw:ghostwood-panel','#7b7989','#b3b1bf'],['aw:eclipse-mosaic','#60576e','#b1a3ba'],
 ['aw:prism-marble','#a0cddd','#ead7eb'],['aw:glassleaf-panel','#92c6bb','#dcebd4'],['aw:aurora-inlay','#b4afd9','#e5e1b6'],
 ['aw:goldstone-tile','#c6a16b','#f2d4a0'],['aw:sun-acacia-panel','#9b774b','#ddbd88'],['aw:titan-mosaic','#cdb797','#efe2bd']
].map(Object.freeze));
const names13=[['Wind garden pavilion','Cloud relay tower','Wind cistern','Meadow root cellar'],['Canopy meeting hall','Sap distillery','Root sanctuary','Elder aqueduct'],['Parasol shrine','Mycelial research hall','Spore vault','Fungal reservoir'],['Eclipse chapel','Mist manor','Warden crypt','Drowned archive'],['Aurora observatory','Reflecting pavilion','Prism vault','Crystal archive'],['Bone watchhall','Sun market','Titan catacomb','Dune water vault']];
export function architecture13(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>3)throw RangeError('shape');
 const rx=9+b+(k%2)*2,rz=8+(5-b)%4+(k%2)*2,h=k<2?7+k:5+k%2,below=k>=2;
 const [wall,trim,roof]=MATERIAL13.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)+Math.abs(z)<=rx+rz-3:k===1?Math.abs(x)<=rx-2||Math.abs(z)<rz/2:k===2?(x/rx)**2+(z/rz)**2<=1.04:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,(Math.abs(x)<=1||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(k===0&&Math.abs(x)===4&&z%5===0||k===1&&Math.abs(x)===rx-3&&Math.abs(z)%4===0||k===2&&Math.abs(x)===3&&Math.abs(z)===4||k===3&&Math.abs(x)>2&&Math.abs(x)<rx-1&&z===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(!below&&(k===0?Math.abs(z)%4===0:Math.abs(x)<=2))put(x,h+1,z,trim);
 }
 return Object.freeze({id:'aw:architecture13:'+b+':'+k,name:names13[b][k],biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
