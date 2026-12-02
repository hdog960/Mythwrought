import {getBuilderASession02} from './session02-commerce.mjs';
import {getBuilderASession03} from './session03-commerce.mjs';
import {getBuilderASession04} from './session04-commerce.mjs';
import {repairRoof} from './session09-roof-repairs.mjs';
// Preserve original effective S02–04 plans; obsolete S02 Sunquill is excluded.
export function getBuilderASession11RoofRepairs(){return [getBuilderASession02(),getBuilderASession03(),getBuilderASession04()].flatMap((items,i)=>items.filter(bp=>bp.id!=='r2:bookshop:desert:small:04').map(bp=>({...repairRoof(bp),repair:{kind:'physical-roof-and-wall-contact',originalId:bp.id,quotaDelta:0,sourceSession:i+2,originalPreserved:true,physicalRepairSession:11}})));}
