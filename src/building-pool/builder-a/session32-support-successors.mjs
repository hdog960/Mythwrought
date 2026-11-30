import {getBuilderASession31FacadeSuccessors} from './session31-facade-successors.mjs';
import {reinforceDeck} from './session12-support-successors.mjs';
export function getBuilderASession32SupportSuccessors(){return getBuilderASession31FacadeSuccessors().map(bp=>reinforceDeck(bp)).filter(r=>r.posts.length>0&&r.afterBeyondTarget===0).map(r=>r.blueprint);}
