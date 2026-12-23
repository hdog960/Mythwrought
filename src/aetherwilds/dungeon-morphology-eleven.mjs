import {BIOMES} from './provider.mjs';
import {MATERIAL11} from './architecture-eleven.mjs';
export const DUNGEON_THEMES11=Object.freeze(['Wind Reliquary','Root Labyrinth','Spore Sanctum','Eclipse Crypt','Prism Archive','Sunken Giant Tomb']);
export function dungeonRoom11(b){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('region');
 const rx=[9,12,10,8,11,13][b],rz=[10,9,11,12,10,8][b],h=[6,8,7,6,9,7][b],cells=new Map();
 const [stone,trim,roof]=MATERIAL11.slice(b*3,b*3+3).map(v=>v[0]);
 const put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(b!==4||Math.abs(x)+Math.abs(z)<=rx+rz-4);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,Math.abs(x)<=1?trim:stone);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>!inside(x+u,z+v));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,stone);
 put(x,h,z,roof);
 const pillar=b===0?Math.abs(x)===4&&z%5===0:b===1?Math.abs(z)===4&&Math.abs(x)===6:b===2?Math.abs(x)===5&&Math.abs(z)===5:b===3?Math.abs(x)===3&&z%4===0:b===4?Math.abs(x)===6&&Math.abs(z)===3:Math.abs(x)===7&&z%4===0;
 if(pillar)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:dungeon-room:'+b+':entry',biome:BIOMES[b],theme:DUNGEON_THEMES11[b],cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze)),encounterAnchor:Object.freeze({x:0,y:1,z:0})});
}
export const FORMATIONS11=Object.freeze(['wind-ripple terraces','root-bowl ridges','spore crown hill','mire step basin','prismatic wave bluff','sun-carved basin']);
export function terrain11(b,x,z){const r=Math.hypot(x,z);if(r>=50)return 0;const f=(1-r/50)**2;
 switch(b){case 0:return 12*f*Math.sin(x/6)*Math.cos(z/9);case 1:return 16*f*Math.cos(r/9);case 2:return 14*f*Math.exp(-((r-13)**2)/90);case 3:return -18*f*Math.floor(Math.max(0,35-r)/8)/4;case 4:return 15*f*Math.sin((x+z)/7);case 5:return -14*f*Math.cos(z/12)*Math.cos(x/15);default:return 0;}}
export const CAVES11=Object.freeze(['wind-column grotto','root buttress vault','spore saddle cave','eclipse trench','prism chamber','sun pillar hall']);
export function cave11(b,x,y,z){if(Math.abs(x)>30||Math.abs(z)>30||Math.abs(y)>16)return false;
 switch(b){case 0:return (x/25)**2+(z/19)**2+(y/9)**2<1&&!(Math.abs(x)>5&&Math.abs(x)%8<2&&Math.abs(z)>4&&Math.abs(z)<10);
 case 1:return (x/16)**2+(z/26)**2+(y/14)**2<1;
 case 2:return ((x+8)/17)**2+(z/15)**2+(y/11)**2<1||((x-8)/17)**2+(z/15)**2+(y/8)**2<1;
 case 3:return Math.abs(x)<25&&Math.abs(z-x/2)<7&&Math.abs(y)<11;
 case 4:return Math.abs(x)/27+Math.abs(z)/23+Math.abs(y)/13<1;
 case 5:return Math.abs(x)<25&&Math.abs(z)<18&&Math.abs(y)<9&&!(Math.abs(x)>6&&Math.abs(x)%9<2&&Math.abs(z)>6&&Math.abs(z)<14);
 default:return false;}}
