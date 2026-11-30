import {BIOMES} from './provider.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {catalog20} from './architecture-twenty.mjs';
import {census18} from './architecture-eighteen.mjs';
// Six original small-scale civic and sky architecture families.
const names21=[
 ['Gale wayside refuge','Petal dye court','Wind instrument hall','Cloud memorial','Sky grain locker','Windwatch lantern'],
 ['Root wayside refuge','Sap dye court','Bough instrument hall','Elder memorial','Canopy grain locker','Leafwatch lantern'],
 ['Gill wayside refuge','Cap dye court','Spore instrument hall','Mycelial memorial','Skycap grain locker','Sporewatch lantern'],
 ['Mist wayside refuge','Veil dye court','Fen instrument hall','Eclipse memorial','Moonfen grain locker','Duskwatch lantern'],
 ['Opal wayside refuge','Facet dye court','Lumen instrument hall','Prism memorial','Skyfacet grain locker','Aurorawatch lantern'],
 ['Amber wayside refuge','Dune dye court','Sun instrument hall','Titan memorial','Skygrass grain locker','Sunwatch lantern']
];
const purposes=['wayside-refuge','dyeing','instrument-making','memorial','aerial-grain-storage','aerial-lantern'];
export function architecture21(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('architecture21');
 const rx=[4,10,12,9,5,6][k]+(k===0||k>=4?b%3:b),rz=[5,13,8,15,6,7][k]+(k===0||k>=4?Math.floor(b/3):b%3),h=[4,6,9,8,5,7][k];
 const [stone,trim,roof]=allocation17()[b].ids.slice(-3),cells=new Map(),key=(x,y,z)=>[x,y,z].join(','),put=(x,y,z,material)=>cells.set(key(x,y,z),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?true:k===1?Math.abs(x)+Math.abs(z)<=rx+rz-4:k===2?Math.abs(x)<=rx-4||Math.abs(z)<=rz-2:k===3?Math.abs(x)<=rx-3||Math.abs(z)<=rz-5:k===4?Math.abs(x)+Math.abs(z)<=rx+rz-2:(x/rx)**2+(z/rz)**2<=1.03);
 const stations=[];
 function fixture(x,z,kind,height=1){for(let y=1;y<=height;y++)put(x,y,z,trim);stations.push(Object.freeze({kind,fixture:Object.freeze({x,y:1,z}),approach:Object.freeze({x:x-Math.sign(x),y:1,z})}));}
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(Math.abs(x)<=1||z===0)?trim:stone);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++){const gate=Math.abs(x)<=1&&Math.abs(z)===rz&&y<=3;const open=(k===1||k===3)&&y>=2&&z%3!==0;const pane=k===2&&y===4&&Math.abs(z)%3===1;if(!gate&&!open&&!pane)put(x,y,z,stone);}
 const covered=(k!==1&&k!==3)||Math.abs(x)>=rx-3||Math.abs(z)>=rz-3;
 if(covered){put(x,h,z,roof);if(k===0&&x===0||k===1&&Math.abs(z)===rz-1||k===2&&Math.abs(x)===4||k===3&&Math.abs(z)===3||k===4&&x%3===0||k===5&&Math.abs(x)<=1&&Math.abs(z)<=1)put(x,h+1,z,trim);}
 if((k===1||k===3)&&Math.abs(x)===rx-3&&z%5===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===5&&Math.abs(x)<=1&&Math.abs(z)<=1)for(let y=h+1;y<=h+3+b;y++)put(x,y,z,trim);
 }
 if(k===0)for(const x of [-rx+1,rx-1]){fixture(x,0,'rest-bench');fixture(x,-2,'supply-box');}
 if(k===1)for(const x of [-5,5])for(let z=-rz+4;z<=rz-4;z+=4)fixture(x,z,'dye-vat',2);
 if(k===2)for(const x of [-rx+5,rx-5])for(let z=-rz+3;z<=rz-3;z+=4){fixture(x,z,'instrument-bench');put(x,1,z+1,trim);}
 if(k===3)for(const x of [-4,4])for(const z of [-5,0,5])fixture(x,z,'memorial-plinth',3);
 if(k===4)for(const x of [-3,3])for(const z of [-2,2])fixture(x,z,'grain-bin',2);
 if(k===5)for(const x of [-3,3])for(const z of [-2,2])fixture(x,z,'lantern-control');
 return Object.freeze({id:'aw:architecture21:'+b+':'+k,name:names21[b][k],biome:BIOMES[b],aerial:k>=4,purpose:purposes[k],cells:Object.freeze([...cells.values()]),stations:Object.freeze(stations),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function catalog21(){const a=catalog20();for(let b=0;b<6;b++)for(let k=0;k<6;k++)a.push(architecture21(b,k));return a;}
export function census21(){return census18(catalog21());}
