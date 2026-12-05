import {ALL_AW_54} from './native-batch-five.mjs';
const row11=(id,biome,hostile,palette,parts,style,flag)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style,flag});
export const BATCH6=Object.freeze([
 row11('dew-finch','verdant-highlands',false,['#a3cf85','#f5d5af'],[[0,.5,0,.4,.45,.65],[-.5,.5,0,.8,.12,.45],[.5,.5,0,.8,.12,.45],[0,.75,.25,.3,.3,.3]],'perch','perchNearby'),
 row11('vine-pouncer','verdant-highlands',true,['#638555','#d6b87c'],[[0,.55,0,.72,.65,1.2],[0,.9,.6,.5,.5,.5],[-.4,.2,.4,.3,.4,.4],[.4,.2,.4,.3,.4,.4],[0,.6,-.8,.22,.3,.7]],'pounce','landingClear'),
 row11('sap-snail','elderwood',false,['#a88a60','#d5d0a0'],[[0,.25,0,.65,.45,1.3],[0,.75,-.15,.95,.95,.95],[0,.4,.6,.4,.4,.4],[-.15,.75,.7,.12,.5,.12],[.15,.75,.7,.12,.5,.12]],'retract','shellSafe'),
 row11('root-borer','elderwood',true,['#785740','#c4a579'],[[0,.4,0,.8,.8,1.3],[0,.5,.8,.65,.6,.8],[-.5,.25,0,.4,.3,.8],[.5,.25,0,.4,.3,.8]],'burrow-ambush','soilClear'),
 row11('spore-ray','fungal-expanse',false,['#b698d9','#9fe4da'],[[0,.55,0,.6,.3,.9],[-.7,.55,0,1.1,.12,.8],[.7,.55,0,1.1,.12,.8],[0,.55,-.8,.18,.15,.8]],'glide','airClear'),
 row11('mold-mauler','fungal-expanse',true,['#a4679b','#ecc19c'],[[0,.85,0,1.1,1.3,.85],[0,1.65,0,.9,.45,.8],[-.75,.7,.2,.6,.9,.5],[.75,.7,.2,.6,.9,.5]],'heavy-strike','grounded'),
 row11('veil-newt','dreadmire',false,['#6b8584','#a4c6c2'],[[0,.23,0,.5,.4,1.1],[0,.35,.65,.4,.3,.4],[-.35,.13,.2,.3,.18,.4],[.35,.13,.2,.3,.18,.4],[0,.2,-.75,.2,.16,.6]],'wade','waterSafe'),
 row11('hollow-reaper','dreadmire',true,['#4c4b61','#b7a4c5'],[[0,.9,0,.5,1.7,.5],[0,1.9,0,.5,.5,.5],[-.55,1,.1,.75,.2,.25],[.65,1.2,.1,.85,.2,.25]],'sweep','arcClear'),
 row11('crystal-lynx','prismatic-valley',false,['#94c6dd','#e6c7ed'],[[0,.6,0,.65,.65,1.1],[0,.9,.55,.45,.45,.45],[-.3,.2,.3,.22,.4,.3],[.3,.2,.3,.22,.4,.3],[0,.7,-.7,.25,.25,.6]],'ledge-retreat','ledgeSafe'),
 row11('opal-scorpion','prismatic-valley',true,['#8e9ed9','#d2b9e9'],[[0,.4,0,.8,.5,1.2],[-.6,.35,.55,.6,.3,.5],[.6,.35,.55,.6,.3,.5],[0,.8,-.7,.22,.7,.25],[0,1.2,-.4,.2,.25,.5]],'sting','targetExposed'),
 row11('sun-lark','golden-savannah',false,['#d9b875','#f3e1ad'],[[0,.6,0,.38,.45,.6],[-.5,.6,0,.75,.12,.45],[.5,.6,0,.75,.12,.45],[0,.8,.3,.25,.3,.3]],'shade-flight','shadeNearby'),
 row11('sand-basilisk','golden-savannah',true,['#aa854e','#d9c16e'],[[0,.45,0,.65,.65,1.5],[0,.75,.8,.5,.45,.5],[-.4,.2,.4,.35,.3,.4],[.4,.2,.4,.35,.3,.4],[0,.45,-1,.2,.25,.8]],'lunge','straightPath')
]);
export const ALL_AW_66=Object.freeze([...ALL_AW_54,...BATCH6]);
export function batch6Intent(id,v){const d=BATCH6.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};if(!v.pathClear)return {kind:'hold'};if(!d.hostile)return {kind:!v.threat?'forage':v[d.flag]===true?d.style:'retreat'};if(v.distance>12)return {kind:'patrol'};if(v[d.flag]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.style};return {kind:'request-owner-attack',profile:d.id};}
