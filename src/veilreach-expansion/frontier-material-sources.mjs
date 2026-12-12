import { catalog } from '../age-of-artifice/rm/catalog.mjs';
import { ENVIRONMENT_GROUND } from '../environment-ground.mjs';
import { M3_DESERT_IDS } from '../manual-biomes/desert-m3.mjs';
import { BLOCK } from '../voxel.mjs';
import { archipelagoMinerals, sampleArchipelagoMineral } from './frontier-archipelago-minerals.mjs';
import { frontierMinerals, sampleFrontierMineral } from './frontier-minerals.mjs';
import { ancientFrontierMaterials } from './frontier-rare-materials.mjs';
import { frontierMaterial } from './frontier-recipes.mjs';
import { hasFrontierFieldVial } from './frontier-field-vial.mjs';
import { WINDFOLD_FRAME_GENERATOR, worldGeneratorForStructure } from './frontier-structure-catalog.mjs';

export const boundWedgeTool='artifice:tool:bound-wedge';
const starterItem=id=>catalog.find(item=>item.id==='artifice:material:'+id);
export const frontierStarterItems=Object.freeze([starterItem('dry-twig'),starterItem('flint-shard'),
  Object.freeze({id:boundWedgeTool,name:'Bound Wedge',stackMax:100})]);
const [dryTwig,flintShard]=frontierStarterItems;
const oreBindings=new Map([...frontierMinerals,...archipelagoMinerals].map(ore=>{
  const slug=ore.id.slice('veilreach:resource:'.length);
  const item=Object.freeze({id:frontierMaterial(slug),name:ore.name,stackMax:32});
  const binding=Object.freeze({slug,item,source:'harvest:mining:'+slug,resourceId:ore.id,kind:'mining',sourceClass:'ore',
    renewal:null,tool:ore.requiredTool});
  return [ore.id,binding];
}));
export const frontierMineralItems=Object.freeze([...oreBindings.values()].map(({item})=>item));
const ancientBindings=new Map(ancientFrontierMaterials.map(material=>{
  const slug=material.id.slice('veilreach:resource:'.length);
  const item=Object.freeze({id:frontierMaterial(slug),name:material.name,stackMax:32});
  return [material.structure,Object.freeze({slug,item,source:'harvest:mining:'+slug,resourceId:material.id,
    kind:'mining',sourceClass:'stone',renewal:null,tool:material.tool,preserve:true,witness:[]})];
}));

export function frontierAncientSource(world) {
  const base=world.base??world;
  const structure=base.celestialFrontierStructure;
  if(!ancientBindings.has(structure?.id))return null;
  const generator=base.generationProfile?.generator;
  if(generator!==WINDFOLD_FRAME_GENERATOR&&generator!==worldGeneratorForStructure(structure.id))return null;
  return {profile:base.upperSourceProfile,structure,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)};
}

export const frontierAncientItems=Object.freeze([...ancientBindings.values()].map(({item})=>item));
export function frontierAncientItem(world) {
  return ancientBindings.get(frontierAncientSource(world)?.structure.id)?.item??null;
}

const twig=Object.freeze({slug:'fallen-bough',item:dryTwig,source:'harvest:woodcutting:fallen-giant-bough',
  kind:'woodcutting',sourceClass:'timber',block:BLOCK.WOOD,renewal:null,tool:null});
const flint=Object.freeze({slug:'surface-flint',item:flintShard,source:'harvest:mining:surface-flint',
  kind:'mining',sourceClass:'stone',block:ENVIRONMENT_GROUND.scree,renewal:null,tool:null});
export const frontierClayLump=starterItem('clay-lump');
const clay=Object.freeze({slug:'desert-mud-clay',item:frontierClayLump,source:'harvest:mining:desert-mud-clay',
  kind:'mining',sourceClass:'stone',block:M3_DESERT_IDS.mud,renewal:null,tool:null});
const same=(a,b)=>a.every((value,i)=>value===b[i]);

export function frontierNativeMaterial(world,cell) {
  const base=world.base??world;
  const ancient=frontierAncientSource(world);
  if(!base.celestialFrontierBotany&&!ancient)return null;
  const [x,y,z]=cell,get=(...position)=>base.naturalAndLandmarkBlock(...position);
  const block=get(x,y,z);
  if(ancient&&same(cell,ancient.structure.signature))return {...ancientBindings.get(ancient.structure.id),block};
  if(block===clay.block&&hasFrontierFieldVial(world)&&
     !base.surfaceLandmarkReserved?.(x,z)&&get(x,y+1,z)===BLOCK.AIR&&get(x,y-1,z)!==BLOCK.AIR)
    return {...clay,witness:[[x,y+1,z],[x,y-1,z]]};
  if(block===BLOCK.WOOD&&y<=19){
    const tree=base.liveDistrictAt(x,z).fallenGiant;
    if(!tree||y!==tree.origin[1]+2||!tree.cells.some(original=>original[3]===BLOCK.WOOD&&same(cell,original)))return null;
    const across=tree.axis==='x'?2:0;
    if(Math.abs(cell[across]-tree.origin[across])!==2)return null;
    const inner=cell.map((value,i)=>i===across?(value+tree.origin[across])/2:value);
    return {...twig,witness:[inner]};
  }
  const ravine=base.celestialFrontierRavine;
  if(!ravine||![ENVIRONMENT_GROUND.scree,ENVIRONMENT_GROUND.slate,ENVIRONMENT_GROUND.gneiss].includes(block))return null;
  const source={profile:{seed:base.seed},gate:base.celestialFrontierGate,ravine,needlewalk:base.celestialFrontierNeedlewalk,
    archipelago:base.celestialFrontierArchipelago,get};
  const ore=base.celestialFrontierBotany&&(sampleFrontierMineral(source,...cell)??sampleArchipelagoMineral(source,...cell));
  if(ore)return {...oreBindings.get(ore.id),block,witness:[]};
  const dx=Math.abs(x-ravine.x),dz=Math.abs(z-ravine.z),above=[x,y+1,z];
  return block===flint.block&&dx>=7&&dx<=18&&dz<=19&&y>=ravine.floor&&y<=ravine.floor+20&&get(...above)===BLOCK.AIR
    ?{...flint,witness:[above]}:null;
}
