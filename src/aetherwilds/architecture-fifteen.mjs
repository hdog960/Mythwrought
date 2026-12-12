import {BIOMES} from './provider.mjs';
export const MATERIAL15=Object.freeze([
 ['aw:petal-plaster','#c5d9ad','#f0dfc6'],['aw:windwood','#91af82','#d2dcb4'],['aw:cloud-brick','#b6ced3','#e5eee9'],
 ['aw:elder-porcelain','#c3a079','#ead8b5'],['aw:sapstone','#89714c','#c6ab7c'],['aw:root-shingle','#8f9b64','#c7cb9c'],
 ['aw:cap-porcelain','#c6a6d6','#efd5df'],['aw:sporewood','#9e7eac','#c4decf'],['aw:gill-mosaic','#b4d1bf','#e8b8ce'],
 ['aw:mist-porcelain','#83818e','#b6afc8'],['aw:eclipse-stone','#58596c','#a3a0b6'],['aw:fen-shingle','#778b80','#c4cfc3'],
 ['aw:opal-porcelain','#add1e7','#efd6ee'],['aw:facetwood','#a9a1d0','#e2dcca'],['aw:glint-mosaic','#9bd3cd','#e9e8b9'],
 ['aw:titan-porcelain','#d9c5a1','#f1e0bf'],['aw:amberwood','#b58e58','#e7c693'],['aw:sun-mosaic','#cdb278','#eedab1']
].map(Object.freeze));
const names15=[['Petal farmstead','Wind library','Meadow bathhouse','Cloud bell hall','Dreamwood lodge','Wind reliquary cellar'],['Sap farmstead','Root archive','Canopy bathhouse','Elder bell hall','Bough lodge','Buried sap sanctuary'],['Cap farmstead','Spore library','Fungal bathhouse','Mycelium bell hall','Gill lodge','Spore reliquary cellar'],['Fen farmstead','Mist library','Veil bathhouse','Eclipse bell hall','Dusk lodge','Buried veil sanctuary'],['Glint farmstead','Opal library','Prism bathhouse','Aurora bell hall','Facet lodge','Crystal reliquary cellar'],['Sun farmstead','Titan library','Amber bathhouse','Bone bell hall','Dune lodge','Buried titan sanctuary']];
export function architecture15(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('shape');
 const rx=8+b+(k%3)*2,rz=9+(b%3)+Math.floor(k/2)*2,h=[5,8,6,10,7,5][k],below=k===5;
 const [wall,trim,roof]=MATERIAL15.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-2||Math.abs(z)<=rz-3:k===1?Math.abs(x)+Math.abs(z)<=rx+rz-3:k===2?(x/rx)**2+(z/rz)**2<=1.05:k===3?Math.abs(x)<=rx-3||Math.abs(z)<=rz-4:k===4?Math.abs(x)<=rx-2||Math.abs(z)>rz-3:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(x===0||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 // Separate functional layouts with circulation preserved.
 if(k===0&&Math.abs(x)===rx-4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)put(x,1,z,trim);
 if(k===1&&Math.abs(x)===rx-4&&Math.abs(z)%4<=1&&Math.abs(z)<rz-3)for(let y=1;y<=3;y++)put(x,y,z,trim);
 if(k===2&&Math.abs(x)===4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)put(x,1,z,trim);
 if(k===3&&Math.abs(x)===3&&Math.abs(z)===4)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===4&&Math.abs(x)===rx-4&&Math.abs(z)%5===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===5&&z===0&&Math.abs(x)>2&&Math.abs(x)<rx-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===3&&Math.abs(x)<=2&&Math.abs(z)<=2)for(let y=h+1;y<=h+3;y++)put(x,y,z,trim);
 if(k===4&&Math.abs(x)<=1)put(x,h+1,z,trim);
 }
 return Object.freeze({id:'aw:architecture15:'+b+':'+k,name:names15[b][k],biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
