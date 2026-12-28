import {physicalRegionAt} from '../world-height.mjs';
import {originalInstitutionPlacement} from './original-institution.mjs';
import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';
import {BLOCK,collides} from '../voxel.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),x=>x.toString(16).padStart(2,'0')).join('');
const deny=why=>{throw Error('Institution preview refused: '+why);};
export const reviewedInstitutionPreviewSources=Object.freeze([Object.freeze({id:'r4:magical-research-institute:mountain:small:03',version:'4eb081f316484c52434a9eae45271c606c965016fe4832b202c0b0bdd2667a0f',contract:'6998dd1a398427d86a7778789e330dd7b5ad262b4e4705d89b14fb2bffe9a9f0',category:'magical-research-institute',biome:'mountain',size:'small',variant:3,dimensions:[38,19,63],cells:4768,foundations:1068,roof:1562})]);
export function institutionPreviewPolicy(plot){return reviewedInstitutionPreviewSources.find(p=>p.id===plot?.canonicalId&&p.version===plot?.sourceVersion);}
export async function institutionPreviewCells(blueprint,plot,entry,classification){
 const p=institutionPreviewPolicy(plot);
 if(!p||plot.turns!==0||classification!=='village'||entry?.canonicalId!==p.id||entry.sourceVersion!==p.version||entry.category!==p.category||entry.biome!==p.biome||entry.size!==p.size||!same(entry.settlements,['village'])||!same(entry.dimensions,p.dimensions)||blueprint?.id!==p.id||blueprint.type!==p.category||blueprint.biome!==p.biome||blueprint.size!==p.size||blueprint.variant!==p.variant||!same(blueprint.bounds,p.dimensions)||await digest(entry.placement)!==p.contract||await digest(blueprint)!==p.version)deny('exact-source-contract');
 if(!same(blueprint.features?.map(f=>[f.kind,f.dependency,f.active]),[['visitor-bench','pack4:058',false],['work-table','pack4:059',false]])||blueprint.spaces?.length!==6||blueprint.cells.some(c=>c.worker||c.staff||c.operational||c.workingMechanics||c.job))deny('passive-role');
 const rows=originalInstitutionPlacement(blueprint,p.version).overlay.staticPlacements;
 if(rows.length!==p.cells||new Set(rows.map(c=>c.at.join())).size!==p.cells||rows.filter(c=>c.role==='foundation').length!==p.foundations||rows.filter(c=>c.role==='roof').length!==p.roof)deny('source-inventory-count');
 return rows.map(c=>{const numeric=c.asset==='live:stone'?BLOCK.STONE:c.asset==='live:wood'?BLOCK.WOOD:undefined;if(numeric!==undefined)return {...c,institutionNumeric:numeric};if(!/^pack4:(030|058|059)$/.test(c.asset)||!['north','east','south','west'].includes(c.orientation))deny('unregistered-material');const shape=resolveManualFivePackAsset(c.asset);if(shape.sourcePack!==4)deny('manual-material');return {...c,institutionNumeric:shape.numericId,institutionManual:true};});
}
export function physicalInstitutionCell(world,c,at){if(c.institutionManual){const v=world.manual14Layer?.get(at),orientation=['north','east','south','west'].indexOf(c.orientation);return orientation>=0&&v?.asset===c.asset&&v.numericId===c.institutionNumeric&&v.orientation===orientation;}return world.get(...at)===c.institutionNumeric;}
/** Read-only render apron. Five horizontally and six vertically, only measured solid ground.
 * No caller-selected owner IDs, no source/terrain edits, no placement authority. */
export function institutionSupportOwners(world,plot,policy,worldRows){
 if(policy!==institutionPreviewPolicy(plot)||!Array.isArray(worldRows)||worldRows.length!==policy.cells)deny('support-source-policy');
 const sourceKeys=new Set(worldRows.map(c=>physicalRegionAt(...c.at)?.key)),foundations=worldRows.filter(c=>c.role==='foundation');if(foundations.length!==policy.foundations)deny('foundation-count');
 for(const c of foundations){const[x,y,z]=c.at;if(!world.get(x,y-1,z)||!collides(world,x+.5,y-.04,z+.5))deny('unsupported-foundation');}
 const [ox,oy,oz]=plot.origin,[w,,d]=policy.dimensions,owned=new Map();
 for(let x=ox-5;x<ox+w+5;x++)for(let z=oz-5;z<oz+d+5;z++){
  if(x>=ox&&x<ox+w&&z>=oz&&z<oz+d)continue;
  for(let y=oy-1;y>=oy-6;y--){if(!world.get(x,y,z)||!collides(world,x+.5,y+1-.04,z+.5))continue;const region=physicalRegionAt(x,y,z);if(!region||region.kind!=='surface'||sourceKeys.has(region.key))break;owned.set(region.key,{cx:region.cx,cz:region.cz,section:0,occupied:true});break;}
 }
 return owned;
}
