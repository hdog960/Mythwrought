import {ACQUISITION_PROPOSALS} from './verdant-flora.mjs';
import {TREE_HARVEST_PROPOSALS} from './verdant-trees.mjs';
import {ACQUISITION7} from './content-seven.mjs';
import {HARVEST8} from './content-eight.mjs';
import {HARVEST9} from './content-nine.mjs';
import {HARVEST10,RESOURCE_FAMILIES10} from './content-ten.mjs';
import {SYMBOLS} from './material-port.mjs';
export const HARVEST16=Object.freeze([['crystal-heather','crystal-heather-sprig'],['spectral-clover','spectral-clover-seed'],['dawn-cactus','dawn-cactus-fruit']].map(([source,item])=>Object.freeze({source:'aw:'+source,item,method:'mature natural harvest',status:'owner-unresolved'})));
const prior16=[...ACQUISITION_PROPOSALS,...TREE_HARVEST_PROPOSALS,...ACQUISITION7,...HARVEST8,...HARVEST9,...HARVEST10];
export const ACQUISITION16=Object.freeze([...prior16,...HARVEST16]);
export function auditHarvest16(){const mature=ACQUISITION16.filter(v=>/mature.*harvest/.test(v.method)),other=ACQUISITION16.filter(v=>!mature.includes(v)),unregistered=ACQUISITION16.filter(v=>!SYMBOLS.includes(v.source)).map(v=>v.source);return Object.freeze({prior:prior16.length,total:ACQUISITION16.length,mature:mature.length,other:Object.freeze(other.map(v=>({source:v.source,method:v.method}))),unregistered:Object.freeze(unregistered),uniqueSources:new Set(ACQUISITION16.map(v=>v.source)).size,resourceFamilies:RESOURCE_FAMILIES10.length,qualifiedActual:0});}
// Controlled observer input is not canonical authority. No inventory or renewal mutation.
export function harvestCandidate16(source,observation){const d=ACQUISITION16.find(v=>v.source===source&&/mature.*harvest/.test(v.method));if(!d||!observation||observation.dimension!=='aetherwilds_v1'||observation.material!==source||observation.resident!==true||observation.natural!==true||observation.edited!==false||observation.mature!==true||!Number.isSafeInteger(observation.revision)||observation.revision<0||![observation.x,observation.y,observation.z].every(Number.isSafeInteger)||observation.y<-210||observation.y>256)return null;return Object.freeze({kind:'candidate-owner-harvest-request',source,item:d.item,expectedRevision:observation.revision,x:observation.x,y:observation.y,z:observation.z});}
