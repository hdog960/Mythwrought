import {getBuilderASession05} from './session05-commerce.mjs';
import {getBuilderASession06} from './session06-commerce.mjs';
import {getBuilderASession07} from './session07-commerce.mjs';
import {repairRoof} from './session09-roof-repairs.mjs';
// Effective same-ID physical successors. Preserve Sunquill's S06 architectural predecessor, not obsolete S02.
export function getBuilderASession10RoofRepairs(){return [...getBuilderASession05(),...getBuilderASession06(),...getBuilderASession07()].map(bp=>({...repairRoof(bp),repair:{kind:'physical-roof-and-wall-contact',originalId:bp.id,quotaDelta:0,sourceSession:bp.id==='r2:bookshop:desert:small:04'?6:undefined,originalPreserved:true,physicalRepairSession:10}}));}
