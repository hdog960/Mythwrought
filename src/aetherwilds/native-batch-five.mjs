import {ALL_AW_42} from './native-batch-four.mjs';
const species10=(id,biome,hostile,palette,parts,style)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style});
export const BATCH5=Object.freeze([
 species10('wind-hare','verdant-highlands',false,['#b1c697','#e6e3b9'],[[0,.4,0,.5,.6,.8],[0,.78,.4,.35,.4,.4],[-.14,1.16,.4,.13,.5,.16],[.14,1.16,.4,.13,.5,.16],[0,.35,-.55,.28,.3,.3]],'dash'),
 species10('meadow-stalker','verdant-highlands',true,['#658c58','#d0be84'],[[0,.6,0,.7,.65,1.4],[0,.9,.7,.5,.55,.5],[-.45,.23,.35,.3,.46,.36],[.45,.23,.35,.3,.46,.36],[0,.6,-.9,.23,.25,.7]],'conceal'),
 species10('canopy-vole','elderwood',false,['#97724d','#d1b581'],[[0,.43,0,.7,.7,.75],[0,.75,.4,.45,.45,.48],[-.35,.8,.4,.24,.23,.2],[.35,.8,.4,.24,.23,.2],[0,.45,-.65,.21,.2,.75]],'climb'),
 species10('bough-breaker','elderwood',true,['#6a5141','#b5a375'],[[0,1,0,1,1.75,.85],[0,2,0,.72,.5,.6],[-.8,.8,.2,.55,1.1,.6],[.8,.8,.2,.55,1.1,.6]],'slam'),
 species10('cap-beetle','fungal-expanse',false,['#ab83c1','#9fe3c7'],[[0,.36,0,.7,.55,1.05],[0,.7,0,.95,.35,.85],[0,.4,.65,.3,.3,.3],[-.5,.18,0,.45,.16,.6],[.5,.18,0,.45,.16,.6]],'shelter-spore'),
 species10('spore-warden','fungal-expanse',true,['#8d4c88','#f0b6a3'],[[0,.8,0,.8,1.5,.7],[0,1.7,0,1.3,.4,1.15],[-.6,.8,.2,.4,.7,.4],[.6,.8,.2,.4,.7,.4]],'cloud'),
 species10('fog-moth','dreadmire',false,['#788294','#d1d4dd'],[[0,.6,0,.26,.35,.75],[-.65,.6,0,1,.12,.9],[.65,.6,0,1,.12,.9],[0,.78,.4,.26,.28,.3]],'mist-flight'),
 species10('grave-hound','dreadmire',true,['#505363','#b9a2c7'],[[0,.55,0,.65,.65,1.4],[0,.9,.75,.55,.55,.55],[-.36,.2,.5,.22,.4,.3],[.36,.2,.5,.22,.4,.3],[0,.65,-.9,.2,.3,.65]],'track'),
 species10('opal-crab','prismatic-valley',false,['#94bddd','#e3c1e5'],[[0,.45,0,1,.65,.8],[-.65,.35,.55,.55,.35,.5],[.65,.35,.55,.55,.35,.5],[-.65,.16,-.2,.55,.15,.65],[.65,.16,-.2,.55,.15,.65]],'side-step'),
 species10('shard-kestrel','prismatic-valley',true,['#8394d7','#e6c9ed'],[[0,.85,0,.4,.6,.85],[-.7,.8,0,1.1,.13,.55],[.7,.8,0,1.1,.13,.55],[0,.9,.6,.25,.3,.4]],'dive'),
 species10('amber-gecko','golden-savannah',false,['#c7ab69','#e9d5a1'],[[0,.28,0,.45,.35,1.2],[0,.4,.75,.38,.32,.4],[-.35,.15,.3,.34,.16,.35],[.35,.15,.3,.34,.16,.35],[0,.24,-.9,.19,.17,.8]],'sun-hide'),
 species10('dune-hammer','golden-savannah',true,['#a77b49','#e9bd76'],[[0,.7,0,1.1,.9,1.3],[0,1,.8,.65,.65,.6],[-.5,.22,.4,.3,.44,.35],[.5,.22,.4,.3,.44,.35],[0,.75,-.95,.65,.6,.65]],'tail-sweep')
]);
export const ALL_AW_54=Object.freeze([...ALL_AW_42,...BATCH5]);
export function batch5Intent(id,v){const d=BATCH5.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;
 if(v.resident!==true||v.biome!==d.biome)return {kind:'sleep'};if(!v.pathClear)return {kind:'hold'};
 if(!d.hostile){if(!v.threat)return {kind:'forage'};const flags={'dash':'escapeClear','climb':'climbable','shelter-spore':'fungusNearby','mist-flight':'airClear','side-step':'sideClear','sun-hide':'shadeNearby'};return {kind:v[flags[d.style]]===true?d.style:'retreat'};}
 if(v.distance>12)return {kind:'patrol'};const flags={conceal:'coverNearby',slam:'grounded',cloud:'targetInCloudRange',track:'freshTrack',dive:'airClear','tail-sweep':'rearClear'};if(v[flags[d.style]]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.style};return {kind:'request-owner-attack',profile:d.id};}
