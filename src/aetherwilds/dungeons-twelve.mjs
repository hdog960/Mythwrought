import {BIOMES} from './provider.mjs';
import {MATERIAL11} from './architecture-eleven.mjs';
import {DUNGEON_THEMES11,dungeonRoom11} from './dungeon-morphology-eleven.mjs';
const roomKinds=Object.freeze(['entry','trial','gallery','sanctum']);
const names12=Object.freeze([['Wind bell trial','Cloud gallery','Gale sanctum'],['Root maze trial','Canopy gallery','Heartwood sanctum'],['Spore lantern trial','Mycelial gallery','Bloom sanctum'],['Shadow trial','Mourning gallery','Eclipse sanctum'],['Facet trial','Spectrum gallery','Prism sanctum'],['Sandstone trial','Bone gallery','Sun sanctum']]);
export function dungeonRoom12(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<1||k>3)throw RangeError('room');
 const rx=8+b+(k===2?3:0),rz=8+(5-b)%4+k*2,h=5+k+b%2;
 const [wall,trim,roof]=MATERIAL11.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map();
 const put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k!==3||Math.abs(x)+Math.abs(z)<=rx+rz-3);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,(x===0||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 const pillar=k===1?Math.abs(x)===3+b%3&&z%5===0:k===2?Math.abs(x)===rx-3&&z%4===0:Math.abs(x)===4&&Math.abs(z)===4;
 if(pillar)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:dungeon-room:'+b+':'+roomKinds[k],theme:DUNGEON_THEMES11[b],biome:BIOMES[b],name:names12[b][k-1],kind:roomKinds[k],cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze)),anchor:Object.freeze({x:0,y:1,z:0})});
}
export function dungeonGraph12(b){if(!Number.isInteger(b)||b<0||b>5)throw RangeError('region');return Object.freeze({theme:DUNGEON_THEMES11[b],rooms:Object.freeze([dungeonRoom11(b).id,...[1,2,3].map(k=>'aw:dungeon-room:'+b+':'+roomKinds[k])]),edges:Object.freeze([['entry','trial','entry-verified'],['trial','gallery','trial-verified'],['gallery','sanctum','gallery-verified']].map(([a,c,gate])=>Object.freeze({from:'aw:dungeon-room:'+b+':'+a,to:'aw:dungeon-room:'+b+':'+c,gate}))) });}
export function dungeonAdvance12(b,observation){
 if(!observation||observation.dimension!=='aetherwilds_v1'||observation.resident!==true||!Number.isSafeInteger(observation.revision)||observation.revision<0||observation.pending!==false||observation.ownerProof!==true)return null;
 const edge=dungeonGraph12(b).edges.find(e=>e.from===observation.from&&e.to===observation.to&&e.gate===observation.gate);if(!edge)return null;
 return Object.freeze({kind:'request-owner-dungeon-transition',from:edge.from,to:edge.to,gate:edge.gate,expectedRevision:observation.revision});
}
// Provisional thematic legendary profiles, distinct body geometry and contextual attack intent.
const boss12=(id,b,palette,parts,style,condition)=>Object.freeze({id:'aw:legendary:'+id,biome:BIOMES[b],palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style,condition,optional:true});
export const LEGENDARIES12=Object.freeze([
 boss12('gale-antler',0,['#91bc80','#e8ddb1'],[[0,1.8,0,1.5,2,2.7],[0,2.8,1.4,1,1,1],[-.8,3.7,1.3,.35,1.8,.4],[.8,3.7,1.3,.35,1.8,.4]],'wind-charge','straightPath'),
 boss12('heartwood-colossus',1,['#886242','#b7c888'],[[0,2,0,1.7,3.6,1.6],[0,4.2,0,1.3,1,1.3],[-1.8,2,0,1,2.4,.9],[1.8,2,0,1,2.4,.9]],'root-slam','grounded'),
 boss12('crown-mycelium',2,['#ce8fc2','#8de3c8'],[[0,1.6,0,1.6,3,1.6],[0,3.6,0,4.2,1,4],[-1.2,1,.4,1,1,.8],[1.2,1,.4,1,1,.8]],'spore-field','areaClear'),
 boss12('eclipse-warden',3,['#49465e','#a9a0cf'],[[0,2,0,1.3,3.4,1],[0,4,0,1.2,1.2,1],[-1.8,2.4,.2,2,.35,.6],[1.8,2.4,.2,2,.35,.6]],'shadow-sweep','arcClear'),
 boss12('prism-seraph',4,['#9ad3e0','#eac8ef'],[[0,2,0,1.1,2.8,1.2],[-2,2.4,0,3,.25,2],[2,2.4,0,3,.25,2],[0,3.8,0,.8,1.5,.8]],'refraction-dive','airClear'),
 boss12('sun-bone-tyrant',5,['#d5ba8e','#f1dfa9'],[[0,1.7,0,2,2.2,3.8],[0,2.6,2,1.6,1.3,1.5],[-1.3,.8,1,.8,1.5,.8],[1.3,.8,1,.8,1.5,.8],[0,1.4,-2.6,.9,.8,2]],'bone-tail-sweep','rearClear')
]);
export function legendaryIntent12(id,v){const d=LEGENDARIES12.find(x=>x.id===id);if(!d||!v||v.resident!==true||v.biome!==d.biome||v.arenaBound!==true||!Number.isFinite(v.distance)||v.distance<0)return null;if(v[d.condition]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>5)return {kind:'prepare-'+d.style};return {kind:'request-owner-legendary-attack',profile:id};}
