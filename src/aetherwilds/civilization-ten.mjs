// Occupation definitions, not actor admission or faction/damage authority.
const role10=(id,kind,workplace,action)=>Object.freeze({id:'aw:'+id,kind,workplace,action});
export const PEACEFUL_ROLES=Object.freeze([
 role10('canopy-steward','peaceful','world-tree','maintain-deck'),role10('root-archivist','peaceful','root-archive','share-lore'),
 role10('leaf-weaver','peaceful','treetop-home','weave-fiber'),role10('bark-smith','peaceful','workshop','craft-tools'),
 role10('sap-gardener','peaceful','garden','tend-plants'),role10('bridge-keeper','peaceful','bridge','inspect-bridge'),
 role10('seed-trader','peaceful','market','offer-trade'),role10('canopy-healer','peaceful','healing-house','offer-aid'),
 role10('root-scout','peaceful','lookout','survey'),role10('story-singer','peaceful','council-hall','tell-story'),
 role10('sky-cartographer','peaceful','observatory','chart-islands'),role10('grove-cook','peaceful','kitchen','prepare-food')
]);
export const RAIDER_ROLES=Object.freeze([
 role10('dune-scout','raider','camp','observe-target'),role10('skull-guard','raider','skull-ruin','hold-position'),
 role10('sand-spearman','raider','camp','prepare-thrust'),role10('sun-archer','raider','lookout','prepare-ranged'),
 role10('bone-bruiser','raider','ruin','prepare-heavy'),role10('raid-captain','raider','camp','signal-group')
]);
export function occupationIntent10(id,v){const d=[...PEACEFUL_ROLES,...RAIDER_ROLES].find(r=>r.id===id);if(!d||!v||v.resident!==true||v.biome!==(d.kind==='peaceful'?'elderwood':'golden-savannah'))return null;if(d.kind==='peaceful'){if(v.threat===true)return {kind:'seek-safety'};return {kind:v.workplace===d.workplace?d.action:'travel-to-workplace',workplace:d.workplace};}if(v.targetVisible!==true)return {kind:'patrol'};return {kind:d.action,requiresOwner:true};}
