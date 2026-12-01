import {BIOMES} from './provider.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {catalog19} from './architecture-nineteen.mjs';
import {census18} from './architecture-eighteen.mjs';
// Original regional floor plans; fixtures are geometry only, no service authority.
const names20=[
 ['Wind forge court','Petal orchard house','Gale cookhouse','Cloud council chamber','Sky rope depot','Windward landing hall'],
 ['Root forge court','Sap orchard house','Bough cookhouse','Elder council chamber','Canopy rope depot','Leafward landing hall'],
 ['Gill forge court','Cap orchard house','Spore cookhouse','Mycelial council chamber','Skycap rope depot','Sporeward landing hall'],
 ['Veil forge court','Fen orchard house','Mist cookhouse','Eclipse council chamber','Moonfen rope depot','Duskward landing hall'],
 ['Opal forge court','Facet orchard house','Lumen cookhouse','Prism council chamber','Skyfacet rope depot','Aurora landing hall'],
 ['Bone forge court','Amber orchard house','Sun cookhouse','Titan council chamber','Skygrass rope depot','Sunward landing hall']
];
const purposes20=['smithing','gardening','cooking','council','aerial-rigging','aerial-landing'];
export function architecture20(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('architecture20');
 const rx=[13,15,11,16,6,9][k]+(k>=4?b%3:b),rz=[9,12,15,11,7,6][k]+(k>=4?Math.floor(b/3):b%3),h=[8,6,7,10,6,4][k];
 const [stone,trim,roof]=allocation17()[b].ids.slice(-3),cells=new Map(),key=(x,y,z)=>[x,y,z].join(','),put=(x,y,z,material)=>cells.set(key(x,y,z),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-2||Math.abs(z)<=rz-3:k===1?Math.abs(x)+Math.abs(z)<=rx+rz-5:k===2?Math.abs(x)<=rx-4||Math.abs(z)<=rz-5:k===3?(x/rx)**2+(z/rz)**2<=1.03:k===4?true:Math.abs(x)+Math.abs(z)<=rx+rz-3);
 const stations=[];
 function fixture(x,z,kind,height=1){for(let y=1;y<=height;y++)put(x,y,z,trim);stations.push(Object.freeze({kind,fixture:Object.freeze({x,y:1,z}),approach:Object.freeze({x:x-Math.sign(x),y:1,z})}));}
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(Math.abs(x)<=1||z===0)?trim:stone);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++){const gate=Math.abs(x)<=1&&Math.abs(z)===rz&&y<=3;const open=(k===1||k===5)&&y>=2&&Math.abs(z)%4!==0;const pane=k===3&&y===4&&Math.abs(x)%4===1;if(!gate&&!open&&!pane)put(x,y,z,stone);}
 const covered=(k!==1&&k!==5)||Math.abs(x)>=rx-3||Math.abs(z)>=rz-2;
 if(covered){put(x,h,z,roof);if(k===0&&Math.abs(x)===rx-4||k===1&&z%4===0||k===2&&x%5===0||k===3&&Math.abs(z)===3||k===4&&Math.abs(x)===2||k===5&&Math.abs(z)===rz)put(x,h+1,z,trim);}
 if((k===1||k===5)&&Math.abs(x)===rx-3&&z%4===0&&Math.abs(z)<rz-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===4&&Math.abs(x)<=1&&Math.abs(z)<=1)for(let y=h+1;y<=h+2+b;y++)put(x,y,z,trim);
 }
 if(k===0)for(const x of [-rx+4,rx-4])for(let z=-rz+4;z<=rz-4;z+=5){fixture(x,z,'forge-anvil',2);put(x,1,z+1,trim);}
 if(k===1)for(const x of [-5,5])for(let z=-rz+4;z<=rz-4;z+=4)fixture(x,z,'orchard-bed');
 if(k===2)for(const x of [-rx+5,rx-5])for(let z=-rz+6;z<=rz-6;z+=4){fixture(x,z,'cook-bench',2);put(x,1,z+1,trim);}
 if(k===3)for(const x of [-6,6])for(const z of [-4,0,4])fixture(x,z,'council-seat');
 if(k===4)for(const x of [-3,3])for(const z of [-3,1])fixture(x,z,'rigging-rack',2);
 if(k===5)for(const x of [-3,3])for(const z of [-2,2])fixture(x,z,'landing-marker');
 return Object.freeze({id:'aw:architecture20:'+b+':'+k,name:names20[b][k],biome:BIOMES[b],aerial:k>=4,purpose:purposes20[k],cells:Object.freeze([...cells.values()]),stations:Object.freeze(stations),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function catalog20(){const a=catalog19();for(let b=0;b<6;b++)for(let k=0;k<6;k++)a.push(architecture20(b,k));return a;}
export function census20(){return census18(catalog20());}
