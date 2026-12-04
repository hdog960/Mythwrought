import {ALL_AW_CREATURES} from './native-batch-two.mjs';
const row8=(id,biome,hostile,palette,body,behavior,range)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(body.map(([x,y,z,w,h,d])=>Object.freeze({x,y,z,w,h,d}))),behavior,range});
export const BATCH3=Object.freeze([
 row8('dewback','verdant-highlands',false,['#98ce9b','#d9f1e4'],[[0,.4,0,.8,.5,1.2],[0,.8,.1,.55,.55,.7],[0,.35,.75,.4,.4,.4],[-.4,.15,.4,.22,.3,.25],[.4,.15,.4,.22,.3,.25]],'curl-defend',5),
 row8('bramble-kite','verdant-highlands',true,['#689655','#b7a259'],[[0,.7,0,.5,.5,.9],[-.7,.72,0,1,.13,.7],[.7,.72,0,1,.13,.7],[0,.75,.65,.25,.28,.4]],'swoop-windup',9),
 row8('acorn-burrower','elderwood',false,['#9d7450','#dacb8b'],[[0,.35,0,.7,.55,.9],[0,.52,.6,.45,.45,.45],[0,.65,-.65,.55,.5,.7],[-.32,.13,0,.23,.22,.3],[.32,.13,0,.23,.22,.3]],'dig-hide',6),
 row8('branch-scythe','elderwood',true,['#66533e','#c6bf83'],[[0,.85,0,.45,1.6,.45],[0,1.8,0,.55,.45,.55],[-.7,1.1,.2,.9,.17,.28],[.7,1.1,.2,.9,.17,.28]],'sweep-windup',7),
 row8('puff-shepherd','fungal-expanse',false,['#dba2c8','#a6e4db'],[[0,.43,0,.8,.8,.8],[0,1,0,.7,.45,.7],[-.5,.25,0,.35,.4,.35],[.5,.25,0,.35,.4,.35]],'cluster-retreat',8),
 row8('gill-ripper','fungal-expanse',true,['#9d528d','#f4a17c'],[[0,.5,0,.75,.8,1.1],[0,.95,.5,.9,.25,.75],[-.5,.36,.2,.45,.25,.6],[.5,.36,.2,.45,.25,.6],[0,.42,-.75,.2,.3,.65]],'gill-lash',6),
 row8('mist-crawler','dreadmire',false,['#748c8b','#b4c1ca'],[[0,.28,0,.5,.45,1.1],[0,.4,.7,.32,.35,.35],[-.35,.14,0,.35,.12,.65],[.35,.14,0,.35,.12,.65]],'mist-hide',7),
 row8('lament-owl','dreadmire',true,['#4f465e','#c5b6d9'],[[0,.75,0,.6,.9,.65],[0,1.4,0,.7,.55,.55],[-.65,.9,0,.9,.15,.6],[.65,.9,0,.9,.15,.6]],'shriek-windup',10),
 row8('opal-skipper','prismatic-valley',false,['#b2d9ed','#f1bbdc'],[[0,.42,0,.55,.6,.7],[0,.94,.2,.4,.55,.4],[-.35,.15,-.1,.3,.3,.55],[.35,.15,-.1,.3,.3,.55]],'reflect-retreat',8),
 row8('quartz-bastion','prismatic-valley',true,['#9aafdf','#f1d7ee'],[[0,.7,0,1.1,1.3,.8],[0,1.5,0,.7,.5,.65],[-.7,.75,0,.45,.85,.5],[.7,.75,0,.45,.85,.5]],'brace-windup',5),
 row8('dune-piper','golden-savannah',false,['#d8b277','#fff0b2'],[[0,.48,0,.48,.7,.7],[0,1.02,.25,.36,.5,.4],[0,1.02,.6,.25,.2,.45],[-.2,.13,0,.17,.26,.25],[.2,.13,0,.17,.26,.25]],'sprint-retreat',11),
 row8('sable-jackal','golden-savannah',true,['#85694a','#d1b16f'],[[0,.6,0,.58,.65,1.3],[0,.95,.75,.45,.55,.55],[-.2,1.45,.65,.17,.45,.2],[.2,1.45,.65,.17,.45,.2],[-.25,.2,.4,.22,.4,.24],[.25,.2,.4,.22,.4,.24],[0,.6,-.85,.22,.2,.6]],'flank-windup',12)
]);
export const ALL_AW_30=Object.freeze([...ALL_AW_CREATURES,...BATCH3]);
export function batch3Intent(id,v){
 const d=BATCH3.find(c=>c.id===id);
 if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||!Number.isSafeInteger(v.tick)||v.tick<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean')return null;
 if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};
 if(!v.pathClear)return {kind:'hold'};
 if(!d.hostile)return {kind:v.threat&&v.distance<=d.range?d.behavior:'forage'};
 if(v.distance>d.range)return {kind:'patrol'};
 if(v.distance>2||v.windupComplete!==true)return {kind:d.behavior};
 return {kind:'request-owner-attack',profile:d.id};
}
