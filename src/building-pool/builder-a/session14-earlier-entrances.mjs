import {getBuilderASession11RoofRepairs} from './session11-roof-repairs.mjs';
import {getBuilderASession09RoofRepairs} from './session09-roof-repairs.mjs';
import {planPairedEntrance} from './session12-paired-entrance.mjs';
export function planSession14EarlierEntrances(api,body){const passed=[],unresolved=[];for(const bp of [...getBuilderASession11RoofRepairs(),...getBuilderASession09RoofRepairs()]){try{passed.push(planPairedEntrance(bp,api,body));}catch(e){unresolved.push({id:bp.id,reason:String(e)});}}return {passed,unresolved};}
