// Same-ID material successors of the two authenticated C-owned inherited small barracks.
import {createM3BarracksSmallFirstBlueprint} from '../roadmap-3b/m3-barracks-small-first.mjs';
import {createM3BarracksSmallSecondBlueprint} from '../roadmap-3b/m3-barracks-small-second.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
export const PROVENANCE=Object.freeze({'r3:barracks:snow:small:1':{blob:'6ab087e3ff9af2362cc9e9970bbe90e34ef2b1de',contacts:910},'r3:barracks:desert:small:2':{blob:'d75c778f5c5e2bf562f17a64229df4d373a4f686',contacts:1911}});
const key=(x,y,z)=>[x,y,z].join(',');
export function repairInheritedBarracksRoof(bp){
 const record=PROVENANCE[bp.id];if(!record)throw Error('unassigned inherited ID');
 const map=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),{c,role:m.role}]))),replace=new Set(),contacts=[];
 for(const m of bp.modules)for(const [x,y,z,ref] of m.cells){if(!ref.startsWith('pack3:')||!/roof|ridge/i.test(m.role))continue;const below=map.get(key(x,y-1,z));if(!below?.c[3].startsWith('pack3:'))continue;replace.add(key(x,y-1,z));contacts.push([x,y,z]);}
 if(contacts.length!==record.contacts||replace.size!==record.contacts)throw Error('protected diagnosed scope changed');
 const out={...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>replace.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack2:013']:c)})),dependencies:[...new Set([...bp.dependencies,'pack2:013'])],roofSuccessor:{originalId:bp.id,originalBlob:record.blob,quotaDelta:0,changedMaterials:replace.size,contacts,physicalSpanQualified:false,lowerContactQualified:false,visualQualified:false}};
 validateBlueprint(out,ASSET_CATALOG);return out;
}
export function getBuilderCSession09InheritedRepairs(){return [createM3BarracksSmallFirstBlueprint('barracks','snow','small',1),createM3BarracksSmallSecondBlueprint('barracks','desert','small',2)].map(repairInheritedBarracksRoof);}
