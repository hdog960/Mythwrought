import {ALL_AW_78} from './native-batch-seven.mjs';
const r13=(id,biome,hostile,palette,parts,style,flag)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(parts.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),style,flag});
export const BATCH8=Object.freeze([
 r13('meadow-pika','verdant-highlands',false,['#a8c58a','#e7d4aa'],[[0,.4,0,.6,.65,.7],[0,.9,.3,.42,.45,.4],[-.22,1.18,.3,.18,.3,.18],[.22,1.18,.3,.18,.3,.18],[0,.42,-.5,.3,.3,.35]],'hide-in-grass','grassCover'),
 r13('gale-harrier','verdant-highlands',true,['#74996a','#d6ca9b'],[[0,.7,0,.48,.55,.9],[-.85,.72,0,1.4,.14,.6],[.85,.72,0,1.4,.14,.6],[0,.85,.55,.35,.35,.45]],'air-ambush','airClear'),
 r13('sap-frog','elderwood',false,['#83a66c','#d9b97b'],[[0,.37,0,.7,.55,.8],[0,.72,.3,.6,.35,.55],[-.45,.16,-.15,.45,.25,.65],[.45,.16,-.15,.45,.25,.65]],'leap-to-root','rootNearby'),
 r13('elder-hookbeak','elderwood',true,['#806b51','#c7b683'],[[0,.8,0,.65,1,.7],[0,1.45,.3,.5,.5,.5],[0,1.4,.8,.35,.4,.65],[-.6,.8,0,.8,.15,.6],[.6,.8,0,.8,.15,.6]],'hook-peck','targetInReach'),
 r13('jelly-grazer','fungal-expanse',false,['#bfb3e3','#9be6c8'],[[0,.38,0,.95,.7,1.1],[0,.74,0,.65,.35,.7],[-.4,.14,.3,.25,.25,.4],[.4,.14,.3,.25,.25,.4]],'soft-retreat','elasticGround'),
 r13('mycelium-crawler','fungal-expanse',true,['#a46eac','#e3a7b8'],[[0,.35,0,1,.6,1.3],[0,.7,.55,.55,.65,.6],[-.6,.2,.1,.55,.22,.8],[.6,.2,.1,.55,.22,.8]],'low-lash','arcClear'),
 r13('marsh-midge','dreadmire',false,['#788c8a','#b8c9bc'],[[0,.5,0,.25,.3,.6],[-.5,.55,0,.8,.1,.55],[.5,.55,0,.8,.1,.55],[0,.55,.4,.25,.25,.25]],'mist-refuge','mistNearby'),
 r13('crypt-crawler','dreadmire',true,['#51556a','#a99abc'],[[0,.4,0,.65,.65,1.35],[0,.7,.65,.5,.5,.55],[-.5,.22,0,.45,.3,.7],[.5,.22,0,.45,.3,.7],[0,.4,-.9,.25,.35,.65]],'ceiling-ambush','overheadClear'),
 r13('opal-otter','prismatic-valley',false,['#a1c8d9','#e6d3eb'],[[0,.35,0,.55,.5,1.1],[0,.5,.65,.42,.4,.4],[-.35,.15,.3,.25,.25,.35],[.35,.15,.3,.25,.25,.35],[0,.35,-.8,.35,.25,.8]],'swim-refuge','waterSafe'),
 r13('lumen-stag','prismatic-valley',true,['#97b0da','#e9c9df'],[[0,.8,0,.8,.9,1.4],[0,1.25,.65,.55,.65,.6],[-.4,1.9,.6,.18,.85,.2],[.4,1.9,.6,.18,.85,.2],[-.35,.25,.4,.2,.5,.25],[.35,.25,.4,.2,.5,.25]],'prism-thrust','lineOfSight'),
 r13('sun-tortoise','golden-savannah',false,['#c6ab70','#f1d9a2'],[[0,.45,0,1,.6,1.2],[0,.9,0,1.1,.5,1.2],[0,.4,.8,.4,.4,.4],[-.48,.18,.2,.25,.35,.3],[.48,.18,.2,.25,.35,.3]],'shade-withdraw','shadeNearby'),
 r13('bone-hyena','golden-savannah',true,['#a28a65','#e0cda4'],[[0,.65,0,.75,.85,1.3],[0,1,.7,.55,.6,.6],[-.42,.23,.4,.28,.46,.32],[.42,.23,.4,.28,.46,.32],[0,.65,-.85,.25,.3,.65]],'pack-cutoff','allyNearby')
]);
export const ALL_AW_90=Object.freeze([...ALL_AW_78,...BATCH8]);
export function batch8Intent(id,v){const d=BATCH8.find(x=>x.id===id);if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean'||!Number.isSafeInteger(v.tick)||v.tick<0)return null;if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};if(!v.pathClear)return {kind:'hold'};if(!d.hostile)return {kind:!v.threat?'forage':v[d.flag]===true?d.style:'retreat'};if(v.distance>12)return {kind:'patrol'};if(v[d.flag]!==true)return {kind:'reposition'};if(v.windupComplete!==true||v.distance>3)return {kind:'prepare-'+d.style};return {kind:'request-owner-attack',profile:d.id};}
