import {orientFoundationContact} from './settlement-foundation-centers.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {BLOCK,collides} from '../voxel.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {generatedTreeClearanceView,planGeneratedTreeClearance} from './prestige-generated-trees.mjs';
import {inspectTerrainPreparationCell,inspectPrestigeOrdinaryCaveFill} from './terrain-preparation-protection.mjs';
import {planPrestigeHillBrush,maxPrestigeBrushEdits} from './prestige-hill-brush.mjs';
import {prestigeBearingGapView} from './prestige-bearing-gap.mjs';

const issued=new WeakMap(),js=JSON.stringify,key=at=>at.join(',');
const fail=(reason,at)=>({ok:false,reason,at});
function derive(world,input){
 const {scope,beforeSha256,site,pose,contract,probes,reservedAt,current}=input;
 const [x,y,z]=pose.origin,[w,h,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
 if(current()!==true||!['enchanted-forest','mountain'].includes(site.biome)||site.classification!=='village'||world.base.authoredTerrain||
    world.base.generationProfile.generator!==scope.generator||world.seed!==scope.seed||world.base.edits.size||world.edits.size||world.pack2Cells.size||
    world.manual14Layer?.size()!==0||world.pack3Runtime?.size()!==0||world.pack5Layer?.snapshot().entries.length!==0)return fail('unverified-pristine-theater-hill');
 const trees=planGeneratedTreeClearance(world,{probes,reservedAt,biome:site.biome});if(!trees.ok)return trees;
 const view=generatedTreeClearanceView(world,trees.cells),cleared=new Map(trees.cells.map(e=>[key(e.at),e.material]));
 const brush=planPrestigeHillBrush({scope:{...scope,beforeSha256},biome:site.biome,footprint:{min:[x,z],max:[x+width,z+depth]},
   padY:y-1,clearHeight:h,current,
   readCell(a,b,c){const id=view.get(a,b,c);return {id,kind:id===76||view.getPack2State(a,b,c)?.id===76?'water':
     reservedAt(a,b,c)!==false?'protected':id===BLOCK.AIR?'empty':(isCandidateGeologyMaterial(id)||site.biome==='mountain'&&mountainV8Material(id)?.terrain===true)&&collides(view,a+.5,b+.99,c+.5)?'solid':'protected'};},
   inspectFill(a,b,c){const at=[a,b,c],id=world.get(...at);if(id!==BLOCK.AIR&&cleared.get(key(at))!==id)return 'protected';
     const plain=inspectTerrainPreparationCell(view,at,'fill',{reservedAt});
     return plain.ok||inspectPrestigeOrdinaryCaveFill(view,at,{reservedAt}).ok?'clear':'protected';}});
 if(!brush.ok)return brush;
 if(!brush.edits.length||brush.edits.length+trees.cells.length>maxPrestigeBrushEdits)return fail('invalid-theater-hill-work');
 return {ok:true,rows:{trees,brush},view:prestigeBearingGapView(view,brush.edits.map(e=>({at:e.at,fill:e.state.id})))};
}

// Only an authenticated single entrance or the original adjacent pair may
// contribute hill clearance probes. Both five-step road approaches remain verified.
export function ordinaryTheaterHillDoorLanes(contract,pose){
 const doors=contract?.entrances,origin=pose?.origin,[w,,d]=contract?.dimensions??[];
 if(!Array.isArray(doors)||![1,2].includes(doors.length)||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||
    !Number.isSafeInteger(w)||!Number.isSafeInteger(d)||!contract.orientations?.includes(pose.turns)||
    !doors.every(q=>Array.isArray(q.at)&&q.at.length===3&&q.at.every(Number.isSafeInteger)))return null;
 if(doors.length===2){const [a,b]=doors.map(q=>q.at);if(a[1]!==b[1]||a[2]!==b[2]||Math.abs(a[0]-b[0])!==1)return null;}
 const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][pose.turns]??[];if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dz))return null;
 const [x,,z]=origin,lanes=new Set();
 for(const {at:[u,,v]} of doors){const [a,b]=orientFoundationContact(u,v,w,d,pose.turns);
   for(let i=1;i<=8;i++)lanes.add([x+a+dx*i,z+b+dz*i].join(','));}
 return lanes;
}
/** This read-only proof does not survive serialization; original bytes and whole
 * terrain source are independently checked on the eventual pristine draft. */
export function prepareOrdinaryTheaterHill(world,input){
 const {scope,before,site,pose,contract,probes,reservedAt,current}=input??{};
 if(!scope||scope.site!==site?.id||scope.generator!=='mythwrought-world-ascension-v120'||typeof before!=='string'||
    !Array.isArray(pose?.origin)||pose.origin.length!==3||!pose.origin.every(Number.isSafeInteger)||
    !contract?.orientations?.includes(pose.turns)||!Array.isArray(probes)||
    typeof reservedAt!=='function'||typeof current!=='function')return fail('invalid-theater-hill-receipt');
 const [x,,z]=pose.origin,[w,,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
 const lanes=ordinaryTheaterHillDoorLanes(contract,pose);
 if(!lanes||probes.some(at=>!Array.isArray(at)||at.length!==3||
   !at.every(Number.isSafeInteger)||!lanes.has([at[0],at[2]].join(','))&&
   !(at[0]>=x-1&&at[0]<x+width+1&&at[2]>=z-1&&at[2]<z+depth+1)))return fail('unrelated-theater-hill-canopy');
 const selected={...structuredClone({scope,before,site,pose,contract,probes,beforeSha256:input.beforeSha256}),reservedAt,current};
 const r=derive(world,selected);if(!r.ok)return r;
 const proof=Object.freeze({schema:'ordinary-theater-native-hill-v1'});
 issued.set(proof,{input:selected,rows:js(r.rows)});
 return {ok:true,proof,view:r.view,rows:structuredClone(r.rows)};
}
export function rederiveOrdinaryTheaterHill(proof,world,{before,site,pose,contract}){
 const row=issued.get(proof);
 if(!row||row.input.before!==before||js(row.input.site)!==js(site)||js(row.input.pose)!==js(pose)||js(row.input.contract)!==js(contract))return null;
 const fresh=derive(world,row.input);
 return fresh.ok&&js(fresh.rows)===row.rows?fresh.rows:null;
}
