// Original institutional construction, Master Builder session 6. Read-only source.
import {buildDistinctive4B} from '../roadmap-4b/m2-distinctive.mjs';
import {validateBlueprint} from '../roadmap-4b/schema.mjs';
export const MASTER_INSTITUTION_PLANS=Object.freeze([
{t:"schoolhouse",b:"snow",s:"medium",variant:4,title:"Winterreed Staggered Lantern School",dim:[76,18,40],r:[[5,68,16,24],[9,25,4,18],[31,47,23,36],[55,73,4,18],[2,14,23,34],[62,72,23,33],[36,42,1,16]],holes:[[38,29,2,2]],e:[39,1],rooms:[["classroom",17,10],["shared-study",64,10],["teacher-area",39,7],["winter-craft-room",8,29],["reading-gallery",33,30],["warm-study",44,32],["map-room",67,28]],div:[["x",27,17,23,20],["x",51,17,23,20]],peak:[[17,10],[64,10],[39,8],[8,29],[33,30],[44,32],[67,28]],roof:"winterreed-long-gallery-staggered-seven-gables"},
{t:"magical-research-institute",b:"mountain",s:"small",variant:3,title:"Cairnneedle Faultline Observatory",dim:[38,19,63],r:[[14,23,1,60],[3,16,8,20],[21,34,24,38],[4,17,43,57],[13,24,16,27]],discs:[[30,31,6,7],[10,50,6,6]],holes:[[29,31,2,2]],e:[18,1],rooms:[["research-hall",9,14],["secure-repository",10,53],["survey-desk",18,6],["echo-chamber",18,30],["strata-lab",25,26],["mineral-archive",18,55]],div:[["z",22,14,23,19],["z",40,14,23,18]],peak:[[9,14],[10,53],[18,6],[18,30],[25,26],[18,55]],roof:"cairnneedle-narrow-ascending-faultline-ridges"},
{t:"arcane-academy",b:"temperate",s:"small",variant:3,title:"Alderstar Crescent Rune Conservatory",dim:[61,19,48],r:[[4,55,4,12],[4,15,12,40],[13,30,30,42],[44,55,12,37],[27,47,25,33],[28,35,1,5],[27,35,12,29]],discs:[[20,36,7,7],[50,36,7,7]],holes:[[20,36,2,2]],e:[31,1],rooms:[["lecture-hall",9,22],["study-chamber",50,22],["rune-library",16,8],["herb-lore-studio",42,8],["ritual-geometry",31,18],["lore-exchange",31,28],["scribe-court",25,38]],div:[["z",14,4,15,10],["x",40,26,32,29]],peak:[[9,22],[50,22],[16,8],[42,8],[31,18],[31,28],[25,38]],roof:"alderstar-crescent-arcade-and-offset-domes"}
]);
const direction={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
export function buildMasterInstitution(p){
 const base=buildDistinctive4B(p),occupied=new Map(base.cells.map(c=>[c.at.join(','),c])),nav=new Set(base.navigation.map(n=>n.at.join(','))),windows=new Map();
 // The historic compiler leaves all cell facings north. Correct only our new
 // window records to actual outward orientation; reject corner/glazing cells
 // without a genuine inward two-high walk approach or exterior open column.
 for(const o of base.openings.filter(o=>o.kind==='window')){
  const [x,y,z]=o.at;const [dx,dz]=direction[o.facing];
  const valid=nav.has([x-dx,2,z-dz].join(','))&&![0,1,2,3,4,5,6,7].some(v=>occupied.has([x+dx,v,z+dz].join(',')));
  windows.set(o.at.join(','),{facing:o.facing,valid});
 }
 const cells=base.cells.map(c=>{if(c.role!=='window')return c;const w=windows.get(c.at.join(','));if(!w)throw Error('missing window opening');return w.valid?{...c,facing:w.facing}:{...c,role:'wall',asset:'live:stone',feature:'sealed-corner'};});
 const openings=base.openings.filter(o=>o.kind!=='window'||windows.get(o.at.join(',')).valid);
 if(openings.filter(o=>o.kind==='window').length<6)throw Error('insufficient true exterior windows');
 const result={...base,cells,openings,provenance:{...base.provenance,lane:'master-builder',milestone:'session6',historicalSourcesUnchanged:true,liveIntegration:false,notFinalArt:true}};
 validateBlueprint(result);return result;
}
export function getMasterBuilderSession6Institutions(){return MASTER_INSTITUTION_PLANS.map(buildMasterInstitution);}
