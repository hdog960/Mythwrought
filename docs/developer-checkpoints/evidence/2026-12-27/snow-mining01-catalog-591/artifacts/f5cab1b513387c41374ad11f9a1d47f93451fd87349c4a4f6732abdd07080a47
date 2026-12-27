import {BIOMES} from './provider.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {catalog18,census18} from './architecture-eighteen.mjs';
// Original workshop, archive, dining, shelter, sky garden and sky signal geometries.
// All fixtures are local geometry, never canonical services or awards.
const names19=[
 ['Windloom atelier','Petal record house','Gale refectory','Cloud storm shelter','Skyseed nursery','Windstar beacon'],
 ['Rootloom atelier','Sap record house','Bough refectory','Elder storm shelter','Canopy nursery','Leafstar beacon'],
 ['Gillloom atelier','Cap record house','Spore refectory','Mycelial storm shelter','Skycap nursery','Sporelight beacon'],
 ['Veil loom atelier','Mist record house','Fen refectory','Eclipse storm shelter','Moonfen nursery','Dusk beacon'],
 ['Opal loom atelier','Facet record house','Lumen refectory','Prism storm shelter','Skyfacet nursery','Aurora beacon'],
 ['Amber loom atelier','Dune record house','Sun refectory','Titan storm shelter','Skygrass nursery','Sunbone beacon']
];
const purposes19=['weaving','records','dining','storm-refuge','aerial-nursery','aerial-beacon'];
export function architecture19(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('architecture19');
 const rx=[10,12,14,9,7,5][k]+(k===5?b%3:b),rz=[15,8,10,12,8,5][k]+(k===5?Math.floor(b/3):b%3),h=[7,8,6,4,5,9][k];
 const [stone,trim,roof]=allocation17()[b].ids.slice(-3),cells=new Map(),key=(x,y,z)=>[x,y,z].join(','),put=(x,y,z,material)=>cells.set(key(x,y,z),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-3||Math.abs(z)<=rz-4:k===1?Math.abs(x)+Math.abs(z)<=rx+rz-3:k===2?Math.abs(x)<=rx-2||Math.abs(z)<=rz-2:k===3?Math.abs(x)+Math.abs(z)<=rx+rz-4:k===4?(x/rx)**2+(z/rz)**2<=1.05:true);
 const stations=[];
 function fixture(x,z,kind,height=1){for(let y=1;y<=height;y++)put(x,y,z,trim);stations.push(Object.freeze({kind,fixture:Object.freeze({x,y:1,z}),approach:Object.freeze({x:x-Math.sign(x),y:1,z})}));}
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(Math.abs(x)<=1||z===0)?trim:stone);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++){const gate=Math.abs(x)<=1&&Math.abs(z)===rz&&y<=3;const open=k===4&&y>1&&z%3!==0;const window=k===1&&y===3&&Math.abs(z)%4===1;if(!gate&&!open&&!window)put(x,y,z,stone);}
 const covered=k!==4||Math.abs(x)>=rx-3||Math.abs(z)>=rz-2;
 if(covered){put(x,h,z,roof);if(k===0&&z%5===0||k===1&&Math.abs(x)===3||k===2&&Math.abs(z)===2||k===3&&Math.abs(x)<=2||k===4&&Math.abs(x)>=rx-2||k===5&&Math.abs(x)<=1&&Math.abs(z)<=1)put(x,h+1,z,trim);}
 if(k===4&&Math.abs(x)===rx-3&&z%4===0&&Math.abs(z)<rz-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===5&&Math.abs(x)<=1&&Math.abs(z)<=1)for(let y=h+1;y<=h+3+b;y++)put(x,y,z,trim);
 }
 if(k===0)for(let z=-rz+5;z<=rz-5;z+=5)for(const x of [-rx+4,rx-4]){fixture(x,z,'loom',2);put(x,1,z+1,trim);}
 if(k===1)for(let z=-rz+3;z<=rz-3;z+=3)for(const x of [-rx+5,rx-5])fixture(x,z,'record-shelf',3);
 if(k===2)for(const x of [-rx+5,rx-5])for(let z=-rz+3;z<=rz-3;z+=4){fixture(x,z,'dining-table');put(x,1,z+1,trim);}
 if(k===3)for(let z=-rz+4;z<=rz-4;z+=4)for(const x of [-rx+4,rx-4])fixture(x,z,'refuge-bed');
 if(k===4)for(const x of [-3,3])for(const z of [-2,2])fixture(x,z,'seed-bed');
 if(k===5)for(const x of [-3,3]){fixture(x,0,'signal-control',2);fixture(x,2,'signal-supply');}
 return Object.freeze({id:'aw:architecture19:'+b+':'+k,name:names19[b][k],biome:BIOMES[b],aerial:k>=4,purpose:purposes19[k],cells:Object.freeze([...cells.values()]),stations:Object.freeze(stations),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function catalog19(){const a=catalog18();for(let b=0;b<6;b++)for(let k=0;k<6;k++)a.push(architecture19(b,k));return a;}
export function census19(){return census18(catalog19());}
