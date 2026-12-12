import {frontierFlora} from '../veilreach-expansion/frontier-flora-catalog.mjs';
import {archipelagoFlora} from '../veilreach-expansion/frontier-archipelago-flora-catalog.mjs';
import {archipelagoGroundcover} from '../veilreach-expansion/frontier-groundcover-catalog.mjs';

// Compact two-blade ground cover. Collision and selection share these boxes
// with the live chunk mesher, using the existing native shape pipeline.
export const VEILREACH_GRASS_ID=420;
export const veilreachGrass=Object.freeze({
  name:'Veil grass',solid:false,
  boxes:Object.freeze([
    Object.freeze([.28,0,.34,.34,.38,.45]),
    Object.freeze([.58,0,.56,.68,.52,.62])
  ]),
  palette:Object.freeze([
    Object.freeze([.31,.57,.24]),Object.freeze([.50,.66,.28])
  ])
});

export const GLEAMSTEP_RUSH_ID=421;
const gleamstepRush=Object.freeze({
  name:'Gleamstep rush',solid:false,
  boxes:Object.freeze([
    Object.freeze([.39,0,.44,.45,.56,.50]),
    Object.freeze([.27,.41,.44,.45,.49,.50]),
    Object.freeze([.54,0,.57,.60,.71,.63]),
    Object.freeze([.54,.58,.57,.72,.69,.63]),
    Object.freeze([.53,.69,.56,.63,.79,.65])
  ]),
  palette:Object.freeze([
    Object.freeze([.44,.59,.43]),Object.freeze([.74,.80,.60])
  ])
});

export const HOLLOW_LANTERNCAP_ID=453;
const hollowLanterncap=frontierFlora.find(plant=>plant.id==='veilreach:flora:hollow-lanterncap');

const groundcoverIds=new Map(archipelagoGroundcover.map((plant,index)=>[plant.id,422+index]));
const archipelagoIds=new Map(archipelagoFlora.map((plant,index)=>[plant.id,454+index]));
const inheritedIds=new Map(frontierFlora.filter(plant=>plant!==hollowLanterncap).map((plant,index)=>[plant.id,478+index]));
const botanicalIds=new Map([...groundcoverIds,...archipelagoIds,...inheritedIds,[hollowLanterncap.id,HOLLOW_LANTERNCAP_ID]]);
const plants=new Map([[VEILREACH_GRASS_ID,veilreachGrass],[GLEAMSTEP_RUSH_ID,gleamstepRush],
  [HOLLOW_LANTERNCAP_ID,hollowLanterncap],
  ...[...archipelagoGroundcover,...archipelagoFlora,...frontierFlora].map(plant=>[botanicalIds.get(plant.id),plant])]);
export const veilreachGroundcoverId=id=>groundcoverIds.get(id);
export const veilreachBotanicalId=id=>botanicalIds.get(id);
export const VEILREACH_PLANT_IDS=Object.freeze([...plants.keys()]);
export const veilreachPlant=id=>plants.get(id);
export const veilreachPlantColor=(plant,x,y,z,face)=>plant.palette[(x^y^z^face)&1];
