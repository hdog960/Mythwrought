import {BLOCK} from '../voxel.mjs';
import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';
export const generalStoreSources=Object.freeze([
 Object.freeze({key:'hearthlane',canonicalId:'r2:general-store:temperate:small:01',sourceVersion:'e43bf5745d584cccf97221ee79e5e622b437ddd44d0e123ee41b8b33e851009e',biome:'temperate',placementSha256:'9bb6d3cce6c303ac7a5ab74809be46fa93eb34bcc777719c88f4e5462a3f1cd3',building:'Hearthlane Two-Room Provisioner',extents:{x:13,y:10,z:11},counterVariant:'ledger-service',
  stockPolicyRevision:'adventure:ad6:hearthlane-dried-produce-daily-v1',itemId:'artifice:material:dried-produce',floor:59, floorSymbol:'pack2:013',publicCell:[6,2,4],route:[[7,2,8],[8,2,8],[9,2,8],[9,2,7],[9,2,6],[8,2,6],[7,2,6],[6,2,6]],counters:3,stacks:6,mixedStacks:0,singleShelves:0,plaster:151,lanternAsset:'pack4:035',lanternMoves:[[4,5,3],[8,5,3],[6,5,8]],lanternSupports:[]}),
 Object.freeze({key:'highcrag-exchange',canonicalId:'r2:general-store:mountain:small:01',sourceVersion:'a966f81a4a9aec8321808e464f85a021b2ee846e269b807858c6cb7a67584ceb',biome:'mountain',placementSha256:'f692afd74c28b714dd628e06835ac3d0b172dfcc85ef9e5650abcb88daacca7a',building:'Highcrag Exchange — small',extents:{x:12,y:10,z:12},counterVariant:'festival-fascia',
  stockPolicyRevision:'adventure:ad6:highcrag-provisions-daily-v1',itemId:'artifice:material:mountain-provisions',floor:{asset:'pack1:005',variant:'lower'},floorSymbol:'pack1:005',publicCell:[8,2,2],route:[[7,2,9],[7,2,8],[8,2,8],[8,2,7],[8,2,6],[8,2,5],[8,2,4]],counters:2,stacks:3,mixedStacks:1,singleShelves:0,plaster:0,lanternAsset:'pack4:037',lanternMoves:[[2,5,9],[9,5,9]],lanternSupports:[[2,5,3],[9,5,3]]})
]);
const atKey=a=>a.join(','),mapKey=v=>atKey([v.x,v.y,v.z]);
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
const prepared=new WeakMap();
/** Source-only exact fixture interpretation. The unchanged Builder bytes own
 * every anchor and the upper/lower shelf topology. This grants no placement,
 * worker, catalog or commerce authority. */
