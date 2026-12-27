// Dimension-owned geometry and pure behavioral intents. No second actor engine.
const cb=(x,y,z,w,h,d)=>Object.freeze({x,y,z,w,h,d});
const creature=(id,biome,hostile,palette,body,behavior)=>Object.freeze({id:'aw:'+id,biome,hostile,palette:Object.freeze(palette),body:Object.freeze(body),behavior});
export const NATIVE_CREATURES=Object.freeze([
 creature('meadow-glider','verdant-highlands',false,['#8cc978','#e6d5a4'],[cb(0,.45,0,.65,.45,.9),cb(-.65,.62,0,.75,.12,.65),cb(.65,.62,0,.75,.12,.65),cb(0,.52,-.65,.28,.2,.65)],'glide-away'),
 creature('bark-lantern','elderwood',false,['#846444','#f5cd70'],[cb(0,.7,0,.6,1.2,.6),cb(0,1.42,0,.8,.55,.8),cb(-.45,.25,0,.23,.5,.3),cb(.45,.25,0,.23,.5,.3)],'seek-shelter'),
 creature('spore-skitter','fungal-expanse',true,['#b765c7','#7de4ce'],[cb(0,.5,0,.85,.65,.7),cb(0,.98,0,1.25,.28,1.1),...[-1,1].flatMap(s=>[-.35,.35].map(z=>cb(s*.58,.23,z,.42,.35,.18)))],'spore-warning'),
 creature('mire-wraithling','dreadmire',true,['#554965','#a6b3d5'],[cb(0,.7,0,.52,1.15,.44),cb(0,1.44,0,.65,.6,.56),cb(-.48,.9,0,.26,.6,.23),cb(.48,.9,0,.26,.6,.23),cb(0,.15,.25,.25,.3,.5)],'shadow-stalk'),
 creature('prism-hopper','prismatic-valley',false,['#86d9e6','#c9b4ed'],[cb(0,.48,0,.58,.6,.58),cb(0,1.05,0,.38,.65,.38),cb(-.3,.13,.1,.32,.24,.62),cb(.3,.13,.1,.32,.24,.62)],'hop-away'),
 creature('dune-hornback','golden-savannah',true,['#cc9458','#f2d391'],[cb(0,.65,0,.85,.75,1.4),cb(0,.86,.95,.6,.56,.52),cb(0,1.25,.98,.18,.5,.22),...[-1,1].flatMap(s=>[-.48,.48].map(z=>cb(s*.35,.23,z,.2,.46,.24)))],'charge-warning')
]);
export function nativeIntent(id,view){
 const d=NATIVE_CREATURES.find(v=>v.id===id);
 if(!d||!view||!Number.isFinite(view.distance)||view.distance<0||!Number.isSafeInteger(view.tick)||view.tick<0||typeof view.threat!=='boolean'||typeof view.pathClear!=='boolean')return null;
 if(view.biome!==d.biome||view.resident!==true)return Object.freeze({kind:'sleep'});
 if(!view.pathClear)return Object.freeze({kind:'hold'});
 if(!d.hostile)return Object.freeze({kind:view.threat&&view.distance<8?d.behavior:'forage'});
 if(view.distance>12)return Object.freeze({kind:'patrol'});
 if(view.distance>3)return Object.freeze({kind:d.behavior});
 return Object.freeze({kind:'request-owner-attack',profile:d.id});
}
