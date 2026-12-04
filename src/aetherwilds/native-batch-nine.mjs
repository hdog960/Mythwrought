import {ALL_AW_90} from './native-batch-eight.mjs';
const row14=(id,biome,hostile,palette,parts,style,flag)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style,flag});
export const BATCH9=Object.freeze([
 row14('petal-mole','verdant-highlands',false,['#a3b786','#e8c3a4'],[[0,.35,0,.7,.65,.9],[0,.4,.55,.5,.45,.55],[-.45,.18,.5,.5,.25,.5],[.45,.18,.5,.5,.25,.5]],'dig-refuge','softSoil'),
 row14('wind-wolf','verdant-highlands',true,['#8da687','#c7d8b1'],[[0,.65,0,.7,.75,1.4],[0,1,.65,.55,.55,.6],[-.28,1.4,.6,.17,.36,.22],[.28,1.4,.6,.17,.36,.22],[-.35,.24,.4,.22,.48,.32],[.35,.24,.4,.22,.48,.32],[0,.7,-.85,.24,.25,.85]],'gust-pursuit','escapeLane'),
 row14('sap-moth','elderwood',false,['#b4ad79','#e1d7ae'],[[0,.55,0,.3,.4,.65],[-.6,.65,0,.95,.16,.8],[.6,.65,0,.95,.16,.8],[0,.72,.4,.25,.25,.25]],'seek-canopy','canopyNearby'),
 row14('root-bear','elderwood',true,['#8d6a50','#c6aa7a'],[[0,.85,0,1.15,1.3,1.4],[0,1.5,.65,.75,.75,.7],[-.6,.35,.5,.45,.7,.5],[.6,.35,.5,.45,.7,.5],[-.35,1.9,.6,.25,.3,.25],[.35,1.9,.6,.25,.3,.25]],'guarded-maul','targetInReach'),
 row14('cap-skipper','fungal-expanse',false,['#b8a1d7','#a9e1c2'],[[0,.43,0,.6,.7,.7],[0,.96,0,1,.25,1],[-.4,.16,0,.35,.25,.4],[.4,.16,0,.35,.25,.4]],'bounce-refuge','elasticGround'),
 row14('spore-centipede','fungal-expanse',true,['#986ba5','#e0b3c9'],[[0,.42,.65,.7,.65,.6],[0,.38,0,.8,.6,.7],[0,.3,-.6,.65,.55,.7],[-.5,.15,.2,.55,.15,.95],[.5,.15,.2,.55,.15,.95]],'segmented-lash','arcClear'),
 row14('fen-turtle','dreadmire',false,['#657f70','#b1c5a7'],[[0,.4,0,.95,.6,1.1],[0,.8,0,1,.5,1],[0,.35,.7,.35,.35,.4],[-.5,.15,.2,.35,.2,.45],[.5,.15,.2,.35,.2,.45]],'shell-refuge','waterSafe'),
 row14('veil-stag','dreadmire',true,['#575969','#b6adc7'],[[0,.8,0,.65,.8,1.3],[0,1.4,.65,.45,.8,.5],[-.38,2,.6,.18,.85,.2],[.38,2,.6,.18,.85,.2],[-.35,.2,.4,.2,.4,.3],[.35,.2,.4,.2,.4,.3]],'mist-charge','mistNearby'),
 row14('crystal-swift','prismatic-valley',false,['#a1cce2','#e6c4e9'],[[0,.65,0,.35,.4,.7],[-.7,.65,0,1.2,.12,.55],[.7,.65,0,1.2,.12,.55],[0,.7,-.5,.22,.15,.55]],'glint-flight','airClear'),
 row14('facet-golem','prismatic-valley',true,['#93add3','#e6d0ef'],[[0,1,0,1.2,1.65,1],[0,2.05,0,.7,.65,.7],[-.85,1,.1,.55,1.25,.6],[.85,1,.1,.55,1.25,.6],[-.35,.26,0,.45,.52,.6],[.35,.26,0,.45,.52,.6]],'brace-break','targetAttacking'),
 row14('dune-jerboa','golden-savannah',false,['#cbb07a','#f3dcb3'],[[0,.45,0,.5,.65,.65],[0,.95,.3,.4,.45,.4],[-.18,1.3,.3,.16,.45,.18],[.18,1.3,.3,.16,.45,.18],[0,.45,-.85,.16,.16,1.3]],'zigzag-refuge','sideClear'),
 row14('sun-scorpion','golden-savannah',true,['#ad8656','#e3c68b'],[[0,.4,0,.8,.55,1.3],[-.65,.35,.6,.65,.3,.6],[.65,.35,.6,.65,.3,.6],[0,.85,-.7,.25,.8,.25],[0,1.25,-.4,.25,.25,.6]],'sand-sting','targetExposed')
]);
export const ALL_AW_102=Object.freeze([...ALL_AW_90,...BATCH9]);
export function batch9Intent(id,v){const d=BATCH9.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};if(!v.pathClear)return {kind:'hold'};if(!d.hostile)return {kind:!v.threat?'forage':v[d.flag]===true?d.style:'retreat'};if(v.distance>12)return {kind:'patrol'};if(v[d.flag]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.style};return {kind:'request-owner-attack',profile:d.id};}
