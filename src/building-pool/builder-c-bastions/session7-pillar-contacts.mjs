// Same-coordinate continuation of S07 deck successor. Replace nonbearing buttress stacks only.
import {getBuilderCSession07ShelterSuccessors} from './session7-shelter-decks.mjs';
export function correctButtressColumns(bp){
 let changed=0;const modules=bp.modules.map(m=>/^(second-)?shelter-pillar$/.test(m.role)?{...m,cells:m.cells.map(c=>{if(c[3]!=='pack3:071')return c;changed++;return [...c.slice(0,3),'pack2:013'];})}:m);
 return {...bp,modules,pillarSuccessor:{originalId:bp.id,quotaDelta:0,replacedCells:changed,baseSlabContactQualified:false,structuralStrengthQualified:false}};
}
export function getBuilderCSession07EffectiveWalls(){return getBuilderCSession07ShelterSuccessors().map(correctButtressColumns);}
