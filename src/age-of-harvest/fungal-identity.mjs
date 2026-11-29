// Read-only identity translation for original nb1 fungal scene keys (candidate-scene.mjs).
// Identity compatibility is not source eligibility, residency, mutation or award authority.
const scenes=new Set(['button-mushroom','lantern-mushroom','ringed-morel','inkcap-cluster','velvet-cup','clustered-toadstools','shelf-fungus']);
const signed=/^(?:0|-?[1-9][0-9]*)$/;
const integer=s=>signed.test(s)&&Number.isSafeInteger(Number(s));
const coords=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<10000)&&a[1]>=-210&&a[1]<=256;
function parse(raw){
 if(typeof raw!=='string'||raw.length>128)return null;
 const m=/^nb1:scene48%3A([a-z-]+):([^:]+):([^:]+):([0-3])(?::r([0-3]))?$/.exec(raw);
 if(!m||!scenes.has(m[1])||!integer(m[2]))return null;
 // Exact original lane48 family rules: only shelf fungus is wall-mounted.
 // Reject alternate claim identities for ground fungi and missing wall orientation.
 if((m[1]==='shelf-fungus')!==(m[5]!==undefined))return null;
 const parts=m[3].split(',');if(parts.length!==3||!parts.every(integer))return null;
 const anchor=parts.map(Number);if(!coords(anchor))return null;
 const canonical='nb1:scene48%3A'+m[1]+':'+m[2]+':'+parts.join(',')+':'+m[4]+(m[5]===undefined?'':':r'+m[5]);
 if(raw!==canonical)return null;
 const token='gh-nb1:scene48:'+m[1]+':'+m[2]+':'+parts.join('/')+':'+m[4]+(m[5]===undefined?'':':r'+m[5]);
 if(token.length>128)return null;
 return Object.freeze({source:token,instanceKey:raw,sceneId:'scene48:'+m[1],seed:Number(m[2]),anchor:Object.freeze(anchor),eligibility:'unverified'});
}
export function harvestFungalIdentity(d){
 if(!d||d.kind!=='planned-fungal-candidate'||d.eligibility!=='unverified')return null;
 const p=parse(d.instanceKey);
 return p&&p.sceneId===d.sceneId&&p.seed===d.seed&&coords(d.anchor)&&p.anchor.every((n,i)=>n===d.anchor[i])?p:null;
}
export function decodeHarvestFungalIdentity(source){
 if(typeof source!=='string'||source.length>128)return null;
 const m=/^gh-nb1:scene48:([a-z-]+):([^:]+):([^:]+):([0-3])(?::r([0-3]))?$/.exec(source);
 if(!m)return null;
 const p=parse('nb1:scene48%3A'+m[1]+':'+m[2]+':'+m[3].replaceAll('/',',')+':'+m[4]+(m[5]===undefined?'':':r'+m[5]));
 return p?.source===source?p:null;
}