export async function prepareReviewedGeneralStore(blueprint,sourceVersion){
 const source=generalStoreSources.find(s=>s.canonicalId===blueprint?.id&&s.sourceVersion===sourceVersion);
 if(!source||blueprint.category!=='general-store'||blueprint.biome!==source.biome||blueprint.size!=='small')return null;
 const serialized=JSON.stringify(blueprint);if(await digest(serialized)!==sourceVersion||JSON.stringify(blueprint)!==serialized)return null;
 if(JSON.stringify(blueprint.extents)!==JSON.stringify(source.extents)||!Array.isArray(blueprint.voxels))return null;
 const cells=new Map(blueprint.voxels.map(v=>[mapKey(v),v]));
 if(cells.size!==blueprint.voxels.length)return null;
 const clear=p=>cells.get(atKey([p[0],p[1]-1,p[2]]))?.material===source.floorSymbol&&
  !cells.has(atKey(p))&&!cells.has(atKey([p[0],p[1]+1,p[2]]));
 if(!source.route.every(clear)||!clear(source.publicCell)||source.route.slice(1).some((p,i)=>p.reduce((a,n,j)=>a+Math.abs(n-source.route[i][j]),0)!==1))return null;
 const counter=blueprint.voxels.filter(v=>v.material==='pack5:086'),shelves=blueprint.voxels.filter(v=>v.material==='pack5:087'),plaster=blueprint.voxels.filter(v=>v.material==='pack5:079');
 if(counter.length!==source.counters||plaster.length!==source.plaster||shelves.length!==source.stacks*2+source.mixedStacks+source.singleShelves||
   blueprint.voxels.some(v=>v.material.startsWith('pack5:')&&!['pack5:079','pack5:086','pack5:087'].includes(v.material)))return null;
 const choices=[],skip=[],fixtures=[];
 for(const c of counter){const at=[c.x,c.y,c.z];if(c.kind!=='fixture'||c.y!==2||!clear([c.x,c.y,c.z-1]))return null;
  const upper=[c.x,c.y+1,c.z],u=cells.get(atKey(upper));if(u&&!(u.material==='pack5:087'&&u.kind==='fixture'&&source.counterVariant==='festival-fascia'))return null;
  const row={at,asset:c.material,variant:u?'festival-curio-stack':source.counterVariant,orientation:2,authoredUse:'service-counter'};choices.push(row);fixtures.push(row);if(u)skip.push(upper);}
 for(const c of shelves.filter(v=>v.y===2)){const at=[c.x,c.y,c.z],upper=[c.x,c.y+1,c.z],u=cells.get(atKey(upper)),stack=u?.material===c.material;
  const orientation=c.x<source.extents.x/2?3:1,dx=orientation===3?1:-1;
  if(c.kind!=='fixture'||u&&(!stack||u.kind!=='fixture')||!clear([c.x+dx,c.y,c.z]))return null;
  const row={at,asset:c.material,variant:stack?'curio-arcade-stack':'curio-arcade',orientation,authoredUse:'display-shelves'};
  choices.push(row);fixtures.push(row);if(stack)skip.push(upper);}
 if(skip.length!==source.stacks+source.mixedStacks||shelves.filter(v=>v.y===3).some(v=>!skip.some(a=>atKey(a)===mapKey(v))))return null;
 for(const c of plaster){const at=[c.x,c.y,c.z];if(c.kind!=='wall')return null;
  const orientation=c.z===0?2:c.z===source.extents.z-1?0:c.x===0?1:c.x===source.extents.x-1?3:null;
  if(orientation===null)return null;
  choices.push({at,asset:c.material,variant:'chalk-lime-oak-backed',orientation,authoredUse:'structural-wall'});}
 for(const c of choices)resolveManualFivePackAsset(c.asset,{orientation:c.orientation,variant:c.variant});
 // Creator's established unsupported-lantern resolution: only exact
 // original floor lanterns may lower to solid authored floor or receive
 // a real solid oak support immediately over a physically mounted stack.
 const lanterns=blueprint.voxels.filter(v=>v.material===source.lanternAsset),moves=[],supports=[];
 if(lanterns.length!==source.lanternMoves.length+source.lanternSupports.length)return null;
 const roleCourse=[...source.route,source.publicCell];
 for(const from of source.lanternMoves){const row=cells.get(atKey(from)),to=[from[0],2,from[2]];
  if(row?.material!==source.lanternAsset||row.kind!=='decor'||!clear(to)||roleCourse.some(p=>atKey(p)===atKey(to)))return null;
  moves.push({from,to,asset:source.lanternAsset,reason:'creator-approved-move-to-authored-solid-floor'});
  fixtures.push({at:to,asset:source.lanternAsset,numericId:resolveManualFivePackAsset(source.lanternAsset,{orientation:0}).numericId,orientation:0});}
 for(const lantern of source.lanternSupports){const actual=cells.get(atKey(lantern)),at=[lantern[0],lantern[1]-1,lantern[2]],below=[at[0],at[1]-1,at[2]];
  const fixture=choices.find(f=>f.at[0]===below[0]&&f.at[1]===below[1]-1&&f.at[2]===below[2]&&['curio-arcade-stack','festival-curio-stack'].includes(f.variant));
  if(actual?.material!==source.lanternAsset||actual.kind!=='decor'||cells.has(atKey(at))||!fixture||!skip.some(a=>atKey(a)===atKey(below)))return null;
  supports.push({at,lantern,lower:below,fixtureAnchor:fixture.at,variant:fixture.variant,asset:'live:wood',reason:'creator-approved-solid-wood-under-original-lantern'});
  fixtures.push({at,block:BLOCK.WOOD,orientation:0},{at:lantern,asset:source.lanternAsset,numericId:resolveManualFivePackAsset(source.lanternAsset,{orientation:0}).numericId,orientation:0});}
 const role={...source,turns:0,displayName:'Store Clerk',occupation:'shopkeeper',appearance:'aw:seed-trader',registryGeneration:'civ-'+source.key+'-clerk-v1',
  publicShift:0,fixtures,stockPolicyRevision:source.stockPolicyRevision,intents:{travel:['walk-to-sales-counter','return-to-stockroom'],rest:['staff-sales-counter','restock-original-shelves']}};
 const result={canonicalId:source.canonicalId,sourceVersion,choices,skip,moves,supports,role,authority:false};
 prepared.set(blueprint,{sourceVersion,serialized,result:structuredClone(result)});return structuredClone(result);
}
export function readPreparedGeneralStore(blueprint,sourceVersion){
 const p=prepared.get(blueprint);return p?.sourceVersion===sourceVersion&&JSON.stringify(blueprint)===p.serialized?structuredClone(p.result):null;
}
