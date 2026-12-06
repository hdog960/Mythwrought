import {BIOMES} from './provider.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {catalog16} from './catalog-sixteen.mjs';
import {architecture17} from './architecture-seventeen.mjs';
// Six functional floor plans. Interaction points are geometry witnesses, not mounted services.
const specs18=[
 [['Windglass exchange',11,7],['Petal triage pavilion',8,10],['Raincatch pump court',10,9],['Gale drill hall',12,8],['Cloud ferry shelter',6,5],['Starwind chart lodge',7,6]],
 [['Sapwood barter arcade',13,8],['Rootward infirmary',10,11],['Bough catchment house',12,10],['Elder shield hall',14,9],['Canopy ferry shelter',7,5],['Leafstar chart lodge',8,6]],
 [['Gill barter arcade',12,10],['Capward infirmary',9,12],['Spore catchment house',11,12],['Mycelial drill hall',13,11],['Cap ferry shelter',6,7],['Sporestar chart lodge',8,7]],
 [['Mist barter arcade',14,7],['Veilward infirmary',11,9],['Fen catchment house',13,9],['Eclipse drill hall',15,8],['Mist ferry shelter',7,6],['Duskstar chart lodge',9,6]],
 [['Opal barter arcade',13,11],['Facetward infirmary',10,13],['Prism catchment house',12,13],['Lumen drill hall',14,12],['Glint ferry shelter',8,5],['Aurora chart lodge',9,7]],
 [['Amber barter arcade',15,10],['Sunward infirmary',12,11],['Dune catchment house',14,11],['Titan drill hall',16,10],['Sun ferry shelter',8,6],['Bone-star chart lodge',10,6]]
];
const purposes18=['exchange','triage','catchment','training','aerial-transfer-shelter','aerial-chart-room'];
export function architecture18(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('architecture18');
 const [name,rx,rz]=specs18[b][k],h=[6,5,5,7,4,5][k], [stone,trim,roof]=allocation17()[b].ids.slice(-3);
 const cells=new Map(),key=(x,y,z)=>[x,y,z].join(','),put=(x,y,z,material)=>cells.set(key(x,y,z),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&!(Math.abs(x)>rx-2&&Math.abs(z)>rz-2&&(k===2||k===5));
 const stations=[];
 const fixture=(x,z,kind,height=1)=>{for(let y=1;y<=height;y++)put(x,y,z,trim);stations.push(Object.freeze({kind,fixture:Object.freeze({x,y:1,z}),approach:Object.freeze({x:x-Math.sign(x),y:1,z})}));};
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){
  if(!inside(x,z))continue;
  put(x,0,z,(Math.abs(x)<=1||z===0)?trim:stone);
  const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
  if(edge)for(let y=1;y<h;y++){
   const entrance=Math.abs(x)<=1&&Math.abs(z)===rz&&y<=3;
   const opening=k===0&&Math.abs(x)===rx&&z%4!==0&&y===2;
   const pane=(k===1||k===5)&&Math.abs(x)===rx&&Math.abs(z)%4===1&&y===2;
   if(!entrance&&!opening&&!pane)put(x,y,z,stone);
  }
  const covered=k!==2||Math.abs(x)>=rx-3||Math.abs(z)>=rz-2;
  if(covered)put(x,h,z,roof);
  if(covered&&((k===0&&Math.abs(x)===rx-3)||(k===1&&z===0)||(k===3&&x===0)||(k===4&&Math.abs(z)===rz-1)||(k===5&&Math.abs(x)===2)))put(x,h+1,z,trim);
  if(k===2&&Math.abs(x)===rx-3&&z%4===0&&Math.abs(z)<rz-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 if(k===0){for(let z=-rz+3;z<=rz-3;z+=4)for(const x of [-rx+3,rx-3])fixture(x,z,'exchange-counter');}
 if(k===1){for(let z=-rz+3;z<=rz-3;z+=4)for(const x of [-rx+3,rx-3]){fixture(x,z,'treatment-cot');put(x,1,z+1,trim);}}
 if(k===2){for(const z of [-2,2])for(const x of [-4,4])fixture(x,z,'catchment-control',2);for(const x of [-5,5])for(let z=-3;z<=3;z++)put(x,1,z,stone);}
 if(k===3){for(let z=-rz+3;z<=rz-3;z+=4)for(const x of [-rx+3,rx-3])fixture(x,z,'training-target',2);}
 if(k===4){for(const x of [-rx+2,rx-2]){fixture(x,0,'transfer-bench');fixture(x,rz-2,'supply-rack',2);}}
 if(k===5){for(const x of [-rx+3,rx-3])for(const z of [-2,2])fixture(x,z,'chart-desk');put(0,h+1,0,trim);put(0,h+2,0,trim);}
 return Object.freeze({id:'aw:architecture18:'+b+':'+k,name,biome:BIOMES[b],aerial:k>=4,purpose:purposes18[k],cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze)),stations:Object.freeze(stations)});
}
export function catalog18(){const a=catalog16();for(let b=0;b<6;b++){for(let k=0;k<6;k++)a.push(architecture17(b,k));for(let k=0;k<6;k++)a.push(architecture18(b,k));}return a;}
export function census18(rows=catalog18()){
 const counts=BIOMES.map(biome=>({biome,ordinary:0,aerial:0,underground:0,skull:0,camp:0})),ids=new Set();
 for(const row of rows){
  if(ids.has(row.id))throw Error('duplicate ID '+row.id);ids.add(row.id);
  const special=row.id.startsWith('aw:skull:')?'skull':row.id.startsWith('aw:raider-camp:')?'camp':null;
  const c=counts.find(v=>v.biome===(special?'golden-savannah':row.biome));if(!c)throw Error('unknown biome '+row.id);
  c[special??(row.underground===true?'underground':row.aerial===true?'aerial':'ordinary')]++;
 }
 return Object.freeze(counts.map(Object.freeze));
}
