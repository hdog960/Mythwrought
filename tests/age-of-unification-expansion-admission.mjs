// AU6 complete original candidate catalog + actual combined MobEngine; controlled owner/world.
import {completeBeastCandidateCatalog} from '../src/mobs/age-of-beasts/complete-catalog.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {speciesRegistry} from '../src/mobs/species.mjs';
const catalog=completeBeastCandidateCatalog();let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};eq(catalog.index.size,100);eq(catalog.candidates.length,60);eq(catalog.index.records.slice(0,40).every((s,i)=>s===speciesRegistry[i]),true);
let rev=1,admit=true,clear=true,resident=true,mutate=false;
const world={volume:()=>clear?'clear':'solid',grounded:()=>true,residentAt:()=>resident,revision:()=>rev};
const make=()=>MobEngine.createExpansionFixture(world,179,{catalog:catalog.index,admit:()=>{if(mutate)rev++;return admit;},step:()=>null});
const def=new MobEngine(world);eq(def.spawn(catalog.candidates[0].record.id,[0,0,0]),null);
for(const candidate of catalog.candidates){const e=make(),id=e.spawn(candidate.record.id,[0,0,0]);eq(typeof id,'string');eq(e.get(id).species,candidate.record);eq(e.get(id).health,candidate.record.combat.health);eq(e.counts().total,1);e.dispose();}
const e=make();const cow=e.spawn("cow",[0,0,0]);eq(e.get(cow).species,catalog.index.get("cow"));const spec=catalog.candidates[0].record.id;
for(const k of ["admit","clear","resident","mutate"]){admit=clear=resident=true;mutate=false;if(k==="admit")admit=false;if(k==="clear")clear=false;if(k==="resident")resident=false;if(k==="mutate")mutate=true;eq(e.spawn(spec,[1,0,0]),null);eq(e.counts().total,1);}
console.log('AU6 canonical expansion admission assertions:',n);
