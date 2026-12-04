import {NATIVE_CREATURES} from './native-creatures.mjs';
const part7=(...a)=>Object.freeze(a);
const species7=(id,biome,hostile,color,parts,behavior,range)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(color),parts:Object.freeze(parts.map(v=>part7(...v))),behavior,range});
export const NATIVE_BATCH_2=Object.freeze([
 species7('petal-runner','verdant-highlands',false,['#83c46a','#edb6cc'],[[0,.5,0,.5,.65,.8],[0,.95,.35,.45,.45,.45],[-.3,.15,.2,.2,.3,.3],[.3,.15,.2,.2,.3,.3],[0,.62,-.6,.25,.2,.7]],'flee-cover',9),
 species7('thorn-maw','verdant-highlands',true,['#65864e','#caae64'],[[0,.55,0,.9,.8,1.1],[0,.8,.65,.7,.5,.5],[-.4,.85,.6,.2,.6,.2],[.4,.85,.6,.2,.6,.2],[0,.9,-.5,.35,.7,.35]],'ambush-windup',6),
 species7('root-tortoise','elderwood',false,['#72563d','#86a063'],[[0,.45,0,1,.6,1.2],[0,.9,0,1.1,.5,1.15],[0,.35,.75,.4,.4,.4],[-.5,.2,-.3,.25,.4,.25],[.5,.2,-.3,.25,.4,.25]],'withdraw-shell',5),
 species7('hollow-bough','elderwood',true,['#5c4638','#d7b16e'],[[0,.85,0,.65,1.7,.65],[0,1.85,0,.85,.45,.6],[-.65,1.1,0,.5,1,.25],[.65,1.3,0,.5,1.2,.25]],'root-lunge',8),
 species7('cap-waddler','fungal-expanse',false,['#ba86cf','#9ce5bc'],[[0,.35,0,.5,.7,.5],[0,.95,0,1.2,.45,1.2],[-.3,.15,.1,.3,.3,.45],[.3,.15,.1,.3,.3,.45]],'release-decoy',7),
 species7('mycelial-lurker','fungal-expanse',true,['#ac547d','#eebf75'],[[0,.25,0,1.2,.5,.8],[0,.7,.45,.55,.6,.55],[-.6,.22,0,.6,.18,.4],[.6,.22,0,.6,.18,.4],[0,.35,-.7,.4,.3,.7]],'spore-burst',10),
 species7('veil-moth','dreadmire',false,['#706482','#bac6dc'],[[0,.7,0,.25,.3,.8],[-.55,.7,0,.9,.12,.9],[.55,.7,0,.9,.12,.9],[0,.72,.5,.3,.25,.25]],'vanish-cover',8),
 species7('bog-sentinel','dreadmire',true,['#474b4d','#aa93ad'],[[0,.9,0,.8,1.5,.6],[0,1.85,0,.55,.5,.55],[-.75,.7,0,.6,1.3,.5],[.65,1.2,0,.4,.7,.4]],'guard-counter',7),
 species7('glass-grazer','prismatic-valley',false,['#8edbe5','#d7c4f4'],[[0,.65,0,.7,.7,1.2],[0,1.05,.6,.45,.6,.5],[-.3,.22,.4,.2,.44,.2],[.3,.22,.4,.2,.44,.2],[0,1.45,.6,.22,.6,.22]],'herd-retreat',9),
 species7('facet-stinger','prismatic-valley',true,['#7899d9','#f0c0e7'],[[0,.45,0,.7,.5,1.3],[0,.65,-.8,.35,.65,.3],[0,1.2,-.8,.16,.5,.2],[-.55,.25,0,.45,.2,.7],[.55,.25,0,.45,.2,.7]],'sting-windup',5),
 species7('sand-sailer','golden-savannah',false,['#d6b27a','#f3d9a2'],[[0,.48,0,.55,.6,1.2],[0,1.03,-.1,.16,.9,.95],[0,.65,.7,.4,.4,.45],[0,.3,-.8,.3,.25,.7]],'burrow-retreat',8),
 species7('suncrest-hunter','golden-savannah',true,['#a66b46','#f2b85b'],[[0,.65,0,.65,.8,1.3],[0,1,.65,.55,.55,.55],[0,1.45,.6,.25,.6,.3],[-.4,.2,.4,.25,.4,.3],[.4,.2,.4,.25,.4,.3],[0,.6,-.8,.35,.3,.8]],'pursuit-windup',11)
]);
export const ALL_AW_CREATURES=Object.freeze([...NATIVE_CREATURES,...NATIVE_BATCH_2]);
export function batch2Intent(id,v){
 const d=NATIVE_BATCH_2.find(c=>c.id===id);
 if(!d||!v||!Number.isFinite(v.distance)||v.distance<0||!Number.isSafeInteger(v.tick)||v.tick<0||typeof v.threat!=='boolean'||typeof v.pathClear!=='boolean')return null;
 if(v.biome!==d.biome||v.resident!==true)return {kind:'sleep'};
 if(!v.pathClear)return {kind:'hold'};
 if(!d.hostile)return {kind:v.threat&&v.distance<=d.range?d.behavior:'forage'};
 if(v.distance>d.range)return {kind:'patrol'};
 if(v.distance>2||v.windupComplete!==true)return {kind:d.behavior};
 return {kind:'request-owner-attack',profile:d.id};
}
