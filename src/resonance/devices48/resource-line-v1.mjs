// Isolated finite resource line: these are explicitly test-owned bins, NOT game inventory.
// The circuit supplies actual reconciled grants. No external item/world mutation.
import {previewProtectedCollection} from './protected-collector-v1.mjs';
import {previewProcessing} from './processor-preview-v1.mjs';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,47}$/.test(s);
const count=items=>items.reduce((n,i)=>n+i.units,0);
export function createResourceLine(config,seed){
 if(!config||!nat(seed)||!id(config.id)||!id(config.collector?.id)||!id(config.processor?.id)||config.collector.id===config.processor.id||
 !nat(config.inputCapacity)||config.inputCapacity<1||config.inputCapacity>256||!nat(config.outputCapacity)||config.outputCapacity<1||config.outputCapacity>256||
 !Array.isArray(config.drops)||config.drops.length>32)throw Error('invalid fixture line');
 const recipe=config.recipe;
 if(!recipe||!id(recipe.inputKind)||!id(recipe.outputKind)||!nat(recipe.inputUnits)||recipe.inputUnits<1||recipe.inputUnits>32||
 !nat(recipe.outputUnits)||recipe.outputUnits<1||recipe.outputUnits>32||!nat(recipe.energyPerBatch)||recipe.energyPerBatch<1||recipe.energyPerBatch>64)throw Error('invalid fixture recipe');
 const seen=new Set();
 const worldId='fixture-'+seed,fixtureId=config.id,ownerId='fixture';
 const drops=config.drops.map(d=>{
  if(!d||!id(d.id)||seen.has(d.id)||!id(d.kind)||!nat(d.quantity)||d.quantity<1||d.quantity>64||
   !nat(d.powerCost)||d.powerCost<1||d.powerCost>64||typeof d.protected!=='boolean'||d.owner!=='fixture'||d.source!=='opt-in-drop')throw Error('invalid fixture drop');
  seen.add(d.id);return Object.freeze({...d,worldId});
 });
 return Object.freeze({id:fixtureId,worldId,ownerId,collector:config.collector.id,processor:config.processor.id,
  inputCapacity:config.inputCapacity,outputCapacity:config.outputCapacity,recipe:Object.freeze({...recipe}),
  drops:Object.freeze(drops),inputs:Object.freeze([]),outputUnits:0});
}
export function planResourceLine(line,tick,clearance={}){
 const collection=previewProtectedCollection({productionBound:false,worldId:line.worldId,deviceId:line.collector,tick,
   items:line.drops,capacity:line.inputCapacity-count(line.inputs),availablePower:64});
 const processing=previewProcessing({worldId:line.worldId,fixtureId:line.id,ownerId:line.ownerId,optIn:true,tick,
   inputs:line.inputs,recipe:line.recipe,capacity:line.outputCapacity-line.outputUnits,availableEnergy:line.recipe.energyPerBatch});
 const collect=clearance.collector===true?collection.eligible:[],process=clearance.processor===true&&processing.accepted?processing:null;
 return {collect,process,requests:[{id:line.collector,requested:collect.reduce((n,i)=>n+i.powerCost,0),priority:3},
 {id:line.processor,requested:process?.proposedEnergy??0,priority:3}]};
}
export function settleResourceLine(line,plan,grants){
 const paid=id=>grants.get(id)??0;
 for(const req of plan.requests){const amount=paid(req.id);if(amount!==0&&amount!==req.requested)throw Error('partial fixture resource grant');}
 const collected=paid(line.collector)>0?plan.collect:[];
 const processed=paid(line.processor)>0?plan.process:null;
 const selected=new Set(collected.map(d=>d.id)),consumed=new Map((processed?.consumption??[]).map(d=>[d.id,d.units]));
 const inputs=line.inputs.map(i=>Object.freeze({...i,units:i.units-(consumed.get(i.id)??0)})).filter(i=>i.units>0);
 for(const d of line.drops.filter(d=>selected.has(d.id)))inputs.push(Object.freeze({id:d.id,kind:d.kind,units:d.quantity,worldId:line.worldId,fixtureId:line.id,ownerId:line.ownerId,optIn:true,source:'fixture-drop',protected:false}));
 const outputUnits=line.outputUnits+(processed?.outputs[0].units??0);
 if(count(inputs)>line.inputCapacity||outputUnits>line.outputCapacity||inputs.some(i=>i.units<0))throw Error('fixture capacity violation');
 const next=Object.freeze({...line,drops:Object.freeze(line.drops.filter(d=>!selected.has(d.id))),inputs:Object.freeze(inputs),outputUnits});
 const result=Object.freeze({id:line.id,collected:Object.freeze(collected.map(d=>d.id)),processedUnits:processed?.consumed??0,producedUnits:processed?.outputs[0].units??0,
  inputUnits:count(inputs),outputUnits,remainingDrops:next.drops.length,energy:paid(line.collector)+paid(line.processor),productionBound:false});
 return {next,result};
}
