import {ALL_AW_66} from './native-batch-six.mjs';
const row12=(id,biome,hostile,palette,parts,style,flag)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style,flag});
export const BATCH7=Object.freeze([
 row12('cloud-marmot','verdant-highlands',false,['#b6c9a0','#e7dec2'],[[0,.5,0,.75,.75,.8],[0,.95,.32,.5,.45,.45],[-.27,1.23,.3,.2,.22,.2],[.27,1.23,.3,.2,.22,.2],[0,.45,-.55,.4,.3,.55]],'warn-herd','allyNearby'),
 row12('thorn-ram','verdant-highlands',true,['#829764','#d9c08b'],[[0,.7,0,.9,.85,1.3],[0,1,.7,.6,.65,.6],[-.45,1.15,.72,.35,.4,.45],[.45,1.15,.72,.35,.4,.45]],'ram','chargeLaneClear'),
 row12('canopy-gecko','elderwood',false,['#8f9c61','#c1b080'],[[0,.25,0,.5,.4,1.1],[0,.38,.65,.42,.32,.4],[-.4,.14,.2,.4,.18,.35],[.4,.14,.2,.4,.18,.35],[0,.24,-.9,.17,.18,.85]],'cling','climbable'),
 row12('bark-sentinel','elderwood',true,['#78583f','#b5aa78'],[[0,.9,0,1,1.7,.8],[0,1.9,0,.65,.55,.6],[-.72,.8,0,.55,1.3,.55],[.72,.8,0,.55,1.3,.55],[0,.4,-.6,.6,.5,.5]],'root-guard','targetInReach'),
 row12('cap-skater','fungal-expanse',false,['#b993cf','#93d8c1'],[[0,.4,0,.8,.5,1.1],[0,.8,0,1.3,.28,.9],[-.55,.15,0,.6,.12,.5],[.55,.15,0,.6,.12,.5]],'skate-away','surfaceClear'),
 row12('spore-slinger','fungal-expanse',true,['#9f6297','#e4b49b'],[[0,.65,0,.7,1.1,.65],[0,1.4,0,1.1,.4,1.1],[-.5,.8,.3,.5,.3,.5],[.5,.8,.3,.5,.3,.5]],'spore-volley','lineOfSight'),
 row12('mist-wisp','dreadmire',false,['#8196a7','#d3d2e2'],[[0,.65,0,.42,.65,.42],[0,.95,0,.25,.35,.25],[-.25,.35,0,.2,.3,.2],[.25,.35,0,.2,.3,.2]],'drift-to-mist','mistNearby'),
 row12('marsh-claw','dreadmire',true,['#525b64','#a89eb9'],[[0,.5,0,1,.65,1.25],[-.7,.55,.6,.75,.4,.65],[.7,.55,.6,.75,.4,.65],[-.5,.2,-.25,.45,.25,.65],[.5,.2,-.25,.45,.25,.65]],'double-claw','targetExposed'),
 row12('lumen-moth','prismatic-valley',false,['#c0c9eb','#eed8b5'],[[0,.6,0,.25,.4,.7],[-.68,.65,0,1.15,.13,.85],[.68,.65,0,1.15,.13,.85],[0,.8,.4,.25,.22,.25]],'light-seek','lightNearby'),
 row12('facet-ram','prismatic-valley',true,['#91b0d9','#d8c5ef'],[[0,.7,0,.95,.85,1.2],[0,1.05,.65,.65,.65,.65],[-.4,1.35,.65,.28,.5,.3],[.4,1.35,.65,.28,.5,.3]],'crystal-bash','grounded'),
 row12('dune-mouse','golden-savannah',false,['#c9b17b','#f1ddac'],[[0,.34,0,.5,.55,.7],[0,.6,.4,.4,.4,.4],[-.22,.85,.4,.2,.22,.2],[.22,.85,.4,.2,.22,.2],[0,.3,-.65,.14,.15,.7]],'burrow-hide','burrowNearby'),
 row12('sun-vulture','golden-savannah',true,['#997d51','#d9c18a'],[[0,.75,0,.65,.75,.85],[-.85,.85,0,1.4,.17,.75],[.85,.85,0,1.4,.17,.75],[0,1.3,.55,.35,.45,.45],[0,1.3,.95,.25,.2,.45]],'dive-strike','airClear')
]);
export const ALL_AW_78=Object.freeze([...ALL_AW_66,...BATCH7]);
export function batch7Intent(id,v){const d=BATCH7.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};if(!v.pathClear)return {kind:'hold'};if(!d.hostile)return {kind:!v.threat?'forage':v[d.flag]===true?d.style:'retreat'};if(v.distance>12)return {kind:'patrol'};if(v[d.flag]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.style};return {kind:'request-owner-attack',profile:d.id};}
