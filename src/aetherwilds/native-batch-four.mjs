import {ALL_AW_30} from './native-batch-three.mjs';
const row9=(id,biome,hostile,palette,parts,kind)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),kind});
export const BATCH4=Object.freeze([
 row9('clover-doe','verdant-highlands',false,['#90bd71','#f2c5a5'],[[0,.7,0,.65,.7,1.15],[0,1.1,.6,.38,.6,.45],[-.3,.2,.4,.2,.4,.24],[.3,.2,.4,.2,.4,.24],[0,1.55,.6,.22,.35,.2]],'herd'),
 row9('gale-mantis','verdant-highlands',true,['#719e64','#d6d58c'],[[0,.75,0,.34,1.2,.45],[0,1.45,.2,.42,.4,.4],[-.55,1,.2,.65,.18,.3],[.55,1,.2,.65,.18,.3]],'leap'),
 row9('bark-marmot','elderwood',false,['#976a49','#d5b48a'],[[0,.45,0,.7,.8,.7],[0,1,.2,.5,.5,.45],[0,.4,-.6,.5,.4,.7],[-.36,.2,0,.23,.4,.3],[.36,.2,0,.23,.4,.3]],'shelter'),
 row9('root-hook','elderwood',true,['#72543d','#b7a177'],[[0,.85,0,.5,1.6,.6],[0,1.7,0,.65,.4,.6],[-.6,1.2,.1,.8,.3,.35],[.6,1.1,.1,.7,.3,.35],[0,.3,-.4,.4,.6,.65]],'grapple'),
 row9('spore-tender','fungal-expanse',false,['#b7a3de','#8ed9b0'],[[0,.5,0,.65,.9,.65],[0,1.1,0,.9,.4,.9],[-.4,.2,.1,.24,.4,.35],[.4,.2,.1,.24,.4,.35]],'tend'),
 row9('cap-ram','fungal-expanse',true,['#a95c9b','#edb4b7'],[[0,.55,0,.8,.8,1.2],[0,1,.5,1.2,.5,.75],[0,.7,.95,.45,.35,.55],[-.38,.15,.1,.3,.3,.55],[.38,.15,.1,.3,.3,.55]],'charge'),
 row9('lantern-slug','dreadmire',false,['#637d80','#c8dbb0'],[[0,.22,0,.6,.4,1.4],[0,.53,.2,.48,.55,.65],[-.18,.65,.64,.12,.4,.12],[.18,.65,.64,.12,.4,.12]],'dim'),
 row9('fen-hook','dreadmire',true,['#44475c','#b9b2ce'],[[0,.8,0,.75,1.3,.65],[0,1.55,0,.5,.55,.5],[-.72,.85,.2,.6,.9,.4],[.7,1.1,.2,.65,.25,.4]],'counter'),
 row9('mirror-finch','prismatic-valley',false,['#b0ddea','#ebc0db'],[[0,.65,0,.38,.5,.65],[-.48,.65,0,.75,.12,.42],[.48,.65,0,.75,.12,.42],[0,.9,.3,.3,.3,.3]],'flock'),
 row9('prism-drill','prismatic-valley',true,['#7392cb','#e1ccf3'],[[0,.5,0,.65,.65,1.3],[0,.5,.85,.45,.45,.8],[-.42,.25,0,.32,.3,.65],[.42,.25,0,.32,.3,.65],[0,.9,-.45,.25,.55,.3]],'pierce'),
 row9('sand-tumbler','golden-savannah',false,['#d2ae72','#f2d8aa'],[[0,.4,0,.8,.8,.8],[0,.6,.5,.4,.4,.4],[-.42,.17,0,.24,.3,.45],[.42,.17,0,.24,.3,.45]],'roll'),
 row9('sun-claw','golden-savannah',true,['#b67c48','#f1bd78'],[[0,.6,0,.65,.8,1.2],[0,.95,.6,.5,.55,.5],[-.48,.35,.5,.5,.3,.6],[.48,.35,.5,.5,.3,.6],[0,.5,-.75,.25,.3,.7]],'flank')
]);
export const ALL_AW_42=Object.freeze([...ALL_AW_30,...BATCH4]);
export function batch4Intent(id,v){
 const d=BATCH4.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;
 if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};
 if(!v.pathClear)return {kind:'hold'};
 if(!d.hostile){if(!v.threat)return {kind:d.kind==='tend'&&v.fungusNearby===true?'tend-fungus':'forage'};
 switch(d.kind){
 case 'herd':return {kind:v.allyNearby===true?'follow-herd':'flee'};
 case 'shelter':return {kind:v.coverNearby===true?'enter-cover':'flee'};
 case 'tend':return {kind:'scatter'};
 case 'dim':return {kind:v.lightLow===true?'stay-hidden':'seek-shadow'};
 case 'flock':return {kind:v.airClear===true?'take-flight':'flee'};
 case 'roll':return {kind:v.downhill===true?'roll-away':'flee'};
 }}
 if(v.distance>12)return {kind:'patrol'};
 const ready={leap:v.airClear===true,grapple:v.anchorClear===true,charge:v.straightPath===true,counter:v.targetAttacking===true,pierce:v.targetExposed===true,flank:v.flankClear===true}[d.kind];
 if(!ready)return {kind:'reposition',profile:d.id};
 if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.kind};
 return {kind:'request-owner-attack',profile:d.id};
}
