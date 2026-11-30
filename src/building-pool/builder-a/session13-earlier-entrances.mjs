import {getBuilderASession10RoofRepairs} from './session10-roof-repairs.mjs';
import {getBuilderASession09} from './session09-commerce.mjs';
import {planPairedEntrance} from './session12-paired-entrance.mjs';
// Isolated conditional door assembly plans only. No world registration or state mutation.
export function planSession13EarlierEntrances(api,body){const passed=[],unresolved=[];for(const bp of [...getBuilderASession10RoofRepairs(),...getBuilderASession09()]){try{passed.push(planPairedEntrance(bp,api,body));}catch(e){unresolved.push({id:bp.id,reason:String(e)});}}return {passed,unresolved};}
