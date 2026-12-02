// Same-ID semantic correction: inherited generic dry-basin label was inappropriate for these two designs.
import {getBuilder8Session02Services} from './session02-services.mjs';
const plan=Object.freeze({'r1:farm-barn:desert:small:003':{label:'dry stone grain-sorting platform',count:6},'r1:greenhouse:desert:small:003':{label:'dry inert stone planting bed',count:8}});
export function correctBuilder8S02Service(bp){const entry=plan[bp.id];if(!entry)throw Error('outside B8 S02 semantic scope');let count=0;const placements=bp.placements.map(p=>{if(p.label!=='dry inert basin platform')return p;if(p.asset!=='live:stone'||p.role!=='furnishing'||p.at[1]!==1)throw Error('predecessor semantic drift');count++;return {...p,label:entry.label};});if(count!==entry.count)throw Error('unexpected inert platform count');return {...bp,placements,builder8S03Semantic:{quotaDelta:0,count,sourceOnly:true}};}
export function getBuilder8S02EffectiveServices(){return getBuilder8Session02Services().map(correctBuilder8S02Service);}

